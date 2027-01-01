import { FastifyPluginAsync } from 'fastify';
import { Permissions } from '@hospital-crm/shared';
import { prisma } from '../../database/client';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import { getAllSettings, getSetting } from './settings.service';
import { logAudit } from '../audit/audit.service';
import {
  getShiprocketConfig,
  saveShiprocketConfig,
  testShiprocketConnection,
} from '../orders/shiprocket.service';

export const settingsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticate);

  // Shiprocket Integration Settings
  fastify.get(
    '/settings/shiprocket',
    { preHandler: [requirePermission(Permissions.SETTINGS_MANAGE)] },
    async (_request, reply) => {
      const cfg = await getShiprocketConfig(true);
      return reply.send({ config: cfg });
    }
  );

  fastify.put(
    '/settings/shiprocket',
    { preHandler: [requirePermission(Permissions.SETTINGS_MANAGE)] },
    async (request, reply) => {
      const cfg = await saveShiprocketConfig((request.body || {}) as any, request.user!.id);
      return reply.send({ config: cfg });
    }
  );

  fastify.post(
    '/settings/shiprocket/test',
    { preHandler: [requirePermission(Permissions.SETTINGS_MANAGE)] },
    async (request, reply) => {
      const res = await testShiprocketConnection((request.body || {}) as any);
      return reply.send(res);
    }
  );

  // Get all settings
  fastify.get('/settings', async (_request, reply) => {
    const settings = await getAllSettings();
    return reply.send(settings);
  });

  // Get single setting
  fastify.get('/settings/:key', async (request, reply) => {
    const { key } = request.params as { key: string };
    const value = await getSetting(key);
    return reply.send({ key, value });
  });

  // Update setting (requires settings.manage, or pipeline.manage for pipeline_config)
  fastify.patch(
    '/settings/:key',
    { preHandler: [requirePermission([Permissions.SETTINGS_MANAGE, Permissions.PIPELINE_MANAGE])] },
    async (request, reply) => {
      const { key } = request.params as { key: string };
      const hasSettingsManage =
        request.user!.roleCode === 'owner' ||
        (request.user!.permissions?.[Permissions.SETTINGS_MANAGE] &&
          request.user!.permissions[Permissions.SETTINGS_MANAGE] !== 'none');
      if (key !== 'pipeline_config' && !hasSettingsManage) {
        return reply.status(403).send({
          error: { code: 'FORBIDDEN', message: 'settings.manage permission required' },
        });
      }
      const { value } = request.body as { value: any };

      if (value === undefined || value === null) {
        return reply.status(400).send({
          error: { code: 'INVALID_VALUE', message: 'Value is required' },
        });
      }

      const existing = await prisma.setting.findUnique({ where: { key } });

      const updated = await prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });

      await logAudit(prisma, {
        userId: request.user!.id,
        action: 'SETTING_UPDATED',
        entity: 'setting',
        entityId: updated.id,
        before: existing ? (existing.value as any) : null,
        after: value,
        req: request,
      });

      return reply.send(updated);
    }
  );
};
