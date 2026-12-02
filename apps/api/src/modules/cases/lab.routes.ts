import { FastifyPluginAsync } from 'fastify';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import { Permissions } from '@hospital-crm/shared';
import { z } from 'zod';
import {
  listCaseLabs,
  listHospitalLabs,
  orderLabInvestigation,
  updateLabInvestigation,
} from './lab.service';

const listHospitalLabsQuerySchema = z.object({
  status: z.string().optional(),
  category: z.string().optional(),
  branchId: z.coerce.number().int().positive().optional(),
  paymentStatus: z.string().optional(),
  provider: z.string().optional(),
  search: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});

const orderLabSchema = z.object({
  testName: z.string().min(2),
  category: z.enum(['blood_test', 'scan', 'x_ray', 'urine', 'other']).optional(),
  billingAmount: z.number().nonnegative().optional(),
  sacCode: z.string().max(20).optional(),
  gstRate: z.number().nonnegative().max(100).optional(),
  taxInclusive: z.boolean().optional(),
  provider: z.enum(['in_house', 'referral_partner']).optional(),
  clinicalNotes: z.string().optional(),
  paymentStatus: z.enum(['pending', 'paid']).optional(),
  paymentMethod: z.enum(['cash', 'upi', 'card']).optional(),
});

const createHospitalLabSchema = orderLabSchema.extend({
  caseId: z.number().int().positive(),
});

const updateLabSchema = z.object({
  status: z.enum(['ordered', 'sample_collected', 'report_uploaded', 'reviewed']).optional(),
  reportUrl: z.string().optional().nullable(),
  reportFileName: z.string().optional().nullable(),
  billingAmount: z.number().nonnegative().optional(),
  sacCode: z.string().max(20).optional(),
  gstRate: z.number().nonnegative().max(100).optional(),
  taxInclusive: z.boolean().optional(),
  paymentStatus: z.enum(['pending', 'paid']).optional(),
  paymentMethod: z.enum(['cash', 'upi', 'card']).optional().nullable(),
  clinicalNotes: z.string().optional().nullable(),
  doctorReview: z.string().optional().nullable(),
});

export const labRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    // List all lab investigations hospital-wide with full filters
    authGroup.get(
      '/labs',
      { preHandler: [requirePermission([Permissions.CASE_VIEW, Permissions.LAB_VIEW], 'case')] },
      async (req, reply) => {
        const parseResult = listHospitalLabsQuerySchema.safeParse(req.query);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid query parameters',
              details: parseResult.error.format(),
            },
          });
        }
        const result = await listHospitalLabs(parseResult.data, req.user!);
        return reply.send(result);
      }
    );

    // Order investigation hospital-wide directly with caseId
    authGroup.post(
      '/labs',
      { preHandler: [requirePermission([Permissions.CASE_EDIT, Permissions.LAB_MANAGE], 'case')] },
      async (req, reply) => {
        const parseResult = createHospitalLabSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid lab order payload',
              details: parseResult.error.format(),
            },
          });
        }

        const { caseId, ...orderData } = parseResult.data;
        const lab = await orderLabInvestigation(
          caseId,
          orderData,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.status(201).send(lab);
      }
    );

    // List all lab investigations for a specific case
    authGroup.get(
      '/cases/:id/labs',
      { preHandler: [requirePermission([Permissions.CASE_VIEW, Permissions.LAB_VIEW], 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }
        const labs = await listCaseLabs(caseId, req.user!);
        return reply.send({ labs });
      }
    );

    // Order a lab investigation for a specific case
    authGroup.post(
      '/cases/:id/labs',
      { preHandler: [requirePermission([Permissions.CASE_EDIT, Permissions.LAB_MANAGE], 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const parseResult = orderLabSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid lab order payload',
              details: parseResult.error.format(),
            },
          });
        }

        const lab = await orderLabInvestigation(
          caseId,
          parseResult.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.status(201).send(lab);
      }
    );

    // Update lab investigation
    authGroup.patch(
      '/labs/:labId',
      { preHandler: [requirePermission([Permissions.CASE_EDIT, Permissions.LAB_MANAGE], 'case')] },
      async (req, reply) => {
        const { labId: labIdStr } = req.params as { labId: string };
        const labId = parseInt(labIdStr, 10);
        if (isNaN(labId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Lab ID must be an integer' },
          });
        }

        const parseResult = updateLabSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid lab update payload',
              details: parseResult.error.format(),
            },
          });
        }

        const updated = await updateLabInvestigation(
          labId,
          parseResult.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(updated);
      }
    );
  });
};


