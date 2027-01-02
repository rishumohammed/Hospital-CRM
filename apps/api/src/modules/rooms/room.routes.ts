import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import { Permissions } from '@hospital-crm/shared';

const createRoomTypeSchema = z.object({
  name: z.string().min(1).max(80),
  code: z.string().min(1).max(50).optional(),
  dailyRate: z.number().nonnegative().optional().nullable(),
  description: z.string().max(255).optional().nullable(),
  active: z.boolean().optional().default(true),
});

const updateRoomTypeSchema = createRoomTypeSchema.partial();

const createRoomSchema = z.object({
  branchId: z.number().int().positive(),
  roomTypeId: z.number().int().positive(),
  roomNumber: z.string().min(1).max(50),
  floor: z.string().max(30).optional().nullable(),
  bedLabels: z.array(z.string().min(1).max(50)).optional(),
  active: z.boolean().optional().default(true),
});

const updateRoomSchema = z.object({
  branchId: z.number().int().positive().optional(),
  roomTypeId: z.number().int().positive().optional(),
  roomNumber: z.string().min(1).max(50).optional(),
  floor: z.string().max(30).optional().nullable(),
  active: z.boolean().optional(),
});

const createBedSchema = z.object({
  bedLabel: z.string().min(1).max(50),
});

const updateBedSchema = z.object({
  bedLabel: z.string().min(1).max(50).optional(),
  status: z.enum(['available', 'occupied', 'maintenance']).optional(),
  active: z.boolean().optional(),
});

