import { prisma } from '../../database/client';
import { UserContext } from '../rbac/scope';
import { recordAuditLog } from '../audit/audit.service';
import { StockStatuses } from '@hospital-crm/shared';

export interface PurchaseItemInput {
  productId: number;
  batchNo?: string | null;
  manufactureDate?: string | null;
  expiryDate?: string | null;
  quantity: number;
  freeQuantity?: number;
  purchasePrice: number;
  sellingPrice?: number | null;
  gstRate?: number;
}

export interface CreatePurchaseInput {
  supplierId: number;
  billNumber: string;
  billDate: string;
  dueDate?: string | null;
  discountAmount?: number;
  paidAmount?: number;
  paymentStatus?: 'unpaid' | 'partial' | 'paid';
  paymentMethod?: string | null;
  paymentReference?: string | null;
  notes?: string | null;
  items: PurchaseItemInput[];
}

function parseDateOrNull(val?: string | null): Date | null {
  if (!val || !String(val).trim()) return null;
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

export async function listPurchases(params: {
  supplierId?: number;
  paymentStatus?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
} = {}) {
  const where: any = { archivedAt: null };
  if (params.supplierId) where.supplierId = params.supplierId;
  if (params.paymentStatus && params.paymentStatus !== 'all') {
    where.paymentStatus = params.paymentStatus;
  }
  if (params.search && params.search.trim()) {
    const q = params.search.trim();
    where.OR = [
      { billNumber: { contains: q } },
      { purchaseNumber: { contains: q } },
      { supplier: { name: { contains: q } } },
    ];
  }
  if (params.startDate || params.endDate) {
    where.billDate = {};
    if (params.startDate) where.billDate.gte = new Date(params.startDate);
    if (params.endDate) where.billDate.lte = new Date(params.endDate);
  }

  const purchases = await prisma.purchaseEntry.findMany({
    where,
    orderBy: [{ billDate: 'desc' }, { id: 'desc' }],
    include: {
      supplier: { select: { id: true, name: true, phone: true, gstin: true } },
      createdBy: { select: { id: true, name: true } },
      _count: { select: { items: true } },
    },
  });

  let totalBilled = 0;
  let totalPaid = 0;
  for (const p of purchases) {
    totalBilled += Number(p.totalAmount || 0);
    totalPaid += Number(p.paidAmount || 0);
  }

  return {
    items: purchases,
    summary: {
      count: purchases.length,
      totalBilled: Math.round(totalBilled * 100) / 100,
      totalPaid: Math.round(totalPaid * 100) / 100,
      totalPending: Math.round(Math.max(0, totalBilled - totalPaid) * 100) / 100,
    },
  };
}

export async function getPurchaseById(id: number) {
  const purchase = await prisma.purchaseEntry.findFirst({
    where: { id, archivedAt: null },
    include: {
      supplier: true,
      createdBy: { select: { id: true, name: true } },
      items: {
        include: {
          product: {
            select: { id: true, sku: true, name: true, medicineCompany: true, unit: true, packSize: true },
          },
          batch: {
            select: { id: true, batchNo: true, stockQuantity: true, manufactureDate: true, expiryDate: true, price: true },
          },
        },
      },
    },
  });
  if (!purchase) {
    throw { statusCode: 404, code: 'NOT_FOUND', message: 'Purchase entry not found' };
  }
  return purchase;
}

export async function createPurchase(input: CreatePurchaseInput, user: UserContext) {
  if (!input.supplierId) {
    throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Supplier is required' };
  }
  const billNumber = (input.billNumber || '').trim();
  if (!billNumber) {
    throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Supplier bill number is required' };
  }
  const billDate = parseDateOrNull(input.billDate);
  if (!billDate) {
    throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Valid bill date is required' };
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'At least one purchase item is required' };
  }

  const supplier = await prisma.supplier.findFirst({
    where: { id: Number(input.supplierId), archivedAt: null },
  });
  if (!supplier) {
    throw { statusCode: 404, code: 'NOT_FOUND', message: 'Supplier not found' };
  }

  // Compute totals
  let subtotal = 0;
  let taxAmount = 0;
  const normalizedItems = input.items.map((item) => {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 0));
    const freeQty = Math.max(0, Math.floor(Number(item.freeQuantity) || 0));
    const purchasePrice = Math.max(0, Number(item.purchasePrice) || 0);
    const gstRate = Math.max(0, Number(item.gstRate) || 0);
    const base = qty * purchasePrice;
    const itemTax = (base * gstRate) / 100;
    const lineTotal = base + itemTax;
    subtotal += base;
    taxAmount += itemTax;
    return {
      ...item,
      quantity: qty,
      freeQuantity: freeQty,
      purchasePrice,
      gstRate,
      taxAmount: Math.round(itemTax * 100) / 100,
      lineTotal: Math.round(lineTotal * 100) / 100,
    };
  });

  const discountAmount = Math.max(0, Number(input.discountAmount) || 0);
  const totalAmount = Math.max(0, Math.round((subtotal + taxAmount - discountAmount) * 100) / 100);

  let paidAmount = Math.max(0, Number(input.paidAmount) || 0);
  let paymentStatus: 'unpaid' | 'partial' | 'paid' = input.paymentStatus || 'unpaid';
  if (paymentStatus === 'paid' && paidAmount === 0) {
    paidAmount = totalAmount;
  } else if (paidAmount >= totalAmount && totalAmount > 0) {
    paidAmount = totalAmount;
    paymentStatus = 'paid';
  } else if (paidAmount > 0 && paidAmount < totalAmount) {
    paymentStatus = 'partial';
  } else {
    paymentStatus = 'unpaid';
  }

  const dateTag = billDate.toISOString().slice(0, 10).replace(/-/g, '');
  const randSuffix = Math.floor(1000 + Math.random() * 9000);
  const purchaseNumber = `PUR-${dateTag}-${randSuffix}`;

  const created = await prisma.$transaction(async (tx) => {
    const purchase = await tx.purchaseEntry.create({
      data: {
        purchaseNumber,
        supplierId: supplier.id,
        billNumber,
        billDate,
        dueDate: parseDateOrNull(input.dueDate),
        subtotal: Math.round(subtotal * 100) / 100,
        taxAmount: Math.round(taxAmount * 100) / 100,
        discountAmount: Math.round(discountAmount * 100) / 100,
        totalAmount,
        paidAmount: Math.round(paidAmount * 100) / 100,
        paymentStatus,
        paymentMethod: input.paymentMethod || null,
        paymentReference: input.paymentReference?.trim() || null,
        paidAt: paymentStatus === 'paid' ? new Date() : null,
        notes: input.notes?.trim() || null,
        createdById: user.id,
      },
    });

    const affectedProductIds = new Set<number>();

    for (const item of normalizedItems) {
      const product = await tx.product.findUnique({
        where: { id: Number(item.productId) },
      });
      if (!product || product.archivedAt) {
        throw { statusCode: 400, code: 'INVALID_PRODUCT', message: `Product ID ${item.productId} not found` };
      }

      const addedQty = item.quantity + item.freeQuantity;
      const batchPrice = item.sellingPrice !== undefined && item.sellingPrice !== null && Number(item.sellingPrice) > 0
        ? Number(item.sellingPrice)
        : Number(product.price);

      const batch = await tx.productBatch.create({
        data: {
          productId: product.id,
          supplierId: supplier.id,
          batchNo: item.batchNo?.trim() || null,
          manufactureDate: parseDateOrNull(item.manufactureDate),
          expiryDate: parseDateOrNull(item.expiryDate),
          price: batchPrice,
          stockQuantity: addedQty,
          notes: `Purchase Bill ${billNumber} (${purchaseNumber})`,
          createdById: user.id,
        },
      });

      await tx.purchaseItem.create({
        data: {
          purchaseId: purchase.id,
          productId: product.id,
          batchId: batch.id,
          batchNo: item.batchNo?.trim() || null,
          manufactureDate: parseDateOrNull(item.manufactureDate),
          expiryDate: parseDateOrNull(item.expiryDate),
          quantity: item.quantity,
          freeQuantity: item.freeQuantity,
          purchasePrice: item.purchasePrice,
          sellingPrice: item.sellingPrice ?? null,
          gstRate: item.gstRate,
          taxAmount: item.taxAmount,
          lineTotal: item.lineTotal,
        },
      });

      affectedProductIds.add(product.id);
    }

    // Sync Product.stockQuantity and stockStatus from active batches
    for (const productId of affectedProductIds) {
      const agg = await tx.productBatch.aggregate({
        where: { productId, archivedAt: null },
        _sum: { stockQuantity: true },
      });
      const totalStock = agg._sum.stockQuantity ?? 0;
      const nextStatus = totalStock > 0 ? StockStatuses.IN_STOCK : StockStatuses.OUT_OF_STOCK;

      await tx.product.update({
        where: { id: productId },
        data: {
          stockQuantity: totalStock,
          stockStatus: nextStatus,
          stockUpdatedAt: new Date(),
          stockUpdatedById: user.id,
          stockNote: `Purchase Bill ${billNumber}`,
        },
      });

      await tx.productStockHistory.create({
        data: {
          productId,
          status: nextStatus,
          changedById: user.id,
          note: `Stock added via Purchase ${purchaseNumber} (Bill: ${billNumber}, Supplier: ${supplier.name})`,
        },
      });
    }

    return purchase;
  });

  await recordAuditLog({
    userId: user.id,
    action: 'PURCHASE_CREATE',
    entity: 'purchase',
    entityId: created.id,
    after: {
      purchaseNumber: created.purchaseNumber,
      billNumber: created.billNumber,
      supplierId: supplier.id,
      totalAmount: Number(created.totalAmount),
      paymentStatus: created.paymentStatus,
    },
  });

  return getPurchaseById(created.id);
}

