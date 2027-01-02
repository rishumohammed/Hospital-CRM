import { FastifyPluginAsync } from 'fastify';
import {
  Permissions,
  createTherapySessionSchema,
  updateTherapySessionStatusSchema,
  recordTherapyPaymentSchema,
  upsertTherapyCatalogSchema,
  upsertTreatmentPackageSchema,
} from '@hospital-crm/shared';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import {
  listTherapySessions,
  createTherapySession,
  updateTherapySessionStatus,
  recordTherapyPaymentOrInvoice,
  listTherapyCatalog,
  createTherapyCatalogItem,
  updateTherapyCatalogItem,
  listTreatmentPackages,
  createTreatmentPackage,
  updateTreatmentPackage,
  deleteTreatmentPackage,
  getDailyTimetable,
} from './therapy.service';

export const therapyRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    // ==================== DAILY TIMETABLE ====================

    authGroup.get(
      '/therapy/timetable',
      { preHandler: [requirePermission([Permissions.THERAPY_VIEW, Permissions.PHYSIO_VIEW, Permissions.SCHEDULE_VIEW])] },
      async (req, reply) => {
        const query = req.query as {
          date?: string;
          branchId?: string;
          category?: 'therapy' | 'physiotherapy';
          therapistId?: string;
        };
        const result = await getDailyTimetable(
          {
            date: query.date,
            branchId: query.branchId ? Number(query.branchId) : undefined,
            category: query.category === 'physiotherapy' || query.category === 'therapy' ? query.category : undefined,
            therapistId: query.therapistId ? Number(query.therapistId) : undefined,
          },
          req.user
        );
        return reply.send(result);
      }
    );

    // ==================== THERAPY SESSIONS ====================

    authGroup.get(
      '/therapy/sessions',
      { preHandler: [requirePermission([Permissions.THERAPY_VIEW, Permissions.PHYSIO_VIEW])] },
      async (req, reply) => {
        const query = req.query as Record<string, string>;
        const result = await listTherapySessions(
          {
            date: query.date,
            executionStatus: query.executionStatus,
            paymentStatus: query.paymentStatus,
            therapyId: query.therapyId ? Number(query.therapyId) : undefined,
            therapistId: query.therapistId ? Number(query.therapistId) : undefined,
            branchId: query.branchId ? Number(query.branchId) : undefined,
            category: query.category === 'physiotherapy' ? 'physiotherapy' : query.category === 'therapy' ? 'therapy' : undefined,
            search: query.search,
          },
          req.user
        );
        return reply.send(result);
      }
    );

    authGroup.post(
      '/therapy/sessions',
      { preHandler: [requirePermission([Permissions.THERAPY_MANAGE, Permissions.PHYSIO_MANAGE])] },
      async (req, reply) => {
        const parsed = createTherapySessionSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid therapy session payload',
            },
          });
        }
        const session = await createTherapySession(parsed.data, req.user!);
        return reply.status(201).send(session);
      }
    );

    authGroup.patch(
      '/therapy/sessions/:id/status',
      { preHandler: [requirePermission([Permissions.THERAPY_MANAGE, Permissions.PHYSIO_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const sessionId = parseInt(id, 10);
        if (isNaN(sessionId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid session ID' } });
        }
        const parsed = updateTherapySessionStatusSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid status update payload',
            },
          });
        }
        const updated = await updateTherapySessionStatus(sessionId, parsed.data);
        return reply.send(updated);
      }
    );

    authGroup.post(
      '/therapy/sessions/:id/payment',
      { preHandler: [requirePermission([Permissions.THERAPY_MANAGE, Permissions.PHYSIO_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const sessionId = parseInt(id, 10);
        if (isNaN(sessionId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid session ID' } });
        }
        const parsed = recordTherapyPaymentSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid payment payload',
            },
          });
        }
        const updated = await recordTherapyPaymentOrInvoice(sessionId, parsed.data, req.user!);
        return reply.send(updated);
      }
    );

    // ==================== THERAPY CATALOG (SETTINGS) ====================

    authGroup.get('/therapy/catalog', async (req, reply) => {
      const query = req.query as { includeInactive?: string; category?: 'therapy' | 'physiotherapy' };
      const category = query.category === 'physiotherapy' || query.category === 'therapy' ? query.category : undefined;
      const items = await listTherapyCatalog(query.includeInactive === 'true', category);
      return reply.send({ data: items });
    });

    authGroup.post(
      '/therapy/catalog',
      { preHandler: [requirePermission([Permissions.THERAPY_CATALOG_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const parsed = upsertTherapyCatalogSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid therapy catalog payload',
            },
          });
        }
        const created = await createTherapyCatalogItem(parsed.data);
        return reply.status(201).send(created);
      }
    );

    authGroup.patch(
      '/therapy/catalog/:id',
      { preHandler: [requirePermission([Permissions.THERAPY_CATALOG_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const therapyId = parseInt(id, 10);
        if (isNaN(therapyId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid therapy ID' } });
        }
        const parsed = upsertTherapyCatalogSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid therapy update payload',
            },
          });
        }
        const updated = await updateTherapyCatalogItem(therapyId, parsed.data);
        return reply.send(updated);
      }
    );

    // ==================== TREATMENT PACKAGES ====================

    authGroup.get('/treatment-packages', async (req, reply) => {
      const query = req.query as { includeInactive?: string };
      const packages = await listTreatmentPackages(query.includeInactive === 'true');
      return reply.send({ data: packages });
    });

    authGroup.post(
      '/treatment-packages',
      { preHandler: [requirePermission([Permissions.PACKAGE_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const parsed = upsertTreatmentPackageSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid treatment package payload',
            },
          });
        }
        const created = await createTreatmentPackage(parsed.data);
        return reply.status(201).send(created);
      }
    );

    authGroup.patch(
      '/treatment-packages/:id',
      { preHandler: [requirePermission([Permissions.PACKAGE_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const packageId = parseInt(id, 10);
        if (isNaN(packageId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid package ID' } });
        }
        const parsed = upsertTreatmentPackageSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid package update payload',
            },
          });
        }
        const updated = await updateTreatmentPackage(packageId, parsed.data);
        return reply.send(updated);
      }
    );

    authGroup.delete(
      '/treatment-packages/:id',
      { preHandler: [requirePermission([Permissions.PACKAGE_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const packageId = parseInt(id, 10);
        if (isNaN(packageId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid package ID' } });
        }
        const result = await deleteTreatmentPackage(packageId);
        return reply.send(result);
      }
    );
  });
};

