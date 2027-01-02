import { prisma } from '../../database/client';
import { getUserBranchWhere } from '../rbac/scope';
import { parseBoundaryInTz } from '../../utils/date';
import {
  calculateLineGst,
  summarizeDocumentGst,
  round2,
  CreateInvoiceInput,
  UpdateInvoiceInput,
  RecordPaymentInput,
} from '@hospital-crm/shared';

export interface FinanceUserContext {
  id: number;
  role: string;
  branchId?: number | null;
  branchIds?: number[];
  permissions?: Record<string, string>;
}

async function generateInvoiceNumber(tx: any): Promise<string> {
  const now = new Date();
  const yyyy = String(now.getFullYear());
  const yy = yyyy.slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');

  let formatPattern = 'INV-{YYYY}{MM}-{SEQ}';
  let configuredNext = 1;
  let padLength = 4;

  const settingRow = await tx.setting.findUnique({ where: { key: 'invoice_numbering' } });
  const rawCfg = settingRow?.value;
  if (rawCfg && typeof rawCfg === 'object') {
    const cfg = rawCfg as any;
    if (typeof cfg.format === 'string' && cfg.format.trim()) formatPattern = cfg.format.trim();
    if (Number(cfg.nextNumber) >= 1) configuredNext = Math.floor(Number(cfg.nextNumber));
    if (Number(cfg.padLength) >= 1 && Number(cfg.padLength) <= 10) padLength = Math.floor(Number(cfg.padLength));
  }

  const withDate = formatPattern
    .replace(/\{YYYY\}/gi, yyyy)
    .replace(/\{YY\}/gi, yy)
    .replace(/\{MM\}/gi, mm)
    .replace(/\{DD\}/gi, dd);

  const hasSeqToken = /\{SEQ\}/i.test(withDate);
  const prefixBeforeSeq = hasSeqToken ? withDate.split(/\{SEQ\}/i)[0] : withDate;

  let maxExistingSeq = 0;
  if (prefixBeforeSeq) {
    const last = await tx.invoice.findFirst({
      where: { invoiceNumber: { startsWith: prefixBeforeSeq } },
      orderBy: { id: 'desc' },
      select: { invoiceNumber: true },
    });
    if (last?.invoiceNumber) {
      const m = last.invoiceNumber.match(/(\d+)(?!.*\d)/);
      if (m) {
        const parsed = parseInt(m[1], 10);
        if (!isNaN(parsed)) maxExistingSeq = parsed;
      }
    }
  }

  const nextSeq = Math.max(configuredNext, maxExistingSeq + 1);
  const seqStr = String(nextSeq).padStart(padLength, '0');
  const generated = hasSeqToken ? withDate.replace(/\{SEQ\}/gi, seqStr) : `${withDate}-${seqStr}`;

  const numberingConfig = {
    format: formatPattern,
    nextNumber: nextSeq + 1,
    padLength,
  };

  await tx.setting.upsert({
    where: { key: 'invoice_numbering' },
    update: {
      value: numberingConfig,
    },
    create: {
      key: 'invoice_numbering',
      value: numberingConfig,
    },
  });

  return generated;
}

