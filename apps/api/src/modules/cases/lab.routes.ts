import { FastifyPluginAsync } from 'fastify';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import { Permissions } from '@hospital-crm/shared';
import { z } from 'zod';
import { prisma } from '../../database/client';
import {
  listCaseLabs,
  listHospitalLabs,
  orderLabInvestigation,
  orderCombinedLabInvestigation,
  createWalkInLabCase,
  updateLabInvestigation,
  deleteLabInvestigation,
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

const createHospitalLabSchema = z
  .object({
    caseId: z.number().int().positive().optional(),
    walkInPatient: z
      .object({
        name: z.string().trim().min(1, 'Patient name is required').max(100),
        mobile: z.string().trim().min(6, 'Mobile number is required').max(20),
        branchId: z.coerce.number().int().positive().optional(),
      })
      .optional(),
    tests: z.array(orderLabSchema).min(1).optional(),
    // Single-test fallback fields for backward compatibility
    testName: z.string().min(2).optional(),
    category: z.enum(['blood_test', 'scan', 'x_ray', 'urine', 'other']).optional(),
    billingAmount: z.number().nonnegative().optional(),
    sacCode: z.string().max(20).optional(),
    gstRate: z.number().nonnegative().max(100).optional(),
    taxInclusive: z.boolean().optional(),
    provider: z.enum(['in_house', 'referral_partner']).optional(),
    clinicalNotes: z.string().optional(),
    paymentStatus: z.enum(['pending', 'paid']).optional(),
    paymentMethod: z.enum(['cash', 'upi', 'card']).optional(),
  })
  .refine((val) => Boolean(val.caseId || val.walkInPatient), {
    message: 'Either caseId or walkInPatient is required',
  })
  .refine((val) => Boolean((val.tests && val.tests.length > 0) || val.testName), {
    message: 'At least one test is required',
  });

const updateLabSchema = z.object({
  testName: z.string().min(2).optional(),
  category: z.enum(['blood_test', 'scan', 'x_ray', 'urine', 'other']).optional(),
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

        const { caseId, walkInPatient, tests, ...singleOrderData } = parseResult.data;
        const resolvedCaseId = caseId || (await createWalkInLabCase(walkInPatient!, req.user!));

        if (tests && tests.length > 0) {
          const lab = await orderCombinedLabInvestigation(
            resolvedCaseId,
            tests,
            req.user!,
            req.ip,
            req.headers['user-agent']
          );
          return reply.status(201).send(lab);
        }

        const lab = await orderLabInvestigation(
          resolvedCaseId,
          singleOrderData as z.infer<typeof orderLabSchema>,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.status(201).send(lab);
      }
    );

    // Get a single lab investigation by ID
    authGroup.get(
      '/labs/:id',
      { preHandler: [requirePermission([Permissions.LAB_VIEW, Permissions.CASE_VIEW], 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const labId = parseInt(id, 10);
        if (isNaN(labId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Lab ID must be an integer' },
          });
        }
        const lab = await prisma.labInvestigation.findUnique({
          where: { id: labId },
          include: {
            case: {
              select: {
                id: true,
                stage: true,
                branch: {
                  select: {
                    id: true,
                    name: true,
                    code: true,
                    legalName: true,
                    address: true,
                    gstin: true,
                    state: true,
                    stateCode: true,
                  },
                },
                patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
              },
            },
            orderedBy: { select: { id: true, name: true } },
            invoices: { select: { id: true, invoiceNumber: true, status: true }, take: 1, orderBy: { id: 'desc' } },
            _count: { select: { materialsUsed: true } },
          },
        });
        if (!lab) {
          return reply.status(404).send({
            error: { code: 'NOT_FOUND', message: 'Lab investigation not found' },
          });
        }
        return reply.send(lab);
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
            branch: {
              select: {
                id: true,
                name: true,
                code: true,
                legalName: true,
                address: true,
                gstin: true,
                state: true,
                stateCode: true,
              },
            },
            department: { select: { id: true, labelEn: true } },
            treatingDoctor: { select: { id: true, name: true } },
          },
        });
        return reply.send({ labs, caseInfo });
      }
    );

    // Order a lab investigation (single or batch) for a specific case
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

        const batchOrSingleSchema = z
          .object({
            tests: z.array(orderLabSchema).min(1).optional(),
            testName: z.string().min(2).optional(),
            category: z.enum(['blood_test', 'scan', 'x_ray', 'urine', 'other']).optional(),
            billingAmount: z.number().nonnegative().optional(),
            sacCode: z.string().max(20).optional(),
            gstRate: z.number().nonnegative().max(100).optional(),
            taxInclusive: z.boolean().optional(),
            provider: z.enum(['in_house', 'referral_partner']).optional(),
            clinicalNotes: z.string().optional(),
            paymentStatus: z.enum(['pending', 'paid']).optional(),
            paymentMethod: z.enum(['cash', 'upi', 'card']).optional(),
          })
          .refine((val) => Boolean((val.tests && val.tests.length > 0) || val.testName), {
            message: 'At least one test is required',
          });

        const parseResult = batchOrSingleSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid lab order payload',
              details: parseResult.error.format(),
            },
          });
        }

        const { tests, ...singleData } = parseResult.data;
        if (tests && tests.length > 0) {
          const lab = await orderCombinedLabInvestigation(
            caseId,
            tests,
            req.user!,
            req.ip,
            req.headers['user-agent']
          );
          return reply.status(201).send(lab);
        }

        const lab = await orderLabInvestigation(
          caseId,
          singleData as z.infer<typeof orderLabSchema>,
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

    // Delete lab investigation
    authGroup.delete(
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

        const result = await deleteLabInvestigation(
          labId,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // ==================== LAB TESTS CATALOG (SETTINGS) ====================

    const upsertLabTestSchema = z.object({
      name: z.string().trim().min(2, 'Test name is required').max(150),
      category: z.enum(['blood_test', 'scan', 'x_ray', 'urine', 'other']).optional().default('blood_test'),
      unit: z.string().trim().max(50).optional().nullable(),
      referenceRange: z.string().trim().max(150).optional().nullable(),
      parentId: z.coerce.number().int().positive().optional().nullable(),
      parentIds: z.array(z.coerce.number().int().positive()).optional(),
      childIds: z.array(z.coerce.number().int().positive()).optional(),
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
      panelParents: {
        include: {
          parent: { select: { id: true, name: true } },
        },
      },
      panelChildren: {
        orderBy: [{ sortOrder: 'asc' as const }, { id: 'asc' as const }],
        include: {
          child: {
            select: { id: true, name: true, unit: true, referenceRange: true, price: true, sortOrder: true, isActive: true },
          },
        },
      },
    };

    function formatLabTestCatalogItem(t: any) {
      const parentMap = new Map<number, { id: number; name: string }>();
      for (const pp of t.panelParents || []) {
        if (pp.parent) parentMap.set(pp.parent.id, { id: pp.parent.id, name: pp.parent.name });
      }
      if (t.parent && !parentMap.has(t.parent.id)) {
        parentMap.set(t.parent.id, { id: t.parent.id, name: t.parent.name });
      }
      const parents = Array.from(parentMap.values());

      const childMap = new Map<number, any>();
      for (const pc of t.panelChildren || []) {
        if (pc.child && pc.child.isActive !== false) {
          childMap.set(pc.child.id, {
            id: pc.child.id,
            name: pc.child.name,
            unit: pc.child.unit,
            referenceRange: pc.child.referenceRange,
            price: pc.child.price,
            sortOrder: pc.sortOrder ?? pc.child.sortOrder ?? 0,
          });
        }
      }
      for (const st of t.subTests || []) {
        if (!childMap.has(st.id)) {
          childMap.set(st.id, st);
        }
      }
      const subTests = Array.from(childMap.values()).sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id
      );

      const { panelParents: _pp, panelChildren: _pc, ...rest } = t;
      return {
        ...rest,
        parent: parents[0] || null,
        parents,
        parentIds: parents.map((p) => p.id),
        subTests,
      };
    }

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
      return reply.send({ data: tests.map(formatLabTestCatalogItem) });
    });

    authGroup.post(
      '/lab-tests',
      { preHandler: [requirePermission([Permissions.LAB_CATALOG_MANAGE, Permissions.SETTINGS_MANAGE])] },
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
        const { parentIds, childIds, ...data } = parsed.data;
        const effectiveParentIds =
          parentIds !== undefined
            ? Array.from(new Set(parentIds))
            : data.parentId
              ? [data.parentId]
              : [];
        data.parentId = effectiveParentIds[0] ?? null;

        const created = await prisma.$transaction(async (tx) => {
          const item = await tx.labTest.create({ data });
          if (effectiveParentIds.length > 0) {
            await tx.labTestPanelItem.createMany({
              data: effectiveParentIds.map((pid) => ({
                parentId: pid,
                childId: item.id,
                sortOrder: item.sortOrder,
              })),
              skipDuplicates: true,
            });
          }
          if (childIds && childIds.length > 0) {
            const uniqueChildIds = Array.from(new Set(childIds)).filter((cid) => cid !== item.id);
            if (uniqueChildIds.length > 0) {
              await tx.labTestPanelItem.createMany({
                data: uniqueChildIds.map((cid, idx) => ({
                  parentId: item.id,
                  childId: cid,
                  sortOrder: idx,
                })),
                skipDuplicates: true,
              });
            }
          }
          return tx.labTest.findUniqueOrThrow({
            where: { id: item.id },
            include: labTestInclude,
          });
        });
        return reply.status(201).send(formatLabTestCatalogItem(created));
      }
    );

    authGroup.patch(
      '/lab-tests/:id',
      { preHandler: [requirePermission([Permissions.LAB_CATALOG_MANAGE, Permissions.SETTINGS_MANAGE])] },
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
        const { parentIds, childIds, ...data } = parsed.data;
        if (
          (data.parentId && data.parentId === testId) ||
          (parentIds && parentIds.includes(testId)) ||
          (childIds && childIds.includes(testId))
        ) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'A lab test cannot be its own parent or child.' },
          });
        }

        const updated = await prisma.$transaction(async (tx) => {
          if (parentIds !== undefined || data.parentId !== undefined) {
            const nextParentIds =
              parentIds !== undefined
                ? Array.from(new Set(parentIds))
                : data.parentId
                  ? [data.parentId]
                  : [];
            data.parentId = nextParentIds[0] ?? null;
            await tx.labTestPanelItem.deleteMany({ where: { childId: testId } });
            if (nextParentIds.length > 0) {
              await tx.labTestPanelItem.createMany({
                data: nextParentIds.map((pid) => ({
                  parentId: pid,
                  childId: testId,
                  sortOrder: data.sortOrder ?? 0,
                })),
                skipDuplicates: true,
              });
            }
          }

          if (childIds !== undefined) {
            const nextChildIds = Array.from(new Set(childIds)).filter((cid) => cid !== testId);
            await tx.labTestPanelItem.deleteMany({ where: { parentId: testId } });
            if (nextChildIds.length > 0) {
              await tx.labTestPanelItem.createMany({
                data: nextChildIds.map((cid, idx) => ({
                  parentId: testId,
                  childId: cid,
                  sortOrder: idx,
                })),
                skipDuplicates: true,
              });
            }
            await tx.labTest.updateMany({
              where: {
                parentId: testId,
                ...(nextChildIds.length > 0 ? { id: { notIn: nextChildIds } } : {}),
              },
              data: { parentId: null },
            });
          }

          return tx.labTest.update({
            where: { id: testId },
            data,
            include: labTestInclude,
          });
        });
        return reply.send(formatLabTestCatalogItem(updated));
      }
    );

    authGroup.delete(
      '/lab-tests/:id',
      { preHandler: [requirePermission([Permissions.LAB_CATALOG_MANAGE, Permissions.SETTINGS_MANAGE])] },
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


