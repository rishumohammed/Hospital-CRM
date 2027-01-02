import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { Permissions } from '@hospital-crm/shared';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import {
  listLabStock,
  createLabStockItem,
  updateLabStockItem,
  deleteLabStockItem,
  recordLabStockTransaction,
  getLabStockHistory,
  listLabInvestigationMaterials,
  recordLabInvestigationMaterials,
  removeLabInvestigationMaterial,
  recordLabPurchaseEntry,
  listLabPurchases,
} from './lab-stock.service';

const listQuerySchema = z.object({
  branchId: z.coerce.number().int().positive().optional(),
  category: z.string().optional(),
  search: z.string().optional(),
  lowStockOnly: z.enum(['true', 'false']).optional(),
  expiringSoon: z.enum(['true', 'false']).optional(),
  includeInactive: z.enum(['true', 'false']).optional(),
});

const createItemSchema = z.object({
  branchId: z.coerce.number().int().positive().optional(),
  name: z.string().trim().min(2, 'Item name is required').max(150),
  sku: z.string().trim().max(60).optional().nullable(),
  category: z.enum(['reagent', 'kit', 'tube', 'consumable', 'glassware', 'other']).optional().default('reagent'),
  unit: z.string().trim().min(1).max(30).optional().default('pcs'),
  minStockLevel: z.coerce.number().min(0).optional().default(0),
  reorderQty: z.coerce.number().min(0).optional().default(0),
  unitCost: z.coerce.number().min(0).optional().default(0),
  supplierName: z.string().trim().max(150).optional().nullable(),
  storageLocation: z.string().trim().max(100).optional().nullable(),
  openingQty: z.coerce.number().min(0).optional().default(0),
  batchNumber: z.string().trim().max(80).optional().nullable(),
  expiryDate: z.string().optional().nullable(),
});

const updateItemSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  sku: z.string().trim().max(60).optional().nullable(),
  category: z.enum(['reagent', 'kit', 'tube', 'consumable', 'glassware', 'other']).optional(),
  unit: z.string().trim().min(1).max(30).optional(),
  minStockLevel: z.coerce.number().min(0).optional(),
  reorderQty: z.coerce.number().min(0).optional(),
  unitCost: z.coerce.number().min(0).optional(),
  supplierName: z.string().trim().max(150).optional().nullable(),
  storageLocation: z.string().trim().max(100).optional().nullable(),
  isActive: z.boolean().optional(),
});

const transactionSchema = z.object({
  type: z.enum(['stock_in', 'consume', 'wastage', 'expired', 'adjust']),
  quantity: z.coerce.number().refine((v) => v !== 0, 'Quantity cannot be zero'),
  batchId: z.coerce.number().int().positive().optional().nullable(),
  batchNumber: z.string().trim().max(80).optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  unitCost: z.coerce.number().min(0).optional(),
  note: z.string().trim().max(500).optional().nullable(),
});

const recordMaterialsSchema = z.object({
  items: z
    .array(
      z.object({
        stockItemId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().positive('Quantity must be greater than zero'),
        note: z.string().trim().max(300).optional().nullable(),
      })
    )
    .min(1, 'Select at least one material item'),
});

const purchaseEntrySchema = z.object({
  supplierName: z.string().trim().max(150).optional().nullable(),
  invoiceNumber: z.string().trim().max(80).optional().nullable(),
  purchaseDate: z.string().optional().nullable(),
  note: z.string().trim().max(300).optional().nullable(),
  items: z
    .array(
      z.object({
        stockItemId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().positive('Quantity must be greater than zero'),
        batchNumber: z.string().trim().max(80).optional().nullable(),
        expiryDate: z.string().optional().nullable(),
        unitCost: z.coerce.number().min(0).optional(),
      })
    )
    .min(1, 'Add at least one item to purchase entry'),
});