export async function generateReceiptNumber(tx: any): Promise<string> {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `RCP-${ym}-`;
  const last = await tx.payment.findFirst({
    where: { receiptNumber: { startsWith: prefix } },
    orderBy: { id: 'desc' },
    select: { receiptNumber: true },
  });
  let nextSeq = 1;
  if (last?.receiptNumber) {
    const parts = last.receiptNumber.split('-');
    const parsed = parseInt(parts[parts.length - 1] || '0', 10);
    if (!isNaN(parsed)) nextSeq = parsed + 1;
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

export async function listInvoices(
  filters: {
    page?: number;
    pageSize?: number;
    status?: string;
    invoiceType?: string;
    branchId?: number;
    fromDate?: string;
    toDate?: string;
    search?: string;
  },
  user: FinanceUserContext
) {
  const page = Math.max(1, Number(filters.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(filters.pageSize) || 20));
  const skip = (page - 1) * pageSize;

  const where: any = {};

  const branchWhere = getUserBranchWhere(user, filters.branchId);
  if (branchWhere !== undefined) {
    where.branchId = branchWhere;
  }
  if (filters.status && filters.status !== 'all') {
    if (filters.status === 'overdue') {
      where.OR = [
        { status: 'overdue' },
        {
          status: { in: ['issued', 'partially_paid'] },
          dueDate: { lt: new Date() },
          balanceDue: { gt: 0 },
        },
      ];
    } else {
      where.status = filters.status;
    }
  }
  if (filters.invoiceType && filters.invoiceType !== 'all') {
    where.invoiceType = filters.invoiceType;
  }
  if (filters.fromDate || filters.toDate) {
    where.issueDate = {};
    if (filters.fromDate) where.issueDate.gte = parseBoundaryInTz(filters.fromDate, false);
    if (filters.toDate) where.issueDate.lte = parseBoundaryInTz(filters.toDate, true);
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { invoiceNumber: { contains: q } },
          { partyName: { contains: q } },
          { partyPhone: { contains: q } },
          { partyGstin: { contains: q } },
        ],
      },
    ];
  }

  const summaryWhere: any =
    filters.status && filters.status !== 'all'
      ? { ...where }
      : { ...where, status: { not: 'void' } };

  const overdueWhere: any =
    filters.status === 'void' || filters.status === 'paid' || filters.status === 'draft'
      ? { id: -1 }
      : {
          AND: [
            summaryWhere,
            {
              OR: [
                { status: 'overdue' },
                {
                  status: { in: ['issued', 'partially_paid'] },
                  dueDate: { lt: new Date() },
                  balanceDue: { gt: 0 },
                },
              ],
            },
          ],
        };

  const [items, total, agg, overdueAgg] = await Promise.all([
    prisma.invoice.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ issueDate: 'desc' }, { id: 'desc' }],
      include: {
        branch: { select: { id: true, name: true, code: true } },
        patient: { select: { id: true, name: true, patientCode: true } },
        order: { select: { id: true, orderNumber: true } },
        case: { select: { id: true, stage: true } },
        _count: { select: { items: true, payments: true } },
      },
    }),
    prisma.invoice.count({ where }),
    prisma.invoice.aggregate({
      where: summaryWhere,
      _sum: {
        totalAmount: true,
        paidAmount: true,
        balanceDue: true,
      },
      _count: { id: true },
    }),
    prisma.invoice.aggregate({
      where: overdueWhere,
      _sum: { balanceDue: true },
      _count: { id: true },
    }),
  ]);

  const now = new Date();
  const data = items.map((inv) => {
    const isOverdue =
      inv.status !== 'void' &&
      inv.status !== 'paid' &&
      Number(inv.balanceDue) > 0 &&
      inv.dueDate !== null &&
      new Date(inv.dueDate) < now;
    return {
      ...inv,
      displayStatus: isOverdue && inv.status !== 'draft' ? 'overdue' : inv.status,
      isOverdue,
    };
  });

  return {
    data,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize) || 1,
    },
    summary: {
      invoiceCount: agg._count.id || 0,
      totalBilled: round2(Number(agg._sum.totalAmount || 0)),
      totalCollected: round2(Number(agg._sum.paidAmount || 0)),
      totalOutstanding: round2(Number(agg._sum.balanceDue || 0)),
      overdueCount: overdueAgg._count.id || 0,
      overdueAmount: round2(Number(overdueAgg._sum.balanceDue || 0)),
    },
  };
}

