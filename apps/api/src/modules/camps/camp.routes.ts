import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { Permissions } from '@hospital-crm/shared';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import {
  listCamps,
  createCamp,
  setActiveCamp,
  listCampRegistrations,
  registerLeadInCamp,
  updateCampAttendance,
  moveCampAttendeeToFollowup,
  getUnlinkedCampLeadsCount,
  importExistingCampLeads,
} from './camp.service';

export const campRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    // 1. List all camps
    authGroup.get(
      '/camps',
      { preHandler: [requirePermission([Permissions.CAMP_VIEW, Permissions.CAMP_MANAGE, Permissions.LEAD_VIEW, Permissions.TASK_VIEW, Permissions.REPORT_VIEW])] },
      async (req, reply) => {
        const [camps, unlinkedCampLeadsCount] = await Promise.all([
          listCamps(req.user!),
          getUnlinkedCampLeadsCount(req.user!),
        ]);
        return reply.send({ camps, unlinkedCampLeadsCount });
      }
    );

    // 2. Create camp
    authGroup.post(
      '/camps',
      { preHandler: [requirePermission([Permissions.CAMP_MANAGE, Permissions.LEAD_CREATE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const schema = z.object({
          name: z.string().min(1).max(150),
          campDate: z.string().min(1),
          location: z.string().max(200).optional().nullable(),
          guest: z.string().max(200).optional().nullable(),
          programs: z.string().max(2000).optional().nullable(),
          branchId: z.number().int().positive().optional().nullable(),
          notes: z.string().optional().nullable(),
          isActive: z.boolean().optional(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid camp payload', details: parsed.error.format() },
          });
        }
        const camp = await createCamp(parsed.data, req.user!, req.ip, req.headers['user-agent']);
        return reply.status(201).send(camp);
      }
    );

    // 3. Activate camp
    authGroup.post(
      '/camps/:id/activate',
      { preHandler: [requirePermission([Permissions.CAMP_MANAGE, Permissions.LEAD_CREATE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid camp ID' } });
        const camp = await setActiveCamp(id, req.user!, req.ip, req.headers['user-agent']);
        return reply.send(camp);
      }
    );

    // 4. List registrations for a camp
    authGroup.get(
      '/camps/:id/registrations',
      { preHandler: [requirePermission([Permissions.CAMP_VIEW, Permissions.CAMP_MANAGE, Permissions.LEAD_VIEW, Permissions.TASK_VIEW])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid camp ID' } });
        const q = req.query as {
          attendanceStatus?: string;
          movedToFollowup?: string;
          telecallerId?: string;
          search?: string;
        };
        const result = await listCampRegistrations(
          id,
          {
            attendanceStatus: q.attendanceStatus,
            movedToFollowup: q.movedToFollowup,
            telecallerId: q.telecallerId ? parseInt(q.telecallerId, 10) : undefined,
            search: q.search,
          },
          req.user!
        );
        return reply.send(result);
      }
    );

    // 5. Register an existing lead in a camp
    authGroup.post(
      '/camps/:id/registrations',
      { preHandler: [requirePermission([Permissions.CAMP_MANAGE, Permissions.LEAD_CREATE, Permissions.LEAD_VIEW])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid camp ID' } });
        const parsed = z.object({ leadId: z.number().int().positive() }).safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'leadId is required' } });
        }
        const reg = await registerLeadInCamp(id, parsed.data.leadId, req.user!);
        return reply.status(201).send(reg);
      }
    );

    // 6. Mark camp attendance
    authGroup.patch(
      '/camps/registrations/:regId/attendance',
      { preHandler: [requirePermission([Permissions.CAMP_VIEW, Permissions.CAMP_MANAGE, Permissions.LEAD_VIEW, Permissions.TASK_VIEW])] },
      async (req, reply) => {
        const regId = parseInt((req.params as any).regId, 10);
        if (isNaN(regId)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid registration ID' } });
        const parsed = z
          .object({ attendanceStatus: z.enum(['registered', 'attended', 'absent']) })
          .safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid attendanceStatus' } });
        }
        const updated = await updateCampAttendance(
          regId,
          parsed.data.attendanceStatus,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(updated);
      }
    );

    // 7. Move camp attendee to Follow-up
    authGroup.post(
      '/camps/registrations/:regId/move-to-followup',
      { preHandler: [requirePermission([Permissions.CAMP_VIEW, Permissions.CAMP_MANAGE, Permissions.LEAD_VIEW, Permissions.TASK_VIEW])] },
      async (req, reply) => {
        const regId = parseInt((req.params as any).regId, 10);
        if (isNaN(regId)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid registration ID' } });
        const parsed = z
          .object({
            dueAt: z.string().optional(),
            priority: z.enum(['hot', 'warm', 'cold']).optional(),
            outcomeId: z.number().int().positive().optional().nullable(),
            note: z.string().max(1000).optional(),
          })
          .safeParse(req.body ?? {});
        if (!parsed.success) {
          return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid payload' } });
        }
        const result = await moveCampAttendeeToFollowup(
          regId,
          parsed.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );

    // 8. Import existing CAMP_EVENT leads into a camp
    authGroup.post(
      '/camps/:id/import-leads',
      { preHandler: [requirePermission([Permissions.CAMP_MANAGE, Permissions.LEAD_CREATE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid camp ID' } });
        const parsed = z
          .object({
            onlyUnlinked: z.boolean().optional(),
            fromDate: z.string().optional(),
            toDate: z.string().optional(),
          })
          .safeParse(req.body ?? {});
        if (!parsed.success) {
          return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid import payload' } });
        }
        const result = await importExistingCampLeads(
          id,
          parsed.data,
          req.user!,
          req.ip,
          req.headers['user-agent']
        );
        return reply.send(result);
      }
    );
  });
};

