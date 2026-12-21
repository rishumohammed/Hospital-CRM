import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import { maskPhoneNumber, Permissions, CaseStages, LeadStatuses } from '@hospital-crm/shared';
import { recordAuditLog } from '../audit/audit.service';
import { notifyTelecallerCheckIn } from '../notifications/celebration.helper';

const appointmentStatusSchema = z.object({
  status: z.enum(['booked', 'visited', 'missed', 'cancelled']),
  startsAt: z.string().datetime().optional(),
});

const cancelAppointmentSchema = z.object({
  reason: z.string().max(500).optional(),
  followUpAt: z.string().optional(),
});

const walkInSchema = z.object({
  name: z.string().min(1).max(100),
  mobile: z.string().min(6).max(20),
  branchId: z.number().int().positive(),
  departmentId: z.number().int().positive(),
  treatingDoctorId: z.number().int().positive().optional().nullable(),
  language: z.string().max(10).optional().default('en'),
  concern: z.string().max(1000).optional().default(''),
});

function normalizeMobile(raw: string): string {
  const digits = raw.replace(/[^0-9+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.length === 10) return `+91${digits}`;
  return `+${digits}`;
}

function generatePatientCode(): string {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const timePart = Date.now().toString().slice(-5);
  const randPart = Math.floor(100 + Math.random() * 900);
  return `PAT-${yearMonth}-${timePart}${randPart}`;
}

export const receptionRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    // 1. Get Reception Queue (Today's / Selected Date Appointments + Bed Availability)
    authGroup.get(
      '/reception/queue',
      { preHandler: [requirePermission(Permissions.VISIT_VIEW)] },
      async (req, reply) => {
        const user = req.user!;
        const q = req.query as { date?: string; branchId?: string; search?: string; consultationMode?: string };

        const dateStr = q.date || new Date().toISOString().slice(0, 10);
        const start = new Date(`${dateStr}T00:00:00.000+05:30`);
        const end = new Date(`${dateStr}T23:59:59.999+05:30`);

        const where: any = {
          startsAt: { gte: start, lte: end },
          status: { not: 'cancelled' },
        };
        if (q.consultationMode === 'online' || q.consultationMode === 'in_person') {
          where.consultationMode = q.consultationMode;
        }

        const roleCode = String(user.roleCode || '').toLowerCase();
        if (!['owner', 'admin', 'super_admin'].includes(roleCode)) {
          if (user.branchIds && user.branchIds.length > 0) {
            where.branchId = { in: user.branchIds };
          }
        }
        if (q.branchId) {
          const bId = parseInt(q.branchId, 10);
          if (!isNaN(bId)) where.branchId = bId;
        }

        if (q.search && q.search.trim()) {
          const s = q.search.trim();
          where.OR = [
            { doctorName: { contains: s, mode: 'insensitive' } },
            { lead: { name: { contains: s, mode: 'insensitive' } } },
            { lead: { mobileNorm: { contains: s, mode: 'insensitive' } } },
            { case: { patient: { name: { contains: s, mode: 'insensitive' } } } },
            { case: { patient: { mobileNorm: { contains: s, mode: 'insensitive' } } } },
            { case: { patient: { patientCode: { contains: s, mode: 'insensitive' } } } },
          ];
        }

        const bedBranchFilter = where.branchId ? { branchId: where.branchId } : {};

        const [appointments, availableBedsCount, waitingConsultationCount] = await Promise.all([
          prisma.appointment.findMany({
            where,
            orderBy: { startsAt: 'asc' },
            include: {
              branch: { select: { id: true, name: true, code: true } },
              lead: {
                select: {
                  id: true,
                  name: true,
                  mobileNorm: true,
                  status: true,
                  concern: true,
                  department: { select: { id: true, labelEn: true } },
                },
              },
              case: {
                select: {
                  id: true,
                  stage: true,
                  careType: true,
                  patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
                  department: { select: { id: true, labelEn: true } },
                  treatingDoctor: { select: { id: true, name: true } },
                },
              },
            },
          }),
          prisma.bed.count({
            where: {
              active: true,
              status: 'available',
              room: { active: true, ...bedBranchFilter },
            },
          }),
          prisma.case.count({
            where: {
              archivedAt: null,
              stage: CaseStages.VISITED,
              ...(where.branchId ? { branchId: where.branchId } : {}),
            },
          }),
        ]);

        const maskedAppointments = appointments.map((a: any) => ({
          ...a,
          lead: a.lead
            ? {
                ...a.lead,
                mobileNorm: user.maskPhone ? maskPhoneNumber(a.lead.mobileNorm) : a.lead.mobileNorm,
              }
            : null,
          case: a.case
            ? {
                ...a.case,
                patient: a.case.patient
                  ? {
                      ...a.case.patient,
                      mobileNorm: user.maskPhone ? maskPhoneNumber(a.case.patient.mobileNorm) : a.case.patient.mobileNorm,
                    }
                  : null,
              }
            : null,
        }));

        return reply.send({
          appointments: maskedAppointments,
          stats: {
            totalAppointments: appointments.length,
            booked: appointments.filter((a: any) => a.status === 'booked').length,
            arrived: appointments.filter((a: any) => a.status === 'visited').length,
            online: appointments.filter((a: any) => a.consultationMode === 'online').length,
            missed: appointments.filter((a: any) => a.status === 'missed').length,
            waitingConsultation: waitingConsultationCount,
            availableBeds: availableBedsCount,
          },
        });
      }
    );

    // 2. Check-In an Appointment (Marks visited & creates Patient + Case in 'visited' stage if from Lead)
    authGroup.post(
      '/reception/appointments/:id/check-in',
      { preHandler: [requirePermission(Permissions.VISIT_MARK)] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid appointment ID' } });

        const appointment = await prisma.appointment.findUnique({
          where: { id },
          include: { lead: true, case: true },
        });
        if (!appointment) {
          return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Appointment not found' } });
        }

        const bodySchema = z.object({
          treatingDoctorId: z.number().int().positive().optional().nullable(),
        });
        const parsedBody = bodySchema.safeParse(req.body ?? {});
        const requestedDoctorId = parsedBody.success ? parsedBody.data.treatingDoctorId : undefined;

        const now = new Date();
        const result = await prisma.$transaction(async (tx: any) => {
          let resolvedDoctorId: number | null = null;
          let resolvedDoctorName = appointment.doctorName;
          let resolvedDoctorTier: 'normal' | 'specialist' = 'normal';

          if (requestedDoctorId) {
            const doc = await tx.user.findUnique({
              where: { id: requestedDoctorId },
              select: { id: true, name: true, doctorTier: true },
            });
            if (doc) {
              resolvedDoctorId = doc.id;
              resolvedDoctorName = doc.name.startsWith('Dr.') ? doc.name : `Dr. ${doc.name}`;
              resolvedDoctorTier = doc.doctorTier === 'specialist' ? 'specialist' : 'normal';
            }
          } else if (appointment.doctorName) {
            const cleanBookedName = appointment.doctorName.replace(/^Dr\.?\s*/i, '').trim().toLowerCase();
            if (cleanBookedName) {
              const docs = await tx.user.findMany({
                where: { status: 'active', role: { code: 'doctor' } },
                select: { id: true, name: true, doctorTier: true },
              });
              const matched = docs.find(
                (d: any) => d.name.replace(/^Dr\.?\s*/i, '').trim().toLowerCase() === cleanBookedName
              );
              if (matched) {
                resolvedDoctorId = matched.id;
                resolvedDoctorTier = matched.doctorTier === 'specialist' ? 'specialist' : 'normal';
              }
            }
          }

          let caseId = appointment.caseId;

          if (!caseId && appointment.lead) {
            const lead = appointment.lead;
            // Check if a case already exists for this lead
            const existingCase = await tx.case.findFirst({
              where: { leadId: lead.id, archivedAt: null },
            });

            if (existingCase) {
              caseId = existingCase.id;
              const caseUpdateData: any = {};
              if (existingCase.stage === 'missed') {
                caseUpdateData.stage = CaseStages.VISITED;
                caseUpdateData.consultationLayer = resolvedDoctorTier;
              }
              if ((appointment as any).consultationMode === 'online') {
                caseUpdateData.consultationMode = 'online';
                if ((appointment as any).meetingLink) {
                  caseUpdateData.meetingLink = (appointment as any).meetingLink;
                }
              }
              if (resolvedDoctorId && (requestedDoctorId || !existingCase.treatingDoctorId)) {
                caseUpdateData.treatingDoctorId = resolvedDoctorId;
                caseUpdateData.consultationLayer = resolvedDoctorTier;
                if (resolvedDoctorTier === 'normal') caseUpdateData.dutyDoctorId = resolvedDoctorId;
                if (resolvedDoctorTier === 'specialist') caseUpdateData.specialistDoctorId = resolvedDoctorId;
              }
              if (Object.keys(caseUpdateData).length > 0) {
                caseUpdateData.updatedAt = now;
                await tx.case.update({
                  where: { id: existingCase.id },
                  data: caseUpdateData,
                });
              }
            } else {
              // Find or create patient
              let patient = null;
              if (lead.convertedPatientId) {
                patient = await tx.patient.findFirst({
                  where: { id: lead.convertedPatientId, archivedAt: null },
                });
              }
              if (!patient) {
                const candidates = await tx.patient.findMany({
                  where: { mobileNorm: lead.mobileNorm, branchId: lead.branchId, archivedAt: null },
                });
                patient =
                  candidates.find((p: any) => p.name.trim().toLowerCase() === lead.name.trim().toLowerCase()) || null;
              }
              if (!patient) {
                patient = await tx.patient.create({
                  data: {
                    patientCode: generatePatientCode(),
                    name: lead.name,
                    mobileNorm: lead.mobileNorm,
                    language: lead.language || 'en',
                    branchId: lead.branchId,
                  },
                });
              }

              // Resolve departmentId (fallback to first department if lead has none)
              let deptId = lead.departmentId;
              if (!deptId) {
                const firstDept = await tx.department.findFirst({ orderBy: { id: 'asc' } });
                deptId = firstDept?.id || 1;
              }

              const newCase = await tx.case.create({
                data: {
                  patientId: patient.id,
                  leadId: lead.id,
                  branchId: lead.branchId,
                  departmentId: deptId,
                  treatingDoctorId: resolvedDoctorId,
                  dutyDoctorId: resolvedDoctorTier === 'normal' ? resolvedDoctorId : null,
                  specialistDoctorId: resolvedDoctorTier === 'specialist' ? resolvedDoctorId : null,
                  consultationLayer: resolvedDoctorTier,
                  stage: CaseStages.VISITED,
                  setting: 'opd',
                  consultationMode: (appointment as any).consultationMode === 'online' ? 'online' : 'in_person',
                  meetingLink: (appointment as any).meetingLink || null,
                  team: 'treatment_followup',
                  ownerId: req.user!.id,
                  advisedAdmission: false,
                },
              });
              caseId = newCase.id;

              await tx.lead.update({
                where: { id: lead.id },
                data: {
                  status: LeadStatuses.CONVERTED,
                  convertedPatientId: patient.id,
                  updatedAt: now,
                },
              });
            }
          }

          const updatedAppt = await tx.appointment.update({
            where: { id },
            data: {
              status: 'visited',
              caseId,
              doctorName: resolvedDoctorName,
              updatedAt: now,
            },
          });

          // Close open pre-visit/post-appointment follow-up tasks on the lead once checked into consultation
          if (appointment.leadId) {
            await tx.task.updateMany({
              where: {
                leadId: appointment.leadId,
                status: 'open',
              },
              data: {
                status: 'cancelled',
                updatedAt: now,
              },
            });
          }

          // Celebrate in the respective telecaller's account
          if (appointment.status !== 'visited' && appointment.lead?.ownerId) {
            await notifyTelecallerCheckIn(tx, {
              telecallerId: appointment.lead.ownerId,
              patientName: appointment.lead.name,
              doctorName: appointment.doctorName,
              caseId,
              leadId: appointment.leadId,
            });
          }

          return { appointment: updatedAppt, caseId };
        });

        await recordAuditLog({
          userId: req.user!.id,
          action: 'RECEPTION_CHECK_IN',
          entity: 'appointment',
          entityId: id,
          after: { status: 'visited', caseId: result.caseId },
          ip: req.ip,
          userAgent: req.headers['user-agent'],
        });

        return reply.send(result);
      }
    );

    // 2b. Reassign Doctor directly from Reception appointment row
    authGroup.post(
      '/reception/appointments/:id/reassign-doctor',
      { preHandler: [requirePermission([Permissions.VISIT_MARK, Permissions.CASE_EDIT])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid appointment ID' } });
        }

        const bodySchema = z.object({
          doctorId: z.number().int().positive(),
        });
        const parsed = bodySchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'doctorId is required' },
          });
        }

        const appointment = await prisma.appointment.findUnique({
          where: { id },
          include: { case: true },
        });
        if (!appointment) {
          return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Appointment not found' } });
        }

        const doctor = await prisma.user.findFirst({
          where: { id: parsed.data.doctorId, status: 'active' },
          select: { id: true, name: true, doctorTier: true },
        });
        if (!doctor) {
          return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Doctor not found or inactive' } });
        }

        const formattedDoctorName = doctor.name.startsWith('Dr.') ? doctor.name : `Dr. ${doctor.name}`;
        const doctorTier = doctor.doctorTier === 'specialist' ? 'specialist' : 'normal';
        const now = new Date();

        await prisma.$transaction(async (tx: any) => {
          await tx.appointment.update({
            where: { id },
            data: { doctorName: formattedDoctorName, updatedAt: now },
          });

          if (appointment.caseId) {
            await tx.case.update({
              where: { id: appointment.caseId },
              data: {
                treatingDoctorId: doctor.id,
                consultationLayer: appointment.case?.stage === 'visited' ? doctorTier : appointment.case?.consultationLayer,
                dutyDoctorId: doctorTier === 'normal' ? doctor.id : appointment.case?.dutyDoctorId,
                specialistDoctorId: doctorTier === 'specialist' ? doctor.id : appointment.case?.specialistDoctorId,
                updatedAt: now,
              },
            });
          }

          await tx.interaction.create({
            data: {
              leadId: appointment.leadId ?? null,
              caseId: appointment.caseId ?? null,
              userId: req.user!.id,
              type: 'note',
              note: `Doctor reassigned from Reception to ${formattedDoctorName}.`,
              occurredAt: now,
            },
          });
        });

        await recordAuditLog({
          userId: req.user!.id,
          action: 'RECEPTION_DOCTOR_REASSIGNED',
          entity: 'appointment',
          entityId: id,
          after: {
            doctorId: doctor.id,
            doctorName: formattedDoctorName,
            caseId: appointment.caseId,
          },
          ip: req.ip,
          userAgent: req.headers['user-agent'],
        });

        return reply.send({ ok: true, doctorId: doctor.id, doctorName: formattedDoctorName });
      }
    );

    // 2b. Cancel Booking & Move to Follow-up
    authGroup.post(
      '/reception/appointments/:id/cancel',
      { preHandler: [requirePermission([Permissions.VISIT_MARK, Permissions.LEAD_EDIT])] },
      async (req, reply) => {
        const id = Number((req.params as any).id);
        if (!id) return reply.status(400).send({ error: { code: 'BAD_REQUEST', message: 'Invalid appointment ID' } });

        const parsed = cancelAppointmentSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
          return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', details: parsed.error.issues } });
        }

        const reason = parsed.data.reason?.trim() || undefined;
        const nextFollowUpAt = parsed.data.followUpAt ? new Date(parsed.data.followUpAt) : new Date();
        if (isNaN(nextFollowUpAt.getTime())) {
          return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid followUpAt date' } });
        }

        try {
          const result = await prisma.$transaction(async (tx) => {
            const appt = await tx.appointment.findUnique({
              where: { id },
              include: { lead: true },
            });
            if (!appt) {
              throw Object.assign(new Error('Appointment not found'), { statusCode: 404 });
            }
            if (appt.status === 'visited') {
              throw Object.assign(new Error('Cannot cancel an appointment that has already been visited'), { statusCode: 400 });
            }
            if (appt.status === 'cancelled') {
              throw Object.assign(new Error('Appointment is already cancelled'), { statusCode: 400 });
            }

            await tx.appointment.update({
              where: { id },
              data: { status: 'cancelled' },
            });

            let followUpTaskId: number | null = null;
            if (appt.leadId && appt.lead) {
              await tx.task.updateMany({
                where: {
                  leadId: appt.leadId,
                  status: 'open',
                  cadenceKey: { in: ['appointment.reminders', 'appointment.post_visit'] },
                },
                data: { status: 'cancelled' },
              });

              if (appt.lead.status === LeadStatuses.APPOINTMENT_BOOKED) {
                await tx.lead.update({
                  where: { id: appt.leadId },
                  data: { status: LeadStatuses.CONTACTED },
                });
              }

              const followUpTask = await tx.task.create({
                data: {
                  leadId: appt.leadId,
                  ownerId: appt.lead.ownerId || req.user!.id,
                  type: 'call',
                  title: `Follow-up (Booking Cancelled): ${appt.lead.name}`,
                  dueAt: nextFollowUpAt,
                  priority: appt.lead.priority || 'warm',
                  status: 'open',
                  cadenceKey: null,
                },
              });
              followUpTaskId = followUpTask.id;

              await tx.interaction.create({
                data: {
                  leadId: appt.leadId,
                  userId: req.user!.id,
                  type: 'status_change',
                  direction: 'outbound',
                  note: reason
                    ? `Appointment #${id} cancelled and moved to follow-up. Reason: ${reason}`
                    : `Appointment #${id} cancelled and moved to follow-up.`,
                  occurredAt: new Date(),
                },
              });
            }

            return {
              ok: true,
              appointmentId: id,
              status: 'cancelled',
              previousStatus: appt.status,
              leadId: appt.leadId,
              movedToFollowUp: Boolean(appt.leadId),
              followUpTaskId,
            };
          });

          await recordAuditLog({
            userId: req.user!.id,
            action: 'APPOINTMENT_CANCELLED',
            entity: 'appointment',
            entityId: id,
            before: { status: result.previousStatus },
            after: {
              status: 'cancelled',
              leadId: result.leadId,
              reason: reason || null,
              followUpAt: nextFollowUpAt.toISOString(),
              followUpTaskId: result.followUpTaskId,
            },
            ip: req.ip,
            userAgent: req.headers['user-agent'],
          });

          return reply.send({
            ok: result.ok,
            appointmentId: result.appointmentId,
            status: result.status,
            movedToFollowUp: result.movedToFollowUp,
            followUpTaskId: result.followUpTaskId,
          });
        } catch (err: any) {
          if (err?.statusCode) {
            return reply.status(err.statusCode).send({
              error: { code: err.statusCode === 404 ? 'NOT_FOUND' : 'BAD_REQUEST', message: err.message },
            });
          }
          throw err;
        }
      }
    );

    // 3. Update Appointment Status / Reschedule
    authGroup.post(
      '/reception/appointments/:id/status',
      { preHandler: [requirePermission(Permissions.VISIT_MARK)] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid appointment ID' } });

        const parsed = appointmentStatusSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid appointment status payload', details: parsed.error.format() },
          });
        }

        const prev = await prisma.appointment.findUnique({
          where: { id },
          select: { status: true },
        });

        const updated = await prisma.$transaction(async (tx) => {
          const appt = await tx.appointment.update({
            where: { id },
            data: {
              status: parsed.data.status,
              ...(parsed.data.startsAt ? { startsAt: new Date(parsed.data.startsAt) } : {}),
              updatedAt: new Date(),
            },
          });

          if (parsed.data.status === 'missed' && prev?.status !== 'missed' && appt.leadId) {
            await tx.task.updateMany({
              where: {
                leadId: appt.leadId,
                status: 'open',
                cadenceKey: { in: ['appointment.reminders', 'appointment.post_visit'] },
              },
              data: { status: 'cancelled' },
            });

            const lead = await tx.lead.findUnique({
              where: { id: appt.leadId },
              select: { id: true, name: true, status: true, priority: true, ownerId: true },
            });

            if (lead) {
              if (lead.status === LeadStatuses.APPOINTMENT_BOOKED) {
                await tx.lead.update({
                  where: { id: lead.id },
                  data: { status: LeadStatuses.CONTACTED },
                });
              }

              await tx.task.create({
                data: {
                  leadId: lead.id,
                  ownerId: lead.ownerId || req.user!.id,
                  type: 'call',
                  title: `Missed Appointment Recovery: ${lead.name}`,
                  dueAt: new Date(),
                  priority: lead.priority || 'warm',
                  status: 'open',
                  cadenceKey: null,
                },
              });

              await tx.interaction.create({
                data: {
                  leadId: lead.id,
                  userId: req.user!.id,
                  type: 'status_change',
                  direction: 'outbound',
                  note: `Appointment #${id} marked as missed and moved to follow-up.`,
                  occurredAt: new Date(),
                },
              });
            }
          }

          return appt;
        });

        if (parsed.data.status === 'missed' && prev?.status !== 'missed') {
          await recordAuditLog({
            userId: req.user!.id,
            action: 'APPOINTMENT_MISSED',
            entity: 'appointment',
            entityId: id,
            before: { status: prev?.status || null },
            after: { status: 'missed', leadId: updated.leadId },
            ip: req.ip,
            userAgent: req.headers['user-agent'],
          });
        }

        if (parsed.data.status === 'visited' && updated.leadId) {
          await prisma.task.updateMany({
            where: {
              leadId: updated.leadId,
              status: 'open',
            },
            data: {
              status: 'cancelled',
              updatedAt: new Date(),
            },
          });

          if (prev?.status !== 'visited') {
            const lead = await prisma.lead.findUnique({
              where: { id: updated.leadId },
              select: { id: true, name: true, ownerId: true },
            });
            if (lead?.ownerId) {
              await notifyTelecallerCheckIn(prisma, {
                telecallerId: lead.ownerId,
                patientName: lead.name,
                doctorName: updated.doctorName,
                caseId: updated.caseId,
                leadId: lead.id,
              });
            }
          }
        }

        return reply.send(updated);
      }
    );

    // 4. Walk-In Registration & Immediate Check-in to Consultation Queue
    authGroup.post(
      '/reception/walk-in',
      { preHandler: [requirePermission(Permissions.VISIT_MARK)] },
      async (req, reply) => {
        const parsed = walkInSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid walk-in payload', details: parsed.error.format() },
          });
        }

        const data = parsed.data;
        const mobileNorm = normalizeMobile(data.mobile);
        const now = new Date();

        let doctorName = 'OPD Doctor';
        let doctorTier: 'normal' | 'specialist' = 'normal';
        if (data.treatingDoctorId) {
          const doc = await prisma.user.findUnique({ where: { id: data.treatingDoctorId }, select: { name: true, doctorTier: true } });
          if (doc?.name) doctorName = doc.name;
          if (doc?.doctorTier === 'specialist') doctorTier = 'specialist';
        }

        const result = await prisma.$transaction(async (tx: any) => {
          const candidates = await tx.patient.findMany({
            where: { mobileNorm, branchId: data.branchId, archivedAt: null },
          });
          let patient =
            candidates.find((p: any) => p.name.trim().toLowerCase() === data.name.trim().toLowerCase()) || null;

          if (!patient) {
            patient = await tx.patient.create({
              data: {
                patientCode: generatePatientCode(),
                name: data.name.trim(),
                mobileNorm,
                language: data.language || 'en',
                branchId: data.branchId,
              },
            });
          }

          const newCase = await tx.case.create({
            data: {
              patientId: patient.id,
              branchId: data.branchId,
              departmentId: data.departmentId,
              treatingDoctorId: data.treatingDoctorId ?? null,
              dutyDoctorId: doctorTier === 'normal' ? (data.treatingDoctorId ?? null) : null,
              specialistDoctorId: doctorTier === 'specialist' ? (data.treatingDoctorId ?? null) : null,
              consultationLayer: doctorTier,
              stage: CaseStages.VISITED,
              setting: 'opd',
              team: 'treatment_followup',
              ownerId: req.user!.id,
              advisedAdmission: false,
            },
            include: {
              patient: true,
              department: true,
              treatingDoctor: { select: { id: true, name: true } },
            },
          });

          const appointment = await tx.appointment.create({
            data: {
              caseId: newCase.id,
              branchId: data.branchId,
              doctorName,
              startsAt: now,
              status: 'visited',
              createdBy: req.user!.id,
            },
          });

          if (data.concern && data.concern.trim()) {
            await tx.interaction.create({
              data: {
                caseId: newCase.id,
                userId: req.user!.id,
                channel: 'in_person',
                outcome: 'walk_in_registered',
                note: `Walk-in Chief Complaint: ${data.concern.trim()}`,
              },
            });
          }

          return { patient, case: newCase, appointment };
        });

        await recordAuditLog({
          userId: req.user!.id,
          action: 'RECEPTION_WALK_IN',
          entity: 'case',
          entityId: result.case.id,
          after: { patientCode: result.patient.patientCode, stage: CaseStages.VISITED },
          ip: req.ip,
          userAgent: req.headers['user-agent'],
        });

        return reply.status(201).send(result);
      }
    );
  });
};

