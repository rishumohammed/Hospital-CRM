import { prisma } from '../../database/client';
import { UserContext } from '../rbac/scope';
import { recordAuditLog } from '../audit/audit.service';

export interface SupplierInput {
  name: string;
  supplierType?: 'pharmacy' | 'lab' | 'both';
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  gstin?: string | null;
  address?: string | null;
  notes?: string | null;
  active?: boolean;
}

export async function listSuppliers(params: { search?: string; includeArchived?: boolean; type?: string } = {}) {
  const where: any = {};
  if (!params.includeArchived) {
    where.archivedAt = null;
  }
  if (params.type === 'pharmacy') {
    where.supplierType = { in: ['pharmacy', 'both'] };
  } else if (params.type === 'lab') {
    where.supplierType = { in: ['lab', 'both'] };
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

  return prisma.supplier.findMany({
    where,
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: {
          batches: { where: { archivedAt: null } },
          purchases: { where: { archivedAt: null } },
        },
      },
    },
  });
}

export async function getSupplierById(id: number) {
  const supplier = await prisma.supplier.findFirst({
    where: { id, archivedAt: null },
    include: {
      _count: {
        select: {
          batches: { where: { archivedAt: null } },
          purchases: { where: { archivedAt: null } },
        },
      },
    },
  });
  if (!supplier) {
    throw { statusCode: 404, code: 'NOT_FOUND', message: 'Supplier not found' };
  }
  return supplier;
}

export async function createSupplier(input: SupplierInput, user: UserContext) {
  const name = (input.name || '').trim();
  if (!name) {
    throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Supplier name is required' };
  }

  const existing = await prisma.supplier.findFirst({
    where: { name },
  });
  if (existing && !existing.archivedAt) {
    throw { statusCode: 409, code: 'DUPLICATE_SUPPLIER', message: `Supplier "${name}" already exists` };
  }

  const supplierType =
    input.supplierType && ['pharmacy', 'lab', 'both'].includes(input.supplierType)
      ? input.supplierType
      : 'pharmacy';

  const supplier = existing
    ? await prisma.supplier.update({
        where: { id: existing.id },
        data: {
          name,
          supplierType,
          contactPerson: input.contactPerson?.trim() || null,
          phone: input.phone?.trim() || null,
          email: input.email?.trim() || null,
          gstin: input.gstin?.trim().toUpperCase() || null,
          address: input.address?.trim() || null,
          notes: input.notes?.trim() || null,
          active: input.active ?? true,
          archivedAt: null,
        },
      })
    : await prisma.supplier.create({
        data: {
          name,
          supplierType,
          contactPerson: input.contactPerson?.trim() || null,
          phone: input.phone?.trim() || null,
          email: input.email?.trim() || null,
          gstin: input.gstin?.trim().toUpperCase() || null,
          address: input.address?.trim() || null,
          notes: input.notes?.trim() || null,
          active: input.active ?? true,
        },
      });

  await recordAuditLog({
    userId: user.id,
    action: 'SUPPLIER_CREATE',
    entity: 'supplier',
    entityId: supplier.id,
    after: { name: supplier.name, phone: supplier.phone, gstin: supplier.gstin },
  });

  return supplier;
}

export async function updateSupplier(id: number, input: Partial<SupplierInput>, user: UserContext) {
  const existing = await prisma.supplier.findFirst({ where: { id, archivedAt: null } });
  if (!existing) {
    throw { statusCode: 404, code: 'NOT_FOUND', message: 'Supplier not found' };
  }

  const nextName = input.name !== undefined ? input.name.trim() : existing.name;
  if (!nextName) {
    throw { statusCode: 400, code: 'VALIDATION_ERROR', message: 'Supplier name cannot be empty' };
  }

  if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
    const dup = await prisma.supplier.findFirst({
      where: { name: nextName, id: { not: id } },
    });
    if (dup) {
      throw { statusCode: 409, code: 'DUPLICATE_SUPPLIER', message: `Supplier "${nextName}" already exists` };
    }
  }

  const nextType =
    input.supplierType && ['pharmacy', 'lab', 'both'].includes(input.supplierType)
      ? input.supplierType
      : existing.supplierType;

  const updated = await prisma.supplier.update({
    where: { id },
    data: {
      name: nextName,
      supplierType: nextType,
      contactPerson: input.contactPerson !== undefined ? input.contactPerson?.trim() || null : existing.contactPerson,
      phone: input.phone !== undefined ? input.phone?.trim() || null : existing.phone,
      email: input.email !== undefined ? input.email?.trim() || null : existing.email,
      gstin: input.gstin !== undefined ? input.gstin?.trim().toUpperCase() || null : existing.gstin,
      address: input.address !== undefined ? input.address?.trim() || null : existing.address,
      notes: input.notes !== undefined ? input.notes?.trim() || null : existing.notes,
      active: input.active !== undefined ? input.active : existing.active,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'SUPPLIER_UPDATE',
    entity: 'supplier',
    entityId: id,
    before: { name: existing.name, phone: existing.phone, gstin: existing.gstin },
    after: { name: updated.name, phone: updated.phone, gstin: updated.gstin },
  });

  return updated;
}

export async function archiveSupplier(id: number, user: UserContext) {
  const existing = await prisma.supplier.findFirst({ where: { id, archivedAt: null } });
  if (!existing) {
    throw { statusCode: 404, code: 'NOT_FOUND', message: 'Supplier not found' };
  }

  const archived = await prisma.supplier.update({
    where: { id },
    data: { archivedAt: new Date(), active: false },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'SUPPLIER_ARCHIVE',
    entity: 'supplier',
    entityId: id,
    after: { archivedAt: archived.archivedAt },
  });

  return archived;
}

