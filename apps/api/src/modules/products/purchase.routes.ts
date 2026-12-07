import { FastifyPluginAsync } from 'fastify';
import { Permissions } from '@hospital-crm/shared';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import {
  listPurchases,
  getPurchaseById,
  createPurchase,
  recordPurchasePayment,
} from './purchase.service';

export const purchaseRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    authGroup.get(
      '/purchases',
      { preHandler: [requirePermission([Permissions.PURCHASE_VIEW, Permissions.PURCHASE_CREATE, Permissions.PURCHASE_MANAGE], 'product')] },
      async (req, reply) => {
        const query = req.query as {
          supplierId?: string;
          paymentStatus?: string;
          search?: string;
          startDate?: string;
          endDate?: string;
        };
        const result = await listPurchases({
          supplierId: query.supplierId ? parseInt(query.supplierId, 10) : undefined,
          paymentStatus: query.paymentStatus,
          search: query.search,
          startDate: query.startDate,
          endDate: query.endDate,
        });
        return reply.send(result);
      }
    );

    authGroup.get(
      '/purchases/:id',
      { preHandler: [requirePermission([Permissions.PURCHASE_VIEW, Permissions.PURCHASE_CREATE, Permissions.PURCHASE_MANAGE], 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const purchase = await getPurchaseById(parseInt(id, 10));
        return reply.send(purchase);
      }
    );

    authGroup.post(
      '/purchases',
      { preHandler: [requirePermission([Permissions.PURCHASE_CREATE, Permissions.PURCHASE_MANAGE], 'product')] },
      async (req, reply) => {
        const purchase = await createPurchase(req.body as any, req.user!);
        return reply.status(201).send(purchase);
      }
    );

    authGroup.patch(
      '/purchases/:id/payment',
      { preHandler: [requirePermission([Permissions.PURCHASE_MANAGE], 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const purchase = await recordPurchasePayment(parseInt(id, 10), req.body as any, req.user!);
        return reply.send(purchase);
      }
    );
  });
};

