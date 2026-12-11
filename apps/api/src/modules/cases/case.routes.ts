import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  caseFilterSchema,
  updateCaseSchema,
  consultationOutcomeSchema,
  advanceCaseStageSchema,
  treatmentCompletedSchema,
  closeCaseSchema,
  recordDiagnosisSchema,
  recordVitalSchema,
  Permissions,
} from '@hospital-crm/shared';
import {
  listCases,
  getCaseById,
  updateCase,
  recordConsultationOutcome,
  markConsultationMissed,
  referCaseToSpecialist,
  advanceCaseStage,
  markTreatmentCompleted,
  closeCase,
  getCaseHandovers,
  getCaseClinicalData,
  recordCaseDiagnosis,
  recordCaseVital,
  getCaseDischargeSummary,
} from './case.service';
import {
  dispenseCasePrescription,
  getCasePrescriptions,
} from './case-pharmacy.service';
import { authenticate, requirePermission } from '../auth/auth.middleware';

export const caseRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  // All case routes require authentication
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    // 1. List Cases
    authGroup.get(
      '/cases',
      { preHandler: [requirePermission([Permissions.CASE_VIEW, Permissions.OPD_VIEW], 'case')] },
      async (req, reply) => {
        const parseResult = caseFilterSchema.safeParse(req.query);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid case filter query',
              details: parseResult.error.format(),
            },
          });
        }

        const result = await listCases(parseResult.data, req.user!);
        return reply.send(result);
      }
    );

    // 2. Get Case By ID
    authGroup.get(
      '/cases/:id',
      { preHandler: [requirePermission([Permissions.CASE_VIEW, Permissions.OPD_VIEW], 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const patientCase = await getCaseById(
          caseId,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(patientCase);
      }
    );

    // 3. Update Case
    authGroup.patch(
      '/cases/:id',
      { preHandler: [requirePermission(Permissions.CASE_EDIT, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const parseResult = updateCaseSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid update payload',
              details: parseResult.error.format(),
            },
          });
        }

        const updated = await updateCase(
          caseId,
          parseResult.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(updated);
      }
    );

    // 4. Record Consultation Outcome
    authGroup.post(
      '/cases/:id/consultation-outcome',
      { preHandler: [requirePermission(Permissions.CASE_EDIT, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const parseResult = consultationOutcomeSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid consultation outcome payload',
              details: parseResult.error.format(),
            },
          });
        }

        const result = await recordConsultationOutcome(
          caseId,
          parseResult.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // 4c. Refer Case from Normal / Duty Doctor to Specialist Doctor
    authGroup.post(
      '/cases/:id/refer-specialist',
      { preHandler: [requirePermission(Permissions.CASE_EDIT, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const bodySchema = z.object({
          specialistDoctorId: z.number().int().positive(),
          diagnosis: z.string().optional().nullable(),
          notes: z.string().optional().nullable(),
        });
        const parseResult = bodySchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'specialistDoctorId is required',
              details: parseResult.error.format(),
            },
          });
        }

        const result = await referCaseToSpecialist(
          caseId,
          parseResult.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // 4b. Mark Consultation Missed & Move to Follow-up
    authGroup.post(
      '/cases/:id/consultation-missed',
      { preHandler: [requirePermission(Permissions.CASE_EDIT, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const bodySchema = z.object({
          reason: z.string().max(500).optional(),
          followUpAt: z.string().optional(),
        });
        const parsed = bodySchema.safeParse(req.body ?? {});
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', details: parsed.error.format() },
          });
        }

        const result = await markConsultationMissed(
          caseId,
          req.user!,
          parsed.data,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // 5. Advance Case Stage
    authGroup.post(
      '/cases/:id/advance-stage',
      { preHandler: [requirePermission(Permissions.CASE_EDIT, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const parseResult = advanceCaseStageSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid advance stage payload',
              details: parseResult.error.format(),
            },
          });
        }

        const result = await advanceCaseStage(
          caseId,
          parseResult.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // 6. Mark Treatment Completed
    authGroup.post(
      '/cases/:id/treatment-completed',
      { preHandler: [requirePermission(Permissions.CASE_EDIT, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const parseResult = treatmentCompletedSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid treatment completed payload',
              details: parseResult.error.format(),
            },
          });
        }

        const result = await markTreatmentCompleted(
          req.user!,
          caseId,
          parseResult.data,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // 7. Close Case with Closure Code
    authGroup.post(
      '/cases/:id/close',
      { preHandler: [requirePermission(Permissions.CASE_EDIT, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const parseResult = closeCaseSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid close case payload',
              details: parseResult.error.format(),
            },
          });
        }

        const result = await closeCase(
          req.user!,
          caseId,
          parseResult.data,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // 8. Get Case Handovers History
    authGroup.get(
      '/cases/:id/handovers',
      { preHandler: [requirePermission(Permissions.CASE_VIEW, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const handovers = await getCaseHandovers(caseId, req.user!);
        return reply.send({ handovers });
      }
    );

    // 9. Dispense Case Prescription to Pharmacy
    authGroup.post(
      '/cases/:id/prescriptions',
      { preHandler: [requirePermission(Permissions.CASE_EDIT, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const order = await dispenseCasePrescription(
          caseId,
          req.body as any,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.status(201).send(order);
      }
    );

    // 10. List Case Prescriptions / Orders
    authGroup.get(
      '/cases/:id/prescriptions',
      { preHandler: [requirePermission(Permissions.CASE_VIEW, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const orders = await getCasePrescriptions(caseId, req.user!);
        return reply.send({ orders });
      }
    );

    // 11. Get Clinical Data (Diagnosis & BP/Vitals history)
    authGroup.get(
      '/cases/:id/clinical',
      { preHandler: [requirePermission(Permissions.CASE_VIEW, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const data = await getCaseClinicalData(caseId, req.user!);
        return reply.send(data);
      }
    );

    // 12. Record / Update Case Diagnosis
    authGroup.post(
      '/cases/:id/diagnosis',
      { preHandler: [requirePermission(Permissions.CASE_EDIT, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const parseResult = recordDiagnosisSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid diagnosis payload',
              details: parseResult.error.format(),
            },
          });
        }

        const result = await recordCaseDiagnosis(
          caseId,
          parseResult.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.status(201).send(result);
      }
    );

    // 13. Record Blood Pressure (BP) / Vitals
    authGroup.post(
      '/cases/:id/vitals',
      { preHandler: [requirePermission(Permissions.CASE_VIEW, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const parseResult = recordVitalSchema.safeParse(req.body);
        if (!parseResult.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid vitals payload',
              details: parseResult.error.format(),
            },
          });
        }

        const vital = await recordCaseVital(
          caseId,
          parseResult.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.status(201).send({ vital });
      }
    );

    // 14. Get Inpatient Discharge Summary
    authGroup.get(
      '/cases/:id/discharge-summary',
      { preHandler: [requirePermission(Permissions.CASE_VIEW, 'case')] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const caseId = parseInt(id, 10);
        if (isNaN(caseId)) {
          return reply.status(400).send({
            error: { code: 'INVALID_ID', message: 'Case ID must be an integer' },
          });
        }

        const summary = await getCaseDischargeSummary(caseId, req.user!);
        return reply.send(summary);
      }
    );
  });
};
