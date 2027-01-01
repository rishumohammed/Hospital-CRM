import { FastifyPluginAsync } from 'fastify';
import { Permissions } from '@hospital-crm/shared';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import {
  listSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  archiveSupplier,
} from './supplier.service';

export const supplierRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    authGroup.get(
      '/suppliers',
      {
        preHandler: [
          requirePermission(
            [
              Permissions.SUPPLIER_VIEW,
              Permissions.SUPPLIER_MANAGE,
              Permissions.LAB_SUPPLIER_VIEW,
              Permissions.LAB_SUPPLIER_MANAGE,
              Permissions.LAB_VIEW,
              Permissions.LAB_MANAGE,
              Permissions.PRODUCT_VIEW,
            ],
            'product'
          ),
        ],
      },
      async (req, reply) => {
        const query = req.query as { search?: string; includeArchived?: string; type?: string };
        const suppliers = await listSuppliers({
          search: query.search,
          includeArchived: query.includeArchived === 'true',
          type: query.type,
        });
        return reply.send(suppliers);
      }
    );

    authGroup.get(
      '/suppliers/:id',
      {
        preHandler: [
          requirePermission(
            [
              Permissions.SUPPLIER_VIEW,
              Permissions.SUPPLIER_MANAGE,
              Permissions.LAB_SUPPLIER_VIEW,
              Permissions.LAB_SUPPLIER_MANAGE,
            ],
            'product'
          ),
        ],
      },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const supplier = await getSupplierById(parseInt(id, 10));
        return reply.send(supplier);
      }
    );

    authGroup.post(
      '/suppliers',
      { preHandler: [requirePermission([Permissions.SUPPLIER_MANAGE, Permissions.LAB_SUPPLIER_MANAGE], 'product')] },
      async (req, reply) => {
        const supplier = await createSupplier(req.body as any, req.user!);
        return reply.status(201).send(supplier);
      }
    );

    authGroup.patch(
      '/suppliers/:id',
      { preHandler: [requirePermission([Permissions.SUPPLIER_MANAGE, Permissions.LAB_SUPPLIER_MANAGE], 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const supplier = await updateSupplier(parseInt(id, 10), req.body as any, req.user!);
        return reply.send(supplier);
      }
    );

    authGroup.delete(
      '/suppliers/:id',
      { preHandler: [requirePermission([Permissions.SUPPLIER_MANAGE, Permissions.LAB_SUPPLIER_MANAGE], 'product')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const supplier = await archiveSupplier(parseInt(id, 10), req.user!);
        return reply.send(supplier);
      }
    );
  });
};

