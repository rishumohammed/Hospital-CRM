import { FastifyPluginAsync } from 'fastify';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import { Permissions } from '@hospital-crm/shared';
import { z } from 'zod';
import { prisma } from '../../database/client';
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
        const caseInfo = await prisma.case.findUnique({
          where: { id: caseId },
          select: {
            id: true,
            createdAt: true,
            stage: true,
            patient: {
              select: {
                id: true,
                name: true,
                patientCode: true,
                mobileNorm: true,
                dateOfBirth: true,
              },
            },
            lead: { select: { age: true } },
            branch: { select: { id: true, name: true, address: true } },
            department: { select: { id: true, labelEn: true } },
            treatingDoctor: { select: { id: true, name: true } },
          },
        });
        return reply.send({ labs, caseInfo });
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

    // ==================== LAB TESTS CATALOG (SETTINGS) ====================

    const upsertLabTestSchema = z.object({
      name: z.string().trim().min(2, 'Test name is required').max(150),
      category: z.enum(['blood_test', 'scan', 'x_ray', 'urine', 'other']).optional().default('blood_test'),
      unit: z.string().trim().max(50).optional().nullable(),
      referenceRange: z.string().trim().max(150).optional().nullable(),
      parentId: z.coerce.number().int().positive().optional().nullable(),
      sortOrder: z.coerce.number().int().min(0).optional().default(0),
      sacCode: z.string().trim().max(20).optional().default('999312'),
      gstRate: z.coerce.number().min(0).max(100).optional().default(0),
      price: z.coerce.number().min(0).optional().default(0),
      isActive: z.boolean().optional().default(true),
    });

    const labTestInclude = {
      parent: { select: { id: true, name: true } },
      subTests: {
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' as const }, { id: 'asc' as const }],
        select: { id: true, name: true, unit: true, referenceRange: true, price: true, sortOrder: true },
      },
    };

    authGroup.get('/lab-tests', async (req, reply) => {
      const query = req.query as { includeInactive?: string };
      let tests = await prisma.labTest.findMany({
        where: query.includeInactive === 'true' ? {} : { isActive: true },
        include: labTestInclude,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      });
      if (tests.length === 0) {
        const total = await prisma.labTest.count();
        if (total === 0) {
          await prisma.labTest.createMany({
            data: [
              { name: 'Complete Blood Count (CBC)', category: 'blood_test', price: 350 },
              { name: 'Liver Function Test (LFT)', category: 'blood_test', price: 650 },
              { name: 'Kidney Function Test (KFT)', category: 'blood_test', price: 650 },
              { name: 'HbA1c & Fasting Glucose', category: 'blood_test', price: 500 },
              { name: 'Lipid Profile', category: 'blood_test', price: 600 },
              { name: 'X-Ray Lumbar Spine AP/LAT', category: 'x_ray', price: 800 },
              { name: 'Ultrasound Whole Abdomen', category: 'scan', price: 1200 },
              { name: 'MRI Cervical Spine', category: 'scan', price: 4500 },
            ],
            skipDuplicates: true,
          });
          tests = await prisma.labTest.findMany({
            where: query.includeInactive === 'true' ? {} : { isActive: true },
            include: labTestInclude,
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          });
        }
      }
      return reply.send({ data: tests });
    });

    authGroup.post(
      '/lab-tests',
      { preHandler: [requirePermission(Permissions.SETTINGS_MANAGE)] },
      async (req, reply) => {
        const parsed = upsertLabTestSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid lab test payload',
            },
          });
        }
        const created = await prisma.labTest.create({
          data: parsed.data,
          include: labTestInclude,
        });
        return reply.status(201).send(created);
      }
    );

    authGroup.patch(
      '/lab-tests/:id',
      { preHandler: [requirePermission(Permissions.SETTINGS_MANAGE)] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const testId = parseInt(id, 10);
        if (isNaN(testId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid lab test ID' } });
        }
        const parsed = upsertLabTestSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid lab test update payload',
            },
          });
        }
        if (parsed.data.parentId && parsed.data.parentId === testId) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'A lab test cannot be its own parent.' },
          });
        }
        const updated = await prisma.labTest.update({
          where: { id: testId },
          data: parsed.data,
          include: labTestInclude,
        });
        return reply.send(updated);
      }
    );

    authGroup.delete(
      '/lab-tests/:id',
      { preHandler: [requirePermission(Permissions.SETTINGS_MANAGE)] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const testId = parseInt(id, 10);
        if (isNaN(testId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid lab test ID' } });
        }
        await prisma.labTest.delete({ where: { id: testId } });
        return reply.send({ success: true });
      }
    );
  });
};