export const labStockRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    authGroup.get(
      '/lab-stock',
      {
        preHandler: [
          requirePermission(
            [
              Permissions.LAB_STOCK_VIEW,
              Permissions.LAB_STOCK_MANAGE,
              Permissions.LAB_VIEW,
              Permissions.CASE_VIEW,
              Permissions.LAB_PURCHASE_VIEW,
              Permissions.LAB_PURCHASE_CREATE,
              Permissions.LAB_PURCHASE_MANAGE,
            ],
            'case'
          ),
        ],
      },
      async (req, reply) => {
        const parsed = listQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid query parameters' },
          });
        }
        const q = parsed.data;
        const res = await listLabStock(
          {
            branchId: q.branchId,
            category: q.category,
            search: q.search,
            lowStockOnly: q.lowStockOnly === 'true',
            expiringSoon: q.expiringSoon === 'true',
            includeInactive: q.includeInactive === 'true',
          },
          req.user!
        );
        return reply.send(res);
      }
    );

    authGroup.get(
      '/lab-stock/purchases',
      {
        preHandler: [
          requirePermission(
            [
              Permissions.LAB_PURCHASE_VIEW,
              Permissions.LAB_PURCHASE_CREATE,
              Permissions.LAB_PURCHASE_MANAGE,
              Permissions.LAB_STOCK_VIEW,
              Permissions.LAB_STOCK_MANAGE,
              Permissions.LAB_VIEW,
              Permissions.LAB_STOCK_MANAGE,
              Permissions.LAB_MANAGE,
              Permissions.CASE_VIEW,
            ],
            'case'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as { search?: string; startDate?: string; endDate?: string; branchId?: string };
        const rows = await listLabPurchases(
          {
            search: query.search,
            startDate: query.startDate,
            endDate: query.endDate,
            branchId: query.branchId ? parseInt(query.branchId, 10) : undefined,
          },
          req.user!
        );
        return reply.send(rows);
      }
    );

    authGroup.post(
      '/lab-stock/purchases',
      {
        preHandler: [
          requirePermission(
            [Permissions.LAB_STOCK_MANAGE, Permissions.LAB_MANAGE, Permissions.CASE_EDIT, Permissions.LAB_PURCHASE_CREATE, Permissions.LAB_PURCHASE_MANAGE],
            'case'
          ),
        ],
      },
      async (req, reply) => {
        const parsed = purchaseEntrySchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid purchase entry payload',
            },
          });
        }
        const res = await recordLabPurchaseEntry(parsed.data, req.user!);
        return reply.status(201).send(res);
      }
    );

    authGroup.post(
      '/lab-stock',
      { preHandler: [requirePermission([Permissions.LAB_MANAGE, Permissions.CASE_EDIT], 'case')] },
      async (req, reply) => {
        const parsed = createItemSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid lab stock payload',
            },
          });
        }
        const created = await createLabStockItem(parsed.data, req.user!);
        return reply.status(201).send(created);
      }
    );

    authGroup.patch(
      '/lab-stock/:id',
      { preHandler: [requirePermission([Permissions.LAB_MANAGE, Permissions.CASE_EDIT], 'case')] },
      async (req, reply) => {
        const id = Number((req.params as { id: string }).id);
        if (!Number.isInteger(id) || id <= 0) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid stock item ID' } });
        }
        const parsed = updateItemSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid lab stock update payload',
            },
          });
        }
        const updated = await updateLabStockItem(id, parsed.data, req.user!);
        return reply.send(updated);
      }
    );

    authGroup.delete(
      '/lab-stock/:id',
      { preHandler: [requirePermission([Permissions.LAB_MANAGE, Permissions.CASE_EDIT], 'case')] },
      async (req, reply) => {
        const id = Number((req.params as { id: string }).id);
        if (!Number.isInteger(id) || id <= 0) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid stock item ID' } });
        }
        const res = await deleteLabStockItem(id, req.user!);
        return reply.send(res);
      }
    );

    authGroup.post(
      '/lab-stock/:id/transactions',
      { preHandler: [requirePermission([Permissions.LAB_MANAGE, Permissions.CASE_EDIT], 'case')] },
      async (req, reply) => {
        const id = Number((req.params as { id: string }).id);
        if (!Number.isInteger(id) || id <= 0) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid stock item ID' } });
        }
        const parsed = transactionSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid transaction payload',
            },
          });
        }
        const res = await recordLabStockTransaction(id, parsed.data, req.user!);
        return reply.status(201).send(res);
      }
    );

    authGroup.get(
      '/lab-stock/:id/transactions',
      { preHandler: [requirePermission([Permissions.LAB_VIEW, Permissions.CASE_VIEW], 'case')] },
      async (req, reply) => {
        const id = Number((req.params as { id: string }).id);
        if (!Number.isInteger(id) || id <= 0) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid stock item ID' } });
        }
        const res = await getLabStockHistory(id, req.user!);
        return reply.send(res);
      }
    );

    // Materials used against a LabInvestigation order
    authGroup.get(
      '/labs/:id/materials',
      { preHandler: [requirePermission([Permissions.LAB_VIEW, Permissions.CASE_VIEW], 'case')] },
      async (req, reply) => {
        const labId = Number((req.params as { id: string }).id);
        if (!Number.isInteger(labId) || labId <= 0) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid lab investigation ID' } });
        }
        const res = await listLabInvestigationMaterials(labId, req.user!);
        return reply.send(res);
      }
    );

    authGroup.post(
      '/labs/:id/materials',
      { preHandler: [requirePermission([Permissions.LAB_MANAGE, Permissions.CASE_EDIT], 'case')] },
      async (req, reply) => {
        const labId = Number((req.params as { id: string }).id);
        if (!Number.isInteger(labId) || labId <= 0) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid lab investigation ID' } });
        }
        const parsed = recordMaterialsSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid materials payload',
            },
          });
        }
        const res = await recordLabInvestigationMaterials(labId, parsed.data.items, req.user!);
        return reply.status(201).send(res);
      }
    );

    authGroup.delete(
      '/labs/:id/materials/:materialId',
      { preHandler: [requirePermission([Permissions.LAB_MANAGE, Permissions.CASE_EDIT], 'case')] },
      async (req, reply) => {
        const params = req.params as { id: string; materialId: string };
        const labId = Number(params.id);
        const materialId = Number(params.materialId);
        if (!Number.isInteger(labId) || labId <= 0 || !Number.isInteger(materialId) || materialId <= 0) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid ID' } });
        }
        const res = await removeLabInvestigationMaterial(labId, materialId, req.user!);
        return reply.send(res);
      }
    );
  });
};

