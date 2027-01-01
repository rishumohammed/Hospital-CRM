import { prisma } from '../../database/client';
import { UserContext, getUserBranchWhere } from '../rbac/scope';

export interface ListLabStockQuery {
  branchId?: number;
  category?: string;
  search?: string;
  lowStockOnly?: boolean;
  expiringSoon?: boolean;
  includeInactive?: boolean;
}

export interface CreateLabStockInput {
  branchId?: number;
  name: string;
  sku?: string | null;
  category?: string;
  unit?: string;
  minStockLevel?: number;
  reorderQty?: number;
  unitCost?: number;
  supplierName?: string | null;
  storageLocation?: string | null;
  openingQty?: number;
  batchNumber?: string | null;
  expiryDate?: string | null;
}

export interface UpdateLabStockInput {
  name?: string;
  sku?: string | null;
  category?: string;
  unit?: string;
  minStockLevel?: number;
  reorderQty?: number;
  unitCost?: number;
  supplierName?: string | null;
  storageLocation?: string | null;
  isActive?: boolean;
}

export interface RecordLabStockTxInput {
  type: 'stock_in' | 'consume' | 'wastage' | 'expired' | 'adjust';
  quantity: number;
  batchId?: number | null;
  batchNumber?: string | null;
  expiryDate?: string | null;
  unitCost?: number;
  note?: string | null;
}

function resolveBranchScope(user: UserContext, requestedBranchId?: number): Record<string, any> {
  const scope = getUserBranchWhere(user, requestedBranchId);
  return (scope && typeof scope === 'object' ? scope : {}) as Record<string, any>;
}

export async function listLabStock(query: ListLabStockQuery, user: UserContext) {
  const branchWhere = resolveBranchScope(user, query.branchId);
  const where: any = {
    ...branchWhere,
    ...(query.includeInactive ? {} : { isActive: true }),
    ...(query.category && query.category !== 'all' ? { category: query.category } : {}),
    ...(query.search?.trim()
      ? {
          OR: [
            { name: { contains: query.search.trim() } },
            { sku: { contains: query.search.trim() } },
            { supplierName: { contains: query.search.trim() } },
          ],
        }
      : {}),
  };

  const items = await prisma.labStockItem.findMany({
    where,
    include: {
      branch: { select: { id: true, name: true, code: true } },
      batches: {
        where: { qtyRemaining: { gt: 0 } },
        orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
      },
    },
    orderBy: [{ name: 'asc' }],
  });

  const now = new Date();
  const soonCutoff = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  let totalValue = 0;
  let lowStockCount = 0;
  let expiringSoonCount = 0;

  const enriched = items.map((item) => {
    const qty = Number(item.currentQty || 0);
    const minLevel = Number(item.minStockLevel || 0);
    const unitCost = Number(item.unitCost || 0);
    const isLowStock = qty <= minLevel;
    const nearestBatchWithExpiry = item.batches.find((b) => b.expiryDate !== null);
    const nearestExpiryDate = nearestBatchWithExpiry?.expiryDate || null;
    const isExpiringSoon = Boolean(nearestExpiryDate && new Date(nearestExpiryDate) <= soonCutoff);
    const isExpired = Boolean(nearestExpiryDate && new Date(nearestExpiryDate) < now);

    if (isLowStock) lowStockCount++;
    if (isExpiringSoon) expiringSoonCount++;
    totalValue += qty * unitCost;

    return {
      ...item,
      currentQty: qty,
      minStockLevel: minLevel,
      reorderQty: Number(item.reorderQty || 0),
      unitCost,
      stockValue: Number((qty * unitCost).toFixed(2)),
      isLowStock,
      isExpiringSoon,
      isExpired,
      nearestExpiryDate,
    };
  });

  const filtered = enriched.filter((item) => {
    if (query.lowStockOnly && !item.isLowStock) return false;
    if (query.expiringSoon && !item.isExpiringSoon) return false;
    return true;
  });

  return {
    data: filtered,
    summary: {
      totalItems: enriched.length,
      lowStockCount,
      expiringSoonCount,
      totalValue: Number(totalValue.toFixed(2)),
    },
  };
}