export async function recordPurchasePayment(
  id: number,
  input: {
    paidAmount: number;
    paymentMethod?: string | null;
    paymentReference?: string | null;
    notes?: string | null;
  },
  user: UserContext
) {
  const existing = await prisma.purchaseEntry.findFirst({ where: { id, archivedAt: null } });
  if (!existing) {
    throw { statusCode: 404, code: 'NOT_FOUND', message: 'Purchase entry not found' };
  }

  const totalAmount = Number(existing.totalAmount || 0);
  const nextPaid = Math.min(totalAmount, Math.max(0, Number(input.paidAmount) || 0));
  const nextStatus =
    nextPaid >= totalAmount && totalAmount > 0
      ? 'paid'
      : nextPaid > 0
      ? 'partial'
      : 'unpaid';

  const updated = await prisma.purchaseEntry.update({
    where: { id },
    data: {
      paidAmount: Math.round(nextPaid * 100) / 100,
      paymentStatus: nextStatus,
      paymentMethod: input.paymentMethod !== undefined ? input.paymentMethod : existing.paymentMethod,
      paymentReference: input.paymentReference !== undefined ? input.paymentReference?.trim() || null : existing.paymentReference,
      paidAt: nextStatus === 'paid' ? new Date() : existing.paidAt,
      notes: input.notes !== undefined ? input.notes?.trim() || null : existing.notes,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'PURCHASE_PAYMENT_UPDATE',
    entity: 'purchase',
    entityId: id,
    before: { paidAmount: Number(existing.paidAmount), paymentStatus: existing.paymentStatus },
    after: { paidAmount: Number(updated.paidAmount), paymentStatus: updated.paymentStatus },
  });

  return getPurchaseById(id);
}

