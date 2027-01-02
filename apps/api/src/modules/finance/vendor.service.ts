import { prisma } from '../../database/client';
import { round2 } from '@hospital-crm/shared';
import { UserContext } from '../rbac/scope';
import { recordAuditLog } from '../audit/audit.service';

export interface VendorInput {
  name: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  gstin?: string | null;
  address?: string | null;
  defaultExpenseHeaderId?: number | null;
  notes?: string | null;
  active?: boolean;
}

export interface RecordVendorPaymentInput {
  branchId?: number;
  expenseId?: number | null;
  amount: number;
  paymentMethod: 'cash' | 'upi' | 'card' | 'bank_transfer' | 'cheque';
  referenceNumber?: string | null;
  paymentDate?: string | null;
  notes?: string | null;
  autoAllocate?: boolean;
}

export function computeExpensePaymentStatus(billAmount: number, paidAmount: number): string {
  const bill = round2(billAmount);
  const paid = round2(paidAmount);
  if (paid <= 0) return 'unpaid';
  if (paid + 0.005 < bill) return 'partial';
  if (paid - 0.005 > bill) return 'overpaid';
  return 'paid';
}

export async function generateVendorPaymentNumber(tx: any): Promise<string> {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `VPAY-${ym}-`;
  const last = await tx.vendorPayment.findFirst({
    where: { paymentNumber: { startsWith: prefix } },
    orderBy: { id: 'desc' },
    select: { paymentNumber: true },
  });
  let nextSeq = 1;
  if (last?.paymentNumber) {
    const parts = last.paymentNumber.split('-');
    const parsed = parseInt(parts[parts.length - 1] || '0', 10);
    if (!isNaN(parsed)) nextSeq = parsed + 1;
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

export async function getVendorFinancialSummary(tx: any, vendorId: number) {
  const [billedAgg, paidAgg] = await Promise.all([
    tx.accountExpense.aggregate({
      where: { vendorId },
      _sum: { amount: true },
    }),
    tx.vendorPayment.aggregate({
      where: { vendorId },
      _sum: { amount: true },
    }),
  ]);
  const totalBilled = round2(Number(billedAgg._sum.amount || 0));
  const totalPaid = round2(Number(paidAgg._sum.amount || 0));
  const netBalance = round2(totalPaid - totalBilled);
  return {
    totalBilled,
    totalPaid,
    netBalance,
    creditAvailable: netBalance > 0 ? netBalance : 0,
    payableDue: netBalance < 0 ? round2(Math.abs(netBalance)) : 0,
  };
}

export async function listVendors(params: { search?: string; includeArchived?: boolean } = {}) {
  const where: any = {};
  if (!params.includeArchived) {
    where.archivedAt = null;
  }
  if (params.search && params.search.trim()) {
    const q = params.search.trim();
    where.OR = [
      { name: { contains: q } },
      { contactPerson: { contains: q } },
      { phone: { contains: q } },
      { gstin: { contains: q } },
    ];
  }

  const [vendors, billedGroups, paidGroups] = await Promise.all([
    prisma.expenseVendor.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        defaultExpenseHeader: { select: { id: true, name: true, code: true } },
        _count: {
          select: {
            expenses: true,
            payments: true,
          },
        },
      },
    }),
    prisma.accountExpense.groupBy({
      by: ['vendorId'],
      where: { vendorId: { not: null } },
      _sum: { amount: true },
    }),
    prisma.vendorPayment.groupBy({
      by: ['vendorId'],
      _sum: { amount: true },
    }),
  ]);

  const billedMap = new Map<number, number>();
  for (const g of billedGroups) {
    if (g.vendorId) billedMap.set(g.vendorId, round2(Number(g._sum.amount || 0)));
  }
  const paidMap = new Map<number, number>();
  for (const g of paidGroups) {
    paidMap.set(g.vendorId, round2(Number(g._sum.amount || 0)));
  }

  return vendors.map((v) => {
    const totalBilled = billedMap.get(v.id) || 0;
    const totalPaid = paidMap.get(v.id) || 0;
    const netBalance = round2(totalPaid - totalBilled);
    return {
      ...v,
      summary: {
        totalBilled,
        totalPaid,
        netBalance,
        creditAvailable: netBalance > 0 ? netBalance : 0,
        payableDue: netBalance < 0 ? round2(Math.abs(netBalance)) : 0,
      },
    };
  });
}

