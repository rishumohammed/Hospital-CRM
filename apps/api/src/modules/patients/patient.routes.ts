import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { listPatients, getPatientDossier, updatePatient } from './patient.service';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import { Permissions } from '@hospital-crm/shared';

export const patientRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    // 1. List Patients (Centralized Directory)
    authGroup.get(
      '/patients',
      { preHandler: [requirePermission([Permissions.PATIENT_VIEW, Permissions.CASE_VIEW, Permissions.VISIT_VIEW, Permissions.LEAD_VIEW], 'case')] },
      async (req, reply) => {
        const query = req.query as any;
        const result = await listPatients(
          {
            search: query.search,
            branchId: query.branchId ? Number(query.branchId) : undefined,
            careStatus: query.careStatus,
            page: query.page ? Number(query.page) : 1,
            pageSize: query.pageSize ? Number(query.pageSize) : 20,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 2. Get Comprehensive Lifetime Patient Dossier
    authGroup.get(
      '/patients/:id',
      { preHandler: [requirePermission([Permissions.PATIENT_VIEW, Permissions.CASE_VIEW, Permissions.VISIT_VIEW, Permissions.LEAD_VIEW], 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const patientId = parseInt(id, 10);
        if (isNaN(patientId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Patient ID must be an integer' },
          });
        }

        const dossier = await getPatientDossier(patientId, req.user!);
        return reply.send(dossier);
      }
    );

    // 3. Update Patient Details
    authGroup.patch(
      '/patients/:id',
      { preHandler: [requirePermission([Permissions.CASE_EDIT, Permissions.VISIT_MARK, Permissions.LEAD_EDIT], 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const patientId = parseInt(id, 10);
        if (isNaN(patientId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Patient ID must be an integer' },
          });
        }

        const bodySchema = z.object({
          name: z.string().min(1).max(100).optional(),
          mobile: z.string().min(6).max(20).optional(),
          dateOfBirth: z.string().nullable().optional(),
          language: z.string().max(10).optional(),
        });
        const parsed = bodySchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', details: parsed.error.format() },
          });
        }

        const updated = await updatePatient(
          patientId,
          parsed.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(updated);
      }
    );
  });
};