function slugifyCode(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export const roomRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    // 1. List Room Types
    authGroup.get('/room-types', async (_req, reply) => {
      const roomTypes = await prisma.roomType.findMany({
        orderBy: { name: 'asc' },
        include: {
          _count: { select: { rooms: true } },
        },
      });
      return reply.send(roomTypes);
    });

    // 2. Create Room Type
    authGroup.post(
      '/room-types',
      { preHandler: [requirePermission([Permissions.ROOM_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const parsed = createRoomTypeSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid room type payload', details: parsed.error.format() },
          });
        }
        const data = parsed.data;
        const code = (data.code ? slugifyCode(data.code) : slugifyCode(data.name)) || `room_type_${Date.now()}`;

        const existing = await prisma.roomType.findUnique({ where: { code } });
        if (existing) {
          return reply.status(409).send({
            error: { code: 'DUPLICATE_CODE', message: `Room type with code "${code}" already exists` },
          });
        }

        const created = await prisma.roomType.create({
          data: {
            name: data.name.trim(),
            code,
            dailyRate: data.dailyRate ?? null,
            description: data.description ?? null,
            active: data.active,
          },
        });
        return reply.status(201).send(created);
      }
    );

    // 3. Update Room Type
    authGroup.patch(
      '/room-types/:id',
      { preHandler: [requirePermission([Permissions.ROOM_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid ID' } });

        const parsed = updateRoomTypeSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid room type payload', details: parsed.error.format() },
          });
        }

        const updated = await prisma.roomType.update({
          where: { id },
          data: {
            ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
            ...(parsed.data.dailyRate !== undefined ? { dailyRate: parsed.data.dailyRate } : {}),
            ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
            ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
          },
        });
        return reply.send(updated);
      }
    );

    // 4. Delete Room Type
    authGroup.delete(
      '/room-types/:id',
      { preHandler: [requirePermission([Permissions.ROOM_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid ID' } });

        const roomCount = await prisma.room.count({ where: { roomTypeId: id } });
        if (roomCount > 0) {
          return reply.status(400).send({
            error: { code: 'IN_USE', message: 'Cannot delete a room type that still has rooms assigned.' },
          });
        }
        await prisma.roomType.delete({ where: { id } });
        return reply.send({ ok: true });
      }
    );

    // 5. List Rooms & Beds (with live occupancy)
    authGroup.get('/rooms', async (req, reply) => {
      const q = req.query as { branchId?: string; roomTypeId?: string; onlyAvailable?: string };
      const where: any = {};
      if (q.branchId) {
        const bId = parseInt(q.branchId, 10);
        if (!isNaN(bId)) where.branchId = bId;
      }
      if (q.roomTypeId) {
        const rtId = parseInt(q.roomTypeId, 10);
        if (!isNaN(rtId)) where.roomTypeId = rtId;
      }
      if (q.onlyAvailable === 'true') {
        where.active = true;
      }

      const rooms = await prisma.room.findMany({
        where,
        orderBy: [{ roomNumber: 'asc' }],
        include: {
          branch: { select: { id: true, name: true, code: true } },
          roomType: { select: { id: true, name: true, code: true, dailyRate: true } },
          beds: {
            orderBy: { bedLabel: 'asc' },
            include: {
              cases: {
                where: { stage: 'in_treatment', archivedAt: null },
                take: 1,
                select: {
                  id: true,
                  admissionDate: true,
                  patient: { select: { id: true, name: true, patientCode: true } },
                },
              },
            },
          },
        },
      });

      const formatted = rooms.map((r: any) => ({
        ...r,
        beds: (r.beds || [])
          .filter((b: any) => (q.onlyAvailable === 'true' ? b.active && b.status === 'available' : true))
          .map((b: any) => ({
            ...b,
            occupiedByCase: b.cases?.[0] || null,
          })),
      }));

      return reply.send(formatted);
    });

    // 6. Create Room (with initial beds)
    authGroup.post(
      '/rooms',
      { preHandler: [requirePermission([Permissions.ROOM_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const parsed = createRoomSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid room payload', details: parsed.error.format() },
          });
        }
        const data = parsed.data;
        const bedLabels =
          data.bedLabels && data.bedLabels.length > 0
            ? data.bedLabels.map((l) => l.trim()).filter(Boolean)
            : ['Bed A'];

        const existing = await prisma.room.findFirst({
          where: { branchId: data.branchId, roomNumber: data.roomNumber.trim() },
        });
        if (existing) {
          return reply.status(409).send({
            error: { code: 'DUPLICATE_ROOM', message: `Room "${data.roomNumber}" already exists in this branch` },
          });
        }

        const created = await prisma.room.create({
          data: {
            branchId: data.branchId,
            roomTypeId: data.roomTypeId,
            roomNumber: data.roomNumber.trim(),
            floor: data.floor?.trim() || null,
            active: data.active,
            beds: {
              create: bedLabels.map((label) => ({
                bedLabel: label,
                status: 'available',
                active: true,
              })),
            },
          },
          include: {
            branch: { select: { id: true, name: true, code: true } },
            roomType: { select: { id: true, name: true, code: true, dailyRate: true } },
            beds: { orderBy: { bedLabel: 'asc' } },
          },
        });
        return reply.status(201).send(created);
      }
    );

    // 7. Update Room
    authGroup.patch(
      '/rooms/:id',
      { preHandler: [requirePermission([Permissions.ROOM_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid ID' } });

        const parsed = updateRoomSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid room payload', details: parsed.error.format() },
          });
        }

        const updated = await prisma.room.update({
          where: { id },
          data: {
            ...(parsed.data.branchId !== undefined ? { branchId: parsed.data.branchId } : {}),
            ...(parsed.data.roomTypeId !== undefined ? { roomTypeId: parsed.data.roomTypeId } : {}),
            ...(parsed.data.roomNumber !== undefined ? { roomNumber: parsed.data.roomNumber.trim() } : {}),
            ...(parsed.data.floor !== undefined ? { floor: parsed.data.floor?.trim() || null } : {}),
            ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
          },
          include: {
            branch: { select: { id: true, name: true, code: true } },
            roomType: { select: { id: true, name: true, code: true, dailyRate: true } },
            beds: { orderBy: { bedLabel: 'asc' } },
          },
        });
        return reply.send(updated);
      }
    );

    // 8. Delete Room
    authGroup.delete(
      '/rooms/:id',
      { preHandler: [requirePermission([Permissions.ROOM_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid ID' } });

        const occupiedCount = await prisma.bed.count({ where: { roomId: id, status: 'occupied' } });
        if (occupiedCount > 0) {
          return reply.status(400).send({
            error: { code: 'BED_OCCUPIED', message: 'Cannot delete a room that has occupied beds.' },
          });
        }
        await prisma.room.delete({ where: { id } });
        return reply.send({ ok: true });
      }
    );

    // 9. Add Bed to Room
    authGroup.post(
      '/rooms/:id/beds',
      { preHandler: [requirePermission([Permissions.ROOM_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const roomId = parseInt((req.params as any).id, 10);
        if (isNaN(roomId)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid ID' } });

        const parsed = createBedSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid bed payload', details: parsed.error.format() },
          });
        }

        const existing = await prisma.bed.findFirst({
          where: { roomId, bedLabel: parsed.data.bedLabel.trim() },
        });
        if (existing) {
          return reply.status(409).send({
            error: { code: 'DUPLICATE_BED', message: `Bed "${parsed.data.bedLabel}" already exists in this room` },
          });
        }

        const created = await prisma.bed.create({
          data: {
            roomId,
            bedLabel: parsed.data.bedLabel.trim(),
            status: 'available',
            active: true,
          },
        });
        return reply.status(201).send(created);
      }
    );

    // 10. Update Bed
    authGroup.patch(
      '/beds/:id',
      { preHandler: [requirePermission([Permissions.ROOM_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid ID' } });

        const parsed = updateBedSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid bed payload', details: parsed.error.format() },
          });
        }

        const current = await prisma.bed.findUnique({ where: { id } });
        if (!current) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Bed not found' } });

        if (current.status === 'occupied' && parsed.data.status && parsed.data.status !== 'occupied') {
          return reply.status(400).send({
            error: { code: 'BED_OCCUPIED', message: 'Bed is currently occupied by an admitted patient. Discharge the patient first.' },
          });
        }

        const updated = await prisma.bed.update({
          where: { id },
          data: {
            ...(parsed.data.bedLabel !== undefined ? { bedLabel: parsed.data.bedLabel.trim() } : {}),
            ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
            ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
          },
        });
        return reply.send(updated);
      }
    );

    // 11. Delete Bed
    authGroup.delete(
      '/beds/:id',
      { preHandler: [requirePermission([Permissions.ROOM_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const id = parseInt((req.params as any).id, 10);
        if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid ID' } });

        const current = await prisma.bed.findUnique({ where: { id } });
        if (!current) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Bed not found' } });

        if (current.status === 'occupied') {
          return reply.status(400).send({
            error: { code: 'BED_OCCUPIED', message: 'Cannot delete an occupied bed.' },
          });
        }

        await prisma.bed.delete({ where: { id } });
        return reply.send({ ok: true });
      }
    );
  });
};