export async function getVendorById(id: number) {
  const vendor = await prisma.expenseVendor.findFirst({
    where: { id, archivedAt: null },
    include: {
      defaultExpenseHeader: { select: { id: true, name: true, code: true } },
      expenses: {
        orderBy: [{ expenseDate: 'desc' }, { id: 'desc' }],
        include: {
          branch: { select: { id: true, name: true } },
          expenseHeader: { select: { id: true, name: true, code: true } },
          recordedBy: { select: { id: true, name: true } },
        },
      },
      payments: {
        orderBy: [{ paymentDate: 'desc' }, { id: 'desc' }],
        include: {
          branch: { select: { id: true, name: true } },
          expense: { select: { id: true, expenseNumber: true } },
          recordedBy: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!vendor) {
    const err: any = new Error('Vendor not found');
    err.statusCode = 404;
    throw err;
  }

  const summary = await getVendorFinancialSummary(prisma, vendor.id);

  // Build chronological ledger (oldest -> newest for running balance, then reverse)
  const rawEntries = [
    ...vendor.expenses.map((e) => ({
      id: `EXP-${e.id}`,
      rawId: e.id,
      entryType: 'bill' as const,
      refNumber: e.expenseNumber,
      date: e.expenseDate,
      description: e.expenseHeader?.name || e.category,
      paymentMethod: e.paymentMethod,
      referenceNumber: e.referenceNumber,
      billedAmount: round2(Number(e.amount)),
      paidAmount: 0,
      paymentStatus: e.paymentStatus,
      notes: e.notes,
      recordedByName: e.recordedBy?.name || '—',
    })),
    ...vendor.payments.map((p) => ({
      id: `VPAY-${p.id}`,
      rawId: p.id,
      entryType: 'payment' as const,
      refNumber: p.paymentNumber,
      date: p.paymentDate,
      description: p.expense ? `Payment for ${p.expense.expenseNumber}` : 'Vendor Payment / Settlement',
      paymentMethod: p.paymentMethod,
      referenceNumber: p.referenceNumber,
      billedAmount: 0,
      paidAmount: round2(Number(p.amount)),
      paymentStatus: null,
      notes: p.notes,
      recordedByName: p.recordedBy?.name || '—',
    })),
  ];

  rawEntries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let runningBalance = 0; // positive = advance credit, negative = payable due
  const ledgerWithBalance = rawEntries.map((entry) => {
    runningBalance = round2(runningBalance + entry.paidAmount - entry.billedAmount);
    return { ...entry, runningBalance };
  });

  ledgerWithBalance.reverse();

  return {
    ...vendor,
    summary,
    ledger: ledgerWithBalance,
  };
}

export async function createVendor(input: VendorInput, user: UserContext) {
  const name = (input.name || '').trim();
  if (!name) {
    const err: any = new Error('Vendor name is required');
    err.statusCode = 400;
    throw err;
  }

  const existing = await prisma.expenseVendor.findFirst({ where: { name } });
  if (existing && !existing.archivedAt) {
    const err: any = new Error(`Vendor "${name}" already exists`);
    err.statusCode = 409;
    throw err;
  }

  const data = {
    name,
    contactPerson: input.contactPerson?.trim() || null,
    phone: input.phone?.trim() || null,
    email: input.email?.trim() || null,
    gstin: input.gstin?.trim().toUpperCase() || null,
    address: input.address?.trim() || null,
    defaultExpenseHeaderId: input.defaultExpenseHeaderId || null,
    notes: input.notes?.trim() || null,
    active: input.active ?? true,
    archivedAt: null,
  };

  const vendor = existing
    ? await prisma.expenseVendor.update({
        where: { id: existing.id },
        data,
        include: { defaultExpenseHeader: { select: { id: true, name: true, code: true } } },
      })
    : await prisma.expenseVendor.create({
        data,
        include: { defaultExpenseHeader: { select: { id: true, name: true, code: true } } },
      });

  await recordAuditLog({
    userId: user.id,
    action: 'VENDOR_CREATE',
    entity: 'expense_vendor',
    entityId: vendor.id,
    after: { name: vendor.name },
  });

  return {
    ...vendor,
    summary: { totalBilled: 0, totalPaid: 0, netBalance: 0, creditAvailable: 0, payableDue: 0 },
  };
}

export async function updateVendor(id: number, input: Partial<VendorInput>, user: UserContext) {
  const existing = await prisma.expenseVendor.findFirst({ where: { id, archivedAt: null } });
  if (!existing) {
    const err: any = new Error('Vendor not found');
    err.statusCode = 404;
    throw err;
  }

  const data: any = {};
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) {
      const err: any = new Error('Vendor name is required');
      err.statusCode = 400;
      throw err;
    }
    if (name !== existing.name) {
      const dup = await prisma.expenseVendor.findFirst({ where: { name, id: { not: id } } });
      if (dup) {
        const err: any = new Error(`Vendor "${name}" already exists`);
        err.statusCode = 409;
        throw err;
      }
    }
    data.name = name;
  }
  if (input.contactPerson !== undefined) data.contactPerson = input.contactPerson?.trim() || null;
  if (input.phone !== undefined) data.phone = input.phone?.trim() || null;
  if (input.email !== undefined) data.email = input.email?.trim() || null;
  if (input.gstin !== undefined) data.gstin = input.gstin?.trim().toUpperCase() || null;
  if (input.address !== undefined) data.address = input.address?.trim() || null;
  if (input.defaultExpenseHeaderId !== undefined) {
    data.defaultExpenseHeaderId = input.defaultExpenseHeaderId || null;
  }
  if (input.notes !== undefined) data.notes = input.notes?.trim() || null;
  if (input.active !== undefined) data.active = Boolean(input.active);

  const updated = await prisma.expenseVendor.update({
    where: { id },
    data,
    include: { defaultExpenseHeader: { select: { id: true, name: true, code: true } } },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'VENDOR_UPDATE',
    entity: 'expense_vendor',
    entityId: id,
    after: { name: updated.name },
  });

  return updated;
}

export async function archiveVendor(id: number, user: UserContext) {
  const existing = await prisma.expenseVendor.findFirst({ where: { id, archivedAt: null } });
  if (!existing) {
    const err: any = new Error('Vendor not found');
    err.statusCode = 404;
    throw err;
  }

  await prisma.expenseVendor.update({
    where: { id },
    data: { archivedAt: new Date(), active: false },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'VENDOR_ARCHIVE',
    entity: 'expense_vendor',
    entityId: id,
    after: { name: existing.name },
  });

  return { archived: true };
}

export async function recordVendorPayment(
  vendorId: number,
  input: RecordVendorPaymentInput,
  user: UserContext
) {
  const amount = round2(Number(input.amount || 0));
  if (!amount || amount <= 0) {
    const err: any = new Error('Payment amount must be greater than zero');
    err.statusCode = 400;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    const vendor = await tx.expenseVendor.findFirst({ where: { id: vendorId, archivedAt: null } });
    if (!vendor) {
      const err: any = new Error('Vendor not found');
      err.statusCode = 404;
      throw err;
    }

    let branchId: number | undefined = input.branchId || user.branchIds?.[0];
    if (!branchId) {
      const firstBranch = await tx.branch.findFirst({
        where: { archivedAt: null },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      branchId = firstBranch?.id;
    }
    if (!branchId) {
      const err: any = new Error('No active branch found');
      err.statusCode = 400;
      throw err;
    }

    let targetExpense: any = null;
    if (input.expenseId) {
      targetExpense = await tx.accountExpense.findFirst({
        where: { id: input.expenseId, vendorId },
      });
      if (!targetExpense) {
        const err: any = new Error('Linked expense bill not found for this vendor');
        err.statusCode = 404;
        throw err;
      }
    }

    const paymentNumber = await generateVendorPaymentNumber(tx);
    const payment = await tx.vendorPayment.create({
      data: {
        paymentNumber,
        branchId,
        vendorId,
        expenseId: targetExpense ? targetExpense.id : null,
        amount,
        paymentMethod: input.paymentMethod,
        referenceNumber: input.referenceNumber?.trim() || null,
        paymentDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
        notes: input.notes?.trim() || null,
        recordedById: user.id,
      },
    });

    if (targetExpense) {
      const newPaid = round2(Number(targetExpense.paidAmount || 0) + amount);
      const newStatus = computeExpensePaymentStatus(Number(targetExpense.amount), newPaid);
      await tx.accountExpense.update({
        where: { id: targetExpense.id },
        data: { paidAmount: newPaid, paymentStatus: newStatus },
      });
    } else if (input.autoAllocate !== false) {
      // Allocate across oldest unpaid/partial bills FIFO
      let remaining = amount;
      const openBills = await tx.accountExpense.findMany({
        where: { vendorId, paymentStatus: { in: ['unpaid', 'partial'] } },
        orderBy: [{ expenseDate: 'asc' }, { id: 'asc' }],
      });
      for (const bill of openBills) {
        if (remaining <= 0) break;
        const billAmt = round2(Number(bill.amount));
        const currentPaid = round2(Number(bill.paidAmount || 0));
        const due = round2(billAmt - currentPaid);
        if (due <= 0) continue;
        const apply = Math.min(remaining, due);
        const updatedPaid = round2(currentPaid + apply);
        await tx.accountExpense.update({
          where: { id: bill.id },
          data: {
            paidAmount: updatedPaid,
            paymentStatus: computeExpensePaymentStatus(billAmt, updatedPaid),
          },
        });
        remaining = round2(remaining - apply);
      }
    }

    await recordAuditLog({
      userId: user.id,
      action: 'VENDOR_PAYMENT_CREATE',
      entity: 'vendor_payment',
      entityId: payment.id,
      after: { vendorId, paymentNumber, amount, expenseId: targetExpense?.id || null },
    });

    return payment;
  });
}

export async function deleteVendorPayment(vendorId: number, paymentId: number, user: UserContext) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.vendorPayment.findFirst({
      where: { id: paymentId, vendorId },
    });
    if (!payment) {
      const err: any = new Error('Vendor payment not found');
      err.statusCode = 404;
      throw err;
    }

    if (payment.expenseId) {
      const expense = await tx.accountExpense.findUnique({ where: { id: payment.expenseId } });
      if (expense) {
        const newPaid = Math.max(0, round2(Number(expense.paidAmount || 0) - Number(payment.amount || 0)));
        const newStatus = computeExpensePaymentStatus(Number(expense.amount), newPaid);
        await tx.accountExpense.update({
          where: { id: expense.id },
          data: { paidAmount: newPaid, paymentStatus: newStatus },
        });
      }
    }

    await tx.vendorPayment.delete({ where: { id: paymentId } });

    await recordAuditLog({
      userId: user.id,
      action: 'VENDOR_PAYMENT_DELETE',
      entity: 'vendor_payment',
      entityId: paymentId,
      after: { vendorId, paymentNumber: payment.paymentNumber, amount: Number(payment.amount) },
    });

    return { deleted: true };
  });
}