export async function createLabStockItem(input: CreateLabStockInput, user: UserContext) {
  let branchId: number | undefined = input.branchId || user.branchIds?.[0];
  if (!branchId) {
    const firstBranch = await prisma.branch.findFirst({
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    branchId = firstBranch?.id;
  }
  if (!branchId) {
    const err = new Error('No branch found for lab stock item');
    (err as any).statusCode = 400;
    throw err;
  }
  if (user.branchIds && user.branchIds.length > 0 && !user.branchIds.includes(branchId)) {
    const err = new Error('Access denied for the selected branch');
    (err as any).statusCode = 403;
    throw err;
  }

  const openingQty = Math.max(0, Number(input.openingQty || 0));
  const unitCost = Math.max(0, Number(input.unitCost || 0));

  return prisma.$transaction(async (tx) => {
    const created = await tx.labStockItem.create({
      data: {
        branchId: branchId!,
        name: input.name.trim(),
        sku: input.sku?.trim() || null,
        category: input.category || 'reagent',
        unit: input.unit || 'pcs',
        currentQty: openingQty,
        minStockLevel: Math.max(0, Number(input.minStockLevel || 0)),
        reorderQty: Math.max(0, Number(input.reorderQty || 0)),
        unitCost,
        supplierName: input.supplierName?.trim() || null,
        storageLocation: input.storageLocation?.trim() || null,
      },
      include: {
        branch: { select: { id: true, name: true, code: true } },
      },
    });

    if (openingQty > 0) {
      const batch = await tx.labStockBatch.create({
        data: {
          stockItemId: created.id,
          batchNumber: input.batchNumber?.trim() || 'OPENING',
          expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
          qtyRemaining: openingQty,
          unitCost,
        },
      });
      await tx.labStockTransaction.create({
        data: {
          stockItemId: created.id,
          batchId: batch.id,
          branchId: branchId!,
          type: 'stock_in',
          quantity: openingQty,
          balanceAfter: openingQty,
          referenceType: 'manual',
          note: 'Opening stock',
          createdById: user.id,
        },
      });
    }

    return created;
  });
}

async function getAuthorizedStockItem(id: number, user: UserContext) {
  const item = await prisma.labStockItem.findFirst({
    where: {
      id,
      ...resolveBranchScope(user),
    },
  });
  if (!item) {
    const err = new Error('Lab stock item not found or access denied');
    (err as any).statusCode = 404;
    throw err;
  }
  return item;
}

export async function updateLabStockItem(id: number, input: UpdateLabStockInput, user: UserContext) {
  await getAuthorizedStockItem(id, user);
  return prisma.labStockItem.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.sku !== undefined ? { sku: input.sku?.trim() || null } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.unit !== undefined ? { unit: input.unit } : {}),
      ...(input.minStockLevel !== undefined ? { minStockLevel: Math.max(0, Number(input.minStockLevel)) } : {}),
      ...(input.reorderQty !== undefined ? { reorderQty: Math.max(0, Number(input.reorderQty)) } : {}),
      ...(input.unitCost !== undefined ? { unitCost: Math.max(0, Number(input.unitCost)) } : {}),
      ...(input.supplierName !== undefined ? { supplierName: input.supplierName?.trim() || null } : {}),
      ...(input.storageLocation !== undefined ? { storageLocation: input.storageLocation?.trim() || null } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}

export async function deleteLabStockItem(id: number, user: UserContext) {
  await getAuthorizedStockItem(id, user);
  await prisma.labStockItem.delete({ where: { id } });
  return { success: true };
}

export async function recordLabStockTransaction(
  id: number,
  input: RecordLabStockTxInput,
  user: UserContext
) {
  await getAuthorizedStockItem(id, user);

  return prisma.$transaction(async (tx) => {
    const item = await tx.labStockItem.findUniqueOrThrow({ where: { id } });
    const currentQty = Number(item.currentQty || 0);
    const rawQty = Number(input.quantity);

    if (!Number.isFinite(rawQty) || rawQty === 0) {
      const err = new Error('Quantity must be non-zero');
      (err as any).statusCode = 400;
      throw err;
    }

    let delta = rawQty;
    if (input.type === 'stock_in') {
      delta = Math.abs(rawQty);
    } else if (input.type === 'consume' || input.type === 'wastage' || input.type === 'expired') {
      delta = -Math.abs(rawQty);
    }

    const nextBalance = Number((currentQty + delta).toFixed(2));
    if (nextBalance < 0) {
      const err = new Error(`Insufficient stock. Available: ${currentQty} ${item.unit}`);
      (err as any).statusCode = 400;
      throw err;
    }

    let resolvedBatchId: number | null = input.batchId ?? null;
    const cost = input.unitCost !== undefined ? Math.max(0, Number(input.unitCost)) : Number(item.unitCost || 0);

    if (input.type === 'stock_in') {
      const batchNo = input.batchNumber?.trim() || `BATCH-${new Date().toISOString().slice(0, 10)}`;
      const existingBatch = await tx.labStockBatch.findUnique({
        where: { stockItemId_batchNumber: { stockItemId: id, batchNumber: batchNo } },
      });
      if (existingBatch) {
        const updatedBatch = await tx.labStockBatch.update({
          where: { id: existingBatch.id },
          data: {
            qtyRemaining: Number(existingBatch.qtyRemaining) + delta,
            unitCost: cost,
            ...(input.expiryDate ? { expiryDate: new Date(input.expiryDate) } : {}),
          },
        });
        resolvedBatchId = updatedBatch.id;
      } else {
        const createdBatch = await tx.labStockBatch.create({
          data: {
            stockItemId: id,
            batchNumber: batchNo,
            expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
            qtyRemaining: delta,
            unitCost: cost,
          },
        });
        resolvedBatchId = createdBatch.id;
      }
    } else if (delta < 0) {
      let remainingToDeduct = Math.abs(delta);
      if (resolvedBatchId) {
        const targetBatch = await tx.labStockBatch.findFirst({
          where: { id: resolvedBatchId, stockItemId: id },
        });
        if (targetBatch) {
          const take = Math.min(Number(targetBatch.qtyRemaining), remainingToDeduct);
          await tx.labStockBatch.update({
            where: { id: targetBatch.id },
            data: { qtyRemaining: Number((Number(targetBatch.qtyRemaining) - take).toFixed(2)) },
          });
          remainingToDeduct -= take;
        }
      }
      if (remainingToDeduct > 0) {
        const batches = await tx.labStockBatch.findMany({
          where: { stockItemId: id, qtyRemaining: { gt: 0 } },
          orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
        });
        for (const b of batches) {
          if (remainingToDeduct <= 0) break;
          const avail = Number(b.qtyRemaining);
          const take = Math.min(avail, remainingToDeduct);
          await tx.labStockBatch.update({
            where: { id: b.id },
            data: { qtyRemaining: Number((avail - take).toFixed(2)) },
          });
          if (!resolvedBatchId) resolvedBatchId = b.id;
          remainingToDeduct -= take;
        }
      }
    }

    const updatedItem = await tx.labStockItem.update({
      where: { id },
      data: {
        currentQty: nextBalance,
        ...(input.type === 'stock_in' && input.unitCost !== undefined ? { unitCost: cost } : {}),
      },
    });

    const transaction = await tx.labStockTransaction.create({
      data: {
        stockItemId: id,
        batchId: resolvedBatchId,
        branchId: item.branchId,
        type: input.type,
        quantity: delta,
        balanceAfter: nextBalance,
        referenceType: 'manual',
        note: input.note?.trim() || null,
        createdById: user.id,
      },
      include: {
        createdBy: { select: { id: true, name: true } },
        batch: { select: { id: true, batchNumber: true, expiryDate: true } },
      },
    });

    return { item: updatedItem, transaction };
  });
}

export async function getLabStockHistory(id: number, user: UserContext) {
  const item = await getAuthorizedStockItem(id, user);
  const [batches, transactions] = await Promise.all([
    prisma.labStockBatch.findMany({
      where: { stockItemId: id, qtyRemaining: { gt: 0 } },
      orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
    }),
    prisma.labStockTransaction.findMany({
      where: { stockItemId: id },
      include: {
        createdBy: { select: { id: true, name: true } },
        batch: { select: { id: true, batchNumber: true, expiryDate: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);

  return { item, batches, transactions };
}

export async function listLabInvestigationMaterials(labId: number, user: UserContext) {
  const lab = await prisma.labInvestigation.findFirst({
    where: {
      id: labId,
      case: {
        archivedAt: null,
        ...resolveBranchScope(user),
      },
    },
    include: {
      case: { select: { id: true, branchId: true, patient: { select: { name: true, patientCode: true } } } },
    },
  });
  if (!lab) {
    const err = new Error('Lab investigation not found or access denied');
    (err as any).statusCode = 404;
    throw err;
  }

  const materials = await prisma.labInvestigationMaterial.findMany({
    where: { labInvestigationId: labId },
    include: {
      stockItem: { select: { id: true, name: true, unit: true, category: true, currentQty: true } },
      recordedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return { lab, materials };
}

export async function recordLabInvestigationMaterials(
  labId: number,
  itemsInput: { stockItemId: number; quantity: number; note?: string | null }[],
  user: UserContext
) {
  const lab = await prisma.labInvestigation.findFirst({
    where: {
      id: labId,
      case: {
        archivedAt: null,
        ...resolveBranchScope(user),
      },
    },
    include: { case: { select: { id: true, branchId: true } } },
  });
  if (!lab) {
    const err = new Error('Lab investigation not found or access denied');
    (err as any).statusCode = 404;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    const createdRows: any[] = [];

    for (const entry of itemsInput) {
      const qty = Number(entry.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        const err = new Error('Quantity must be greater than zero');
        (err as any).statusCode = 400;
        throw err;
      }

      const stockItem = await tx.labStockItem.findFirst({
        where: { id: entry.stockItemId, branchId: lab.case.branchId },
      });
      if (!stockItem) {
        const err = new Error(`Stock item #${entry.stockItemId} not found in this branch`);
        (err as any).statusCode = 404;
        throw err;
      }

      const currentQty = Number(stockItem.currentQty || 0);
      const nextBalance = Number((currentQty - qty).toFixed(2));
      if (nextBalance < 0) {
        const err = new Error(
          `Insufficient stock for "${stockItem.name}". Available: ${currentQty} ${stockItem.unit}`
        );
        (err as any).statusCode = 400;
        throw err;
      }

      // Deduct from earliest expiring batches (FEFO)
      let remaining = qty;
      let firstBatchId: number | null = null;
      const batches = await tx.labStockBatch.findMany({
        where: { stockItemId: stockItem.id, qtyRemaining: { gt: 0 } },
        orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
      });
      for (const b of batches) {
        if (remaining <= 0) break;
        const avail = Number(b.qtyRemaining);
        const take = Math.min(avail, remaining);
        await tx.labStockBatch.update({
          where: { id: b.id },
          data: { qtyRemaining: Number((avail - take).toFixed(2)) },
        });
        if (!firstBatchId) firstBatchId = b.id;
        remaining -= take;
      }

      await tx.labStockItem.update({
        where: { id: stockItem.id },
        data: { currentQty: nextBalance },
      });

      await tx.labStockTransaction.create({
        data: {
          stockItemId: stockItem.id,
          batchId: firstBatchId,
          branchId: stockItem.branchId,
          type: 'consume',
          quantity: -qty,
          balanceAfter: nextBalance,
          referenceType: 'lab_investigation',
          referenceId: labId,
          note: entry.note?.trim() || `Used for ${lab.testName} (Lab #${labId})`,
          createdById: user.id,
        },
      });

      const mat = await tx.labInvestigationMaterial.create({
        data: {
          labInvestigationId: labId,
          stockItemId: stockItem.id,
          quantity: qty,
          unitCost: stockItem.unitCost,
          note: entry.note?.trim() || null,
          recordedById: user.id,
        },
        include: {
          stockItem: { select: { id: true, name: true, unit: true, category: true, currentQty: true } },
          recordedBy: { select: { id: true, name: true } },
        },
      });

      createdRows.push(mat);
    }

    return { materials: createdRows };
  });
}

export async function removeLabInvestigationMaterial(
  labId: number,
  materialId: number,
  user: UserContext
) {
  const lab = await prisma.labInvestigation.findFirst({
    where: {
      id: labId,
      case: {
        archivedAt: null,
        ...resolveBranchScope(user),
      },
    },
    include: { case: { select: { id: true, branchId: true } } },
  });
  if (!lab) {
    const err = new Error('Lab investigation not found or access denied');
    (err as any).statusCode = 404;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    const mat = await tx.labInvestigationMaterial.findFirst({
      where: { id: materialId, labInvestigationId: labId },
    });
    if (!mat) {
      const err = new Error('Material record not found');
      (err as any).statusCode = 404;
      throw err;
    }

    const stockItem = await tx.labStockItem.findUniqueOrThrow({ where: { id: mat.stockItemId } });
    const restoreQty = Number(mat.quantity || 0);
    const nextBalance = Number((Number(stockItem.currentQty || 0) + restoreQty).toFixed(2));

    await tx.labStockItem.update({
      where: { id: stockItem.id },
      data: { currentQty: nextBalance },
    });

    await tx.labStockTransaction.create({
      data: {
        stockItemId: stockItem.id,
        branchId: stockItem.branchId,
        type: 'adjust',
        quantity: restoreQty,
        balanceAfter: nextBalance,
        referenceType: 'lab_investigation',
        referenceId: labId,
        note: `Restored from ${lab.testName} (Lab #${labId})`,
        createdById: user.id,
      },
    });

    await tx.labInvestigationMaterial.delete({ where: { id: materialId } });
    return { success: true };
  });
}

export interface LabPurchaseEntryInput {
  supplierName?: string | null;
  invoiceNumber?: string | null;
  purchaseDate?: string | null;
  note?: string | null;
  items: {
    stockItemId: number;
    quantity: number;
    batchNumber?: string | null;
    expiryDate?: string | null;
    unitCost?: number;
  }[];
}

export async function recordLabPurchaseEntry(input: LabPurchaseEntryInput, user: UserContext) {
  const scope = resolveBranchScope(user);

  return prisma.$transaction(async (tx) => {
    const results: any[] = [];
    const invLabel = input.invoiceNumber?.trim() ? `Purchase #${input.invoiceNumber.trim()}` : 'Purchase Entry';
    const supLabel = input.supplierName?.trim() ? ` • ${input.supplierName.trim()}` : '';
    const extraNote = input.note?.trim() ? ` — ${input.note.trim()}` : '';
    const fullNote = `${invLabel}${supLabel}${extraNote}`;

    for (const entry of input.items) {
      const qty = Number(entry.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        const err = new Error('Purchase quantity must be greater than zero');
        (err as any).statusCode = 400;
        throw err;
      }

      const item = await tx.labStockItem.findFirst({
        where: { id: entry.stockItemId, ...scope },
      });
      if (!item) {
        const err = new Error(`Lab stock item #${entry.stockItemId} not found or access denied`);
        (err as any).statusCode = 404;
        throw err;
      }

      const cost = entry.unitCost !== undefined && entry.unitCost > 0
        ? Number(entry.unitCost)
        : Number(item.unitCost || 0);
      const nextBalance = Number((Number(item.currentQty || 0) + qty).toFixed(2));
      const batchNo =
        entry.batchNumber?.trim() ||
        (input.invoiceNumber?.trim() ? `PUR-${input.invoiceNumber.trim()}` : `PUR-${new Date().toISOString().slice(0, 10)}`);

      const existingBatch = await tx.labStockBatch.findUnique({
        where: { stockItemId_batchNumber: { stockItemId: item.id, batchNumber: batchNo } },
      });

      let batchId: number;
      if (existingBatch) {
        const updatedBatch = await tx.labStockBatch.update({
          where: { id: existingBatch.id },
          data: {
            qtyRemaining: Number(existingBatch.qtyRemaining) + qty,
            unitCost: cost,
            ...(entry.expiryDate ? { expiryDate: new Date(entry.expiryDate) } : {}),
          },
        });
        batchId = updatedBatch.id;
      } else {
        const createdBatch = await tx.labStockBatch.create({
          data: {
            stockItemId: item.id,
            batchNumber: batchNo,
            expiryDate: entry.expiryDate ? new Date(entry.expiryDate) : null,
            qtyRemaining: qty,
            unitCost: cost,
            ...(input.purchaseDate ? { receivedAt: new Date(input.purchaseDate) } : {}),
          },
        });
        batchId = createdBatch.id;
      }

      await tx.labStockItem.update({
        where: { id: item.id },
        data: {
          currentQty: nextBalance,
          ...(cost > 0 ? { unitCost: cost } : {}),
          ...(input.supplierName?.trim() ? { supplierName: input.supplierName.trim() } : {}),
        },
      });

      const txRow = await tx.labStockTransaction.create({
        data: {
          stockItemId: item.id,
          batchId,
          branchId: item.branchId,
          type: 'stock_in',
          quantity: qty,
          balanceAfter: nextBalance,
          referenceType: 'purchase',
          note: fullNote,
          createdById: user.id,
        },
      });
      results.push(txRow);
    }

    return { count: results.length, transactions: results };
  });
}

export async function listLabPurchases(
  filters: { search?: string; startDate?: string; endDate?: string; branchId?: number },
  user: UserContext
) {
  const scope = resolveBranchScope(user, filters.branchId);
  const where: any = {
    ...scope,
    referenceType: 'purchase',
    type: 'stock_in',
  };

  if (filters.startDate || filters.endDate) {
    where.createdAt = {};
    if (filters.startDate) where.createdAt.gte = new Date(`${filters.startDate}T00:00:00`);
    if (filters.endDate) where.createdAt.lte = new Date(`${filters.endDate}T23:59:59`);
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { note: { contains: q } },
      { stockItem: { name: { contains: q } } },
      { stockItem: { supplierName: { contains: q } } },
      { batch: { batchNumber: { contains: q } } },
    ];
  }

  const rows = await prisma.labStockTransaction.findMany({
    where,
    include: {
      stockItem: { select: { id: true, name: true, unit: true, category: true, supplierName: true } },
      batch: { select: { id: true, batchNumber: true, expiryDate: true, unitCost: true } },
      createdBy: { select: { id: true, name: true } },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 200,
  });

  return rows.map((r) => ({
    id: r.id,
    createdAt: r.createdAt,
    quantity: Number(r.quantity),
    balanceAfter: Number(r.balanceAfter),
    unitCost: Number(r.batch?.unitCost || 0),
    lineTotal: Number((Number(r.quantity) * Number(r.batch?.unitCost || 0)).toFixed(2)),
    note: r.note,
    stockItem: r.stockItem,
    batch: r.batch,
    createdBy: r.createdBy,
  }));
}