export async function getInvoiceById(id: number) {
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      branch: {
        select: {
          id: true,
          name: true,
          code: true,
          legalName: true,
          gstin: true,
          state: true,
          stateCode: true,
          address: true,
        },
      },
      patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
      case: { select: { id: true, stage: true, setting: true, estimatedAmount: true, depositAmount: true } },
      order: { select: { id: true, orderNumber: true, status: true, paymentStatus: true } },
      labInvestigation: { select: { id: true, testName: true, status: true, paymentStatus: true } },
      customer: { select: { id: true, name: true, phoneNorm: true, gstin: true } },
      createdBy: { select: { id: true, name: true } },
      items: {
        include: { product: { select: { id: true, name: true, sku: true } } },
        orderBy: { id: 'asc' },
      },
      payments: {
        include: { recordedBy: { select: { id: true, name: true } } },
        orderBy: { paymentDate: 'desc' },
      },
    },
  });

  if (!invoice) {
    const err: any = new Error('Invoice not found');
    err.statusCode = 404;
    throw err;
  }

  return invoice;
}

export async function getInvoiceSourceOptions(type: string, search?: string) {
  const q = search?.trim() || '';

  if (type === 'order') {
    const orders = await prisma.order.findMany({
      where: {
        status: { not: 'cancelled' },
        ...(q
          ? {
              OR: [
                { orderNumber: { contains: q } },
                { recipientName: { contains: q } },
                { phoneNumber: { contains: q } },
              ],
            }
          : {}),
      },
      take: 25,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        recipientName: true,
        phoneNumber: true,
        totalAmount: true,
        paymentStatus: true,
        createdAt: true,
      },
    });
    return orders.map((o) => ({
      id: o.id,
      label: `${o.orderNumber} — ${o.recipientName} (₹${Number(o.totalAmount).toFixed(2)})`,
      amount: Number(o.totalAmount),
      paymentStatus: o.paymentStatus,
    }));
  }

  if (type === 'case_billing') {
    const idDigits = q.replace(/^(case\s*#?|#)/i, '').trim();
    const numericId = /^\d+$/.test(idDigits) ? Number(idDigits) : null;
    const cases = await prisma.case.findMany({
      where: q
        ? {
            OR: [
              ...(numericId ? [{ id: numericId }] : []),
              { patient: { name: { contains: q } } },
              { patient: { patientCode: { contains: q } } },
              { patient: { mobileNorm: { contains: q } } },
            ],
          }
        : {},
      take: 25,
      orderBy: { createdAt: 'desc' },
      include: {
        patient: { select: { id: true, name: true, patientCode: true } },
        casePackages: {
          select: { id: true, packageName: true, days: true, totalAmount: true, status: true },
          orderBy: { id: 'desc' },
        },
      },
    });
    return cases.map((c) => ({
      id: c.id,
      label: `Case #${c.id} — ${c.patient.name} (${c.patient.patientCode}) • Est ₹${Number(c.estimatedAmount || 0).toFixed(2)}`,
      amount: Number(c.estimatedAmount || 0),
      casePackages: c.casePackages,
    }));
  }

  if (type === 'lab') {
    const idDigits = q.replace(/^(lab-?|case\s*#?|#)/i, '').trim();
    const numericId = /^\d+$/.test(idDigits) ? Number(idDigits) : null;
    const labs = await prisma.labInvestigation.findMany({
      where: q
        ? {
            OR: [
              ...(numericId ? [{ id: numericId }, { caseId: numericId }] : []),
              { testName: { contains: q } },
              { case: { patient: { name: { contains: q } } } },
              { case: { patient: { patientCode: { contains: q } } } },
              { case: { patient: { mobileNorm: { contains: q } } } },
            ],
          }
        : {},
      take: 25,
      orderBy: { orderedAt: 'desc' },
      include: {
        case: {
          include: {
            patient: { select: { id: true, name: true, patientCode: true } },
            casePackages: {
              select: { id: true, packageName: true, days: true, totalAmount: true, status: true },
              orderBy: { id: 'desc' },
            },
          },
        },
      },
    });
    return labs.map((l) => ({
      id: l.id,
      caseId: l.caseId,
      label: `LAB-${l.id} — ${l.testName} (${l.case.patient.name}) • ₹${Number(l.billingAmount).toFixed(2)}`,
      amount: Number(l.billingAmount),
      paymentStatus: l.paymentStatus,
      casePackages: l.case.casePackages,
    }));
  }

  if (type === 'case_package') {
    const idDigits = q.replace(/^(case\s*#?|#)/i, '').trim();
    const numericId = /^\d+$/.test(idDigits) ? Number(idDigits) : null;
    const pkgs = await prisma.casePackage.findMany({
      where: q
        ? {
            OR: [
              ...(numericId ? [{ id: numericId }, { caseId: numericId }] : []),
              { packageName: { contains: q } },
              { case: { patient: { name: { contains: q } } } },
              { case: { patient: { patientCode: { contains: q } } } },
              { case: { patient: { mobileNorm: { contains: q } } } },
            ],
          }
        : {},
      take: 25,
      orderBy: { id: 'desc' },
      include: {
        case: {
          include: {
            patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
          },
        },
      },
    });
    return pkgs.map((cp) => ({
      id: cp.id,
      caseId: cp.caseId,
      patientId: cp.case.patientId,
      partyName: cp.case.patient.name,
      partyPhone: cp.case.patient.mobileNorm,
      packageName: cp.packageName,
      label: `Case #${cp.caseId} — ${cp.case.patient.name} • ${cp.packageName} (${cp.days}d • ₹${Number(cp.totalAmount).toFixed(2)})`,
      amount: Number(cp.totalAmount),
    }));
  }

  return [];
}

export async function createInvoice(input: CreateInvoiceInput, user: FinanceUserContext) {
  return prisma.$transaction(async (tx) => {
    let branchId = input.branchId || user.branchId || user.branchIds?.[0];
    if (!branchId) {
      const firstBranch = await tx.branch.findFirst({
        where: { archivedAt: null },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      branchId = firstBranch?.id;
    }
    if (!branchId) {
      const err: any = new Error('No active branch found for invoice');
      err.statusCode = 400;
      throw err;
    }

    let partyName = input.partyName?.trim() || '';
    let partyPhone = input.partyPhone || null;
    let partyEmail = input.partyEmail || null;
    let partyAddress = input.partyAddress || null;
    let partyGstin = input.partyGstin?.trim().toUpperCase() || null;

    let patientId = input.patientId || null;
    let caseId = input.caseId || null;
    let orderId = input.orderId || null;
    let labInvestigationId = input.labInvestigationId || null;
    let customerId = input.customerId || null;
    let isInterState = Boolean(input.isInterState);
    let placeOfSupply = input.placeOfSupply || null;

    let rawItems = input.items ? [...input.items] : [];

    // Auto-populate from Order
    if (input.invoiceType === 'order' && input.orderId) {
      const order = await tx.order.findUnique({
        where: { id: input.orderId },
        include: {
          customer: true,
          items: {
            include: {
              product: { select: { id: true, name: true, hsnCode: true, gstRate: true, taxInclusive: true } },
            },
          },
        },
      });
      if (!order) {
        const err: any = new Error('Linked order not found');
        err.statusCode = 404;
        throw err;
      }
      orderId = order.id;
      customerId = order.customerId;
      if (!partyName) partyName = order.recipientName;
      if (!partyPhone) partyPhone = order.phoneNumber;
      if (!partyAddress) partyAddress = [order.shippingAddress, order.city, order.state, order.pincode].filter(Boolean).join(', ');
      if (!partyGstin) partyGstin = order.customerGstin || order.customer?.gstin || null;
      isInterState = order.isInterState;
      placeOfSupply = order.placeOfSupply || placeOfSupply;

      if (rawItems.length === 0) {
        rawItems = order.items.map((item) => {
          const itemGstRate = Number(item.gstRate || 0);
          const effectiveGstRate = itemGstRate > 0 ? itemGstRate : Number(item.product?.gstRate || 0);
          const effectiveTaxInclusive =
            itemGstRate > 0 ? item.taxInclusive : (item.product?.taxInclusive ?? item.taxInclusive ?? true);
          return {
            productId: item.productId,
            description: item.product?.name || `Product #${item.productId}`,
            hsnSac: item.hsnCode || item.product?.hsnCode || null,
            quantity: item.quantity,
            unitPrice: Number(item.unitPrice),
            discount: 0,
            gstRate: effectiveGstRate,
            taxInclusive: effectiveTaxInclusive,
          };
        });
        if (Number(order.shippingCharge || 0) > 0) {
          rawItems.push({
            productId: null,
            description: 'Shipping & Handling Charge',
            hsnSac: '996812',
            quantity: 1,
            unitPrice: Number(order.shippingCharge),
            discount: 0,
            gstRate: 0,
            taxInclusive: true,
          });
        }
      }
    }

    // Auto-populate from Case
    if (input.invoiceType === 'case_billing' && input.caseId) {
      const caseRecord = await tx.case.findUnique({
        where: { id: input.caseId },
        include: { patient: true },
      });
      if (!caseRecord) {
        const err: any = new Error('Linked case not found');
        err.statusCode = 404;
        throw err;
      }
      caseId = caseRecord.id;
      patientId = caseRecord.patientId;
      branchId = caseRecord.branchId;
      if (!partyName) partyName = caseRecord.patient.name;
      if (!partyPhone) partyPhone = caseRecord.patient.mobileNorm;

      if (rawItems.length === 0) {
        const est = Number(caseRecord.estimatedAmount || 0);
        rawItems.push({
          productId: null,
          description: `Clinical Treatment — Case #${caseRecord.id} (${caseRecord.setting || 'OPD'})`,
          hsnSac: caseRecord.sacCode || '999311',
          quantity: 1,
          unitPrice: est,
          discount: 0,
          gstRate: Number(caseRecord.gstRate || 0),
          taxInclusive: caseRecord.taxInclusive,
        });
      }
    }

    // Auto-populate from Lab Investigation
    if (input.invoiceType === 'lab' && input.labInvestigationId) {
      const lab = await tx.labInvestigation.findUnique({
        where: { id: input.labInvestigationId },
        include: { case: { include: { patient: true } } },
      });
      if (!lab) {
        const err: any = new Error('Linked lab investigation not found');
        err.statusCode = 404;
        throw err;
      }
      labInvestigationId = lab.id;
      caseId = lab.caseId;
      patientId = lab.case.patientId;
      branchId = lab.case.branchId;
      if (!partyName) partyName = lab.case.patient.name;
      if (!partyPhone) partyPhone = lab.case.patient.mobileNorm;

      if (rawItems.length === 0) {
        rawItems.push({
          productId: null,
          description: `Lab Investigation — ${lab.testName}`,
          hsnSac: lab.sacCode || '999312',
          quantity: 1,
          unitPrice: Number(lab.billingAmount || 0),
          discount: 0,
          gstRate: Number(lab.gstRate || 0),
          taxInclusive: lab.taxInclusive,
        });
      }
    }

    if (!partyName) {
      const err: any = new Error('Party name is required');
      err.statusCode = 400;
      throw err;
    }
    if (rawItems.length === 0) {
      const err: any = new Error('At least one invoice line item is required');
      err.statusCode = 400;
      throw err;
    }

    // Compute line GST
    const lineResults = rawItems.map((item) => {
      const gst = calculateLineGst({
        unitPrice: Number(item.unitPrice),
        quantity: Number(item.quantity),
        discount: Number(item.discount || 0),
        gstRate: Number(item.gstRate || 0),
        taxInclusive: item.taxInclusive ?? true,
        isInterState,
      });
      return { item, gst };
    });

    const docSummary = summarizeDocumentGst(
      lineResults.map((r) => r.gst),
      0
    );

    const subtotal = round2(
      lineResults.reduce((sum, r) => sum + Number(r.item.unitPrice) * Number(r.item.quantity), 0)
    );
    const lineDiscounts = round2(
      lineResults.reduce((sum, r) => sum + Number(r.item.discount || 0), 0)
    );
    const extraDiscount = round2(Number(input.discountAmount || 0));
    const totalDiscount = round2(lineDiscounts + extraDiscount);
    const totalAmount = round2(Math.max(0, docSummary.grandTotal - extraDiscount));

    const coveredByPackage = Boolean(input.coveredByPackage || input.coveredCasePackageId);
    let coveredCasePackageId: number | null = input.coveredCasePackageId || null;
    let coveredPackageName: string | null = input.coveredPackageName?.trim() || null;

    if (coveredCasePackageId) {
      const cp = await tx.casePackage.findUnique({
        where: { id: coveredCasePackageId },
        select: { id: true, packageName: true },
      });
      if (cp) {
        coveredPackageName = cp.packageName;
      }
    }

    let paidAmount = 0;
    if (coveredByPackage) {
      paidAmount = totalAmount;
    } else if (input.initialPayment && input.initialPayment.amount > 0) {
      paidAmount = round2(Math.min(totalAmount, Number(input.initialPayment.amount)));
    }
    const balanceDue = round2(Math.max(0, totalAmount - paidAmount));

    let status: string = input.status || 'issued';
    if (coveredByPackage) {
      status = 'paid';
    } else if (status !== 'draft') {
      if (totalAmount > 0 && paidAmount >= totalAmount) status = 'paid';
      else if (paidAmount > 0) status = 'partially_paid';
    }

    let resolvedNotes = input.notes || null;
    if (coveredByPackage && coveredPackageName) {
      const pkgNote = `Covered under Package: ${coveredPackageName}`;
      resolvedNotes = resolvedNotes ? (resolvedNotes.includes(pkgNote) ? resolvedNotes : `${resolvedNotes}\n${pkgNote}`) : pkgNote;
    }

    const invoiceNumber = await generateInvoiceNumber(tx);

    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber,
        invoiceType: input.invoiceType,
        status,
        branchId,
        patientId,
        caseId,
        orderId,
        labInvestigationId,
        customerId,
        partyName,
        partyPhone,
        partyEmail,
        partyAddress,
        partyGstin,
        subtotal,
        discountAmount: totalDiscount,
        taxableAmount: docSummary.taxableAmount,
        cgstAmount: docSummary.cgstAmount,
        sgstAmount: docSummary.sgstAmount,
        igstAmount: docSummary.igstAmount,
        totalTax: docSummary.totalTax,
        totalAmount,
        paidAmount,
        balanceDue,
        isInterState,
        placeOfSupply: placeOfSupply || (isInterState ? 'Inter-State' : 'Intra-State'),
        coveredByPackage,
        coveredCasePackageId,
        coveredPackageName,
        issueDate: input.issueDate ? new Date(input.issueDate) : new Date(),
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        notes: resolvedNotes,
        terms: input.terms || null,
        createdById: user.id,
        items: {
          create: lineResults.map(({ item, gst }) => ({
            productId: item.productId || null,
            description: item.description,
            hsnSac: item.hsnSac || null,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount || 0,
            gstRate: item.gstRate || 0,
            taxInclusive: item.taxInclusive ?? true,
            taxableAmount: gst.taxableAmount,
            cgstAmount: gst.cgstAmount,
            sgstAmount: gst.sgstAmount,
            igstAmount: gst.igstAmount,
            totalTax: gst.totalTax,
            lineTotal: gst.lineTotal,
          })),
        },
      },
      include: { items: true },
    });

    if (!coveredByPackage && paidAmount > 0 && input.initialPayment) {
      const receiptNumber = await generateReceiptNumber(tx);
      await tx.payment.create({
        data: {
          receiptNumber,
          invoiceId: invoice.id,
          branchId,
          amount: paidAmount,
          paymentMethod: input.initialPayment.paymentMethod,
          paymentType: 'payment',
          referenceNumber: input.initialPayment.referenceNumber || null,
          notes: input.initialPayment.notes || 'Initial payment on invoice creation',
          recordedById: user.id,
        },
      });
    }

    // Sync linked Order / Lab paymentStatus if fully paid
    if (status === 'paid') {
      if (orderId) {
        await tx.order.update({
          where: { id: orderId },
          data: { paymentStatus: 'paid' },
        });
      }
      if (labInvestigationId) {
        await tx.labInvestigation.update({
          where: { id: labInvestigationId },
          data: { paymentStatus: 'paid' },
        });
      }
    }

    return invoice;
  });
}

export async function updateInvoice(id: number, input: UpdateInvoiceInput) {
  const existing = await prisma.invoice.findUnique({ where: { id } });
  if (!existing) {
    const err: any = new Error('Invoice not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing.status === 'void') {
    const err: any = new Error('Cannot edit a voided invoice');
    err.statusCode = 400;
    throw err;
  }

  return prisma.invoice.update({
    where: { id },
    data: {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate ? new Date(input.dueDate) : null } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      ...(input.terms !== undefined ? { terms: input.terms } : {}),
      ...(input.partyGstin !== undefined ? { partyGstin: input.partyGstin } : {}),
      ...(input.partyAddress !== undefined ? { partyAddress: input.partyAddress } : {}),
    },
  });
}

export async function voidInvoice(id: number, reason: string) {
  const existing = await prisma.invoice.findUnique({ where: { id } });
  if (!existing) {
    const err: any = new Error('Invoice not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing.status === 'void') {
    const err: any = new Error('Invoice is already voided');
    err.statusCode = 400;
    throw err;
  }

  return prisma.invoice.update({
    where: { id },
    data: {
      status: 'void',
      voidedAt: new Date(),
      voidReason: reason,
    },
  });
}

export async function recordInvoicePayment(
  invoiceId: number,
  input: RecordPaymentInput,
  user: FinanceUserContext
) {
  return prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) {
      const err: any = new Error('Invoice not found');
      err.statusCode = 404;
      throw err;
    }
    if (invoice.status === 'void') {
      const err: any = new Error('Cannot record payment for a voided invoice');
      err.statusCode = 400;
      throw err;
    }

    const totalAmount = Number(invoice.totalAmount);
    const currentPaid = Number(invoice.paidAmount);
    const delta = input.paymentType === 'refund' ? -Number(input.amount) : Number(input.amount);
    const newPaid = round2(Math.max(0, Math.min(totalAmount, currentPaid + delta)));
    const newBalance = round2(Math.max(0, totalAmount - newPaid));

    let nextStatus = invoice.status;
    if (newPaid >= totalAmount && totalAmount > 0) {
      nextStatus = 'paid';
    } else if (newPaid > 0) {
      nextStatus = 'partially_paid';
    } else {
      nextStatus = 'issued';
    }

    const receiptNumber = await generateReceiptNumber(tx);
    const payment = await tx.payment.create({
      data: {
        receiptNumber,
        invoiceId,
        branchId: invoice.branchId,
        amount: round2(Number(input.amount)),
        paymentMethod: input.paymentMethod,
        paymentType: input.paymentType || 'payment',
        referenceNumber: input.referenceNumber || null,
        paymentDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
        notes: input.notes || null,
        recordedById: user.id,
      },
    });

    const updatedInvoice = await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        paidAmount: newPaid,
        balanceDue: newBalance,
        status: nextStatus,
      },
    });

    if (nextStatus === 'paid') {
      if (invoice.orderId) {
        await tx.order.update({
          where: { id: invoice.orderId },
          data: { paymentStatus: 'paid' },
        });
      }
      if (invoice.labInvestigationId) {
        await tx.labInvestigation.update({
          where: { id: invoice.labInvestigationId },
          data: { paymentStatus: 'paid', paymentMethod: input.paymentMethod },
        });
      }
    }

    return { payment, invoice: updatedInvoice };
  });
}

