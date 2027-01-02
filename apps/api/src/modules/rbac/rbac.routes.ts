import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { Permissions, Scopes } from '@hospital-crm/shared';
import { prisma } from '../../database/client';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import { logAudit } from '../audit/audit.service';

const createRoleSchema = z.object({
  code: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9_]+$/, 'Role code must be lowercase letters, numbers, and underscores only'),
  name: z.string().min(2).max(100),
  maskPhone: z.boolean().default(false),
  permissions: z
    .array(
      z.object({
        permission: z.string().min(1),
        scope: z.enum([Scopes.OWN, Scopes.TEAM, Scopes.BRANCH, Scopes.ALL]),
      })
    )
    .default([]),
});

const updateRoleSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  maskPhone: z.boolean().optional(),
});

const updateRolePermissionsSchema = z.object({
  permissions: z.array(
    z.object({
      permission: z.string().min(1),
      scope: z.enum([Scopes.OWN, Scopes.TEAM, Scopes.BRANCH, Scopes.ALL]),
    })
  ),
});

const createPermissionGrantSchema = z.object({
  userId: z.number().int().positive(),
  permission: z.string().min(1),
  scope: z.enum([Scopes.OWN, Scopes.TEAM, Scopes.BRANCH, Scopes.ALL]),
  reason: z.string().min(1, 'Reason is required').max(1000),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime({ message: 'Valid expiration date required' }),
});

export const rbacRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticate);

  // Grouped Permissions Catalog for Role Builder UI
  fastify.get(
    '/permissions',
    { preHandler: [requirePermission(Permissions.ROLE_MANAGE)] },
    async (_request, reply) => {
      const groups = [
        {
          group: 'Dashboard',
          items: [
            { permission: Permissions.DASHBOARD_VIEW, label: 'Dashboard Access', description: 'View main dashboard' },
          ],
        },
        {
          group: 'CRM (Leads, Follow-up, Camp, Reception, Patients)',
          items: [
            { permission: Permissions.LEAD_VIEW, label: 'Leads (View)', description: 'View treatment leads' },
            { permission: Permissions.LEAD_CREATE, label: 'Leads (Create)', description: 'Create new leads' },
            { permission: Permissions.LEAD_EDIT, label: 'Leads (Edit)', description: 'Edit lead details' },
            { permission: Permissions.LEAD_REASSIGN, label: 'Leads (Reassign)', description: 'Reassign leads to staff' },
            { permission: Permissions.LEAD_MERGE, label: 'Leads (Merge)', description: 'Merge duplicate leads' },
            { permission: Permissions.LEAD_CLOSE, label: 'Leads (Close)', description: 'Close or mark leads lost' },
            { permission: Permissions.PRODUCT_LEAD_VIEW, label: 'Product Leads (View)', description: 'View product inquiry leads' },
            { permission: Permissions.PRODUCT_LEAD_CREATE, label: 'Product Leads (Create)', description: 'Create product leads' },
            { permission: Permissions.PRODUCT_LEAD_EDIT, label: 'Product Leads (Edit)', description: 'Edit product leads' },
            { permission: Permissions.PRODUCT_LEAD_REASSIGN, label: 'Product Leads (Reassign)', description: 'Reassign product leads' },
            { permission: Permissions.TASK_VIEW, label: 'Follow-up (View)', description: 'View Follow-up queue & tasks' },
            { permission: Permissions.TASK_MANAGE, label: 'Follow-up (Manage)', description: 'Complete & snooze tasks' },
            { permission: Permissions.CAMP_VIEW, label: 'Camp (View)', description: 'View medical camps & camp leads' },
            { permission: Permissions.CAMP_MANAGE, label: 'Camp (Manage)', description: 'Create, edit & manage medical camps' },
            { permission: Permissions.INTERACTION_CREATE, label: 'Log Calls & Interactions', description: 'Log calls & notes' },
            { permission: Permissions.VISIT_VIEW, label: 'Reception (View)', description: 'View Reception queue & visits' },
            { permission: Permissions.VISIT_MARK, label: 'Reception (Check-in & Visit Mark)', description: 'Check-in patients & mark visited' },
            { permission: Permissions.PATIENT_VIEW, label: 'Patients Directory (View)', description: 'View Patients directory & profiles' },
            { permission: Permissions.CASE_VIEW, label: 'Cases (View)', description: 'View clinical case files' },
            { permission: Permissions.TESTIMONIAL_VIEW, label: 'Testimonials (View)', description: 'View approved testimonials' },
            { permission: Permissions.TESTIMONIAL_SEND, label: 'Testimonials (Send)', description: 'Send testimonials to leads' },
            { permission: Permissions.TESTIMONIAL_VOID, label: 'Testimonials (Void)', description: 'Void sent testimonial records' },
            { permission: Permissions.TESTIMONIAL_MANAGE, label: 'Testimonials (Manage)', description: 'Manage testimonial library' },
          ],
        },
        {
          group: 'Clinical (Consultation, Cases, Admission, Periodic Treatment, After Care)',
          items: [
            { permission: Permissions.OPD_VIEW, label: 'Consultation / OPD', description: 'Access Consultation & OPD queue' },
            { permission: Permissions.CASE_EDIT, label: 'Cases (Edit)', description: 'Update case stages, outcomes & notes' },
            { permission: Permissions.CASE_REASSIGN, label: 'Cases (Reassign)', description: 'Reassign cases' },
            { permission: Permissions.IPD_VIEW, label: 'Admission / IPD', description: 'Access Admission & IPD counseling' },
            { permission: Permissions.AFTERCARE_VIEW, label: 'After Care', description: 'Access After Care desk & reviews' },
            { permission: Permissions.SCHEDULE_VIEW, label: 'Periodic Treatment / Schedules (View)', description: 'View treatment schedules' },
            { permission: Permissions.SCHEDULE_MANAGE, label: 'Periodic Treatment / Schedules (Manage)', description: 'Create & update schedules' },
            { permission: Permissions.SCHEDULE_APPROVE_EXTENSION, label: 'Approve Schedule Extensions', description: 'Doctor approval for extensions' },
            { permission: Permissions.CHECKIN_CREATE, label: 'Check-ins (Create)', description: 'Record therapy check-ins' },
            { permission: Permissions.ESCALATION_CREATE, label: 'Escalations (Create)', description: 'Raise red-flag escalations' },
            { permission: Permissions.ESCALATION_DECIDE, label: 'Escalations (Decide)', description: 'Resolve doctor escalations' },
            { permission: Permissions.PATHWAY_IPD_VIEW, label: 'Pipeline: IPD Admissions', description: 'View IPD Admissions pathway & cases' },
            { permission: Permissions.PATHWAY_OPD_THERAPY_VIEW, label: 'Pipeline: OPD Therapy Courses', description: 'View OPD Therapy Courses pathway & cases' },
            { permission: Permissions.PATHWAY_OPD_CONSULT_VIEW, label: 'Pipeline: OPD Consultations', description: 'View OPD Consultations pathway & cases' },
          ],
        },
        {
          group: 'Lab, Pharmacy, Therapy & Physiotherapy',
          items: [
            { permission: Permissions.LAB_VIEW, label: 'Labs (View)', description: 'Access Labs register & test reports' },
            { permission: Permissions.LAB_MANAGE, label: 'Labs (Manage)', description: 'Create/update lab orders & results' },
            { permission: Permissions.LAB_STOCK_VIEW, label: 'Lab Stock & Materials (View)', description: 'View lab reagents, kits & stock levels' },
            { permission: Permissions.LAB_STOCK_MANAGE, label: 'Lab Stock & Materials (Manage)', description: 'Adjust lab stock & record material usage' },
            { permission: Permissions.PHARMACY_VIEW, label: 'Pharmacy (View)', description: 'Access Pharmacy dispensary' },
            { permission: Permissions.PHARMACY_DISPENSE, label: 'Pharmacy (Dispense)', description: 'Dispense prescriptions & bill' },
            { permission: Permissions.THERAPY_VIEW, label: 'Therapy & Daily Timetable (View)', description: 'Access Therapy & Daily Timetable' },
            { permission: Permissions.THERAPY_MANAGE, label: 'Therapy & Daily Timetable (Manage)', description: 'Book, assign, complete & bill therapy sessions' },
            { permission: Permissions.PHYSIO_VIEW, label: 'Physiotherapy (View)', description: 'Access Physiotherapy module & timetable' },
            { permission: Permissions.PHYSIO_MANAGE, label: 'Physiotherapy (Manage)', description: 'Book, assign, complete & bill physiotherapy sessions' },
          ],
        },
        {
          group: 'Online Consultation',
          items: [
            { permission: Permissions.ONLINE_CONSULT_ORDERS_VIEW, label: 'Online Consultation Orders', description: 'Access the Online Consultation side nav section, view online/courier orders, and book hospital appointments from orders' },
          ],
        },
        {
          group: 'Product Fulfillment (Orders)',
          items: [
            { permission: Permissions.ORDER_VIEW, label: 'Orders (View)', description: 'View orders & dispatch queue' },
            { permission: Permissions.ORDER_CREATE, label: 'Orders (Create)', description: 'Create new product orders' },
            { permission: Permissions.ORDER_EDIT, label: 'Orders (Edit)', description: 'Edit order details' },
            { permission: Permissions.ORDER_FULFILL, label: 'Orders (Fulfill)', description: 'Pack, dispatch, and deliver orders' },
          ],
        },
        {
          group: 'Products & Catalog (Products, Suppliers, Purchases, Customers)',
          items: [
            { permission: Permissions.PRODUCT_VIEW, label: 'Products & Stock (View)', description: 'View product catalog & stock' },
            { permission: Permissions.PRODUCT_CREATE, label: 'Products (Create)', description: 'Add new products' },
            { permission: Permissions.PRODUCT_EDIT, label: 'Products (Edit)', description: 'Edit product details' },
            { permission: Permissions.PRODUCT_APPROVE, label: 'Products (Approve)', description: 'Approve catalog items' },
            { permission: Permissions.PRODUCT_ARCHIVE, label: 'Products (Archive)', description: 'Archive catalog items' },
            { permission: Permissions.PRODUCT_STOCK_UPDATE, label: 'Products (Stock & Batches Update)', description: 'Update inventory stock & batches' },
            { permission: Permissions.PRODUCT_IMPORT, label: 'Products (Import)', description: 'Bulk import products & batches' },
            { permission: Permissions.PRODUCT_CATEGORY_MANAGE, label: 'Product Categories', description: 'Manage product categories' },
            { permission: Permissions.PRODUCT_RELATION_MANAGE, label: 'Product Relations', description: 'Manage cross-sell relations' },
            { permission: Permissions.PRODUCT_CAMPAIGN_MANAGE, label: 'Product Campaigns', description: 'Manage product campaigns' },
            { permission: Permissions.CUSTOMER_VIEW, label: 'Customers (View)', description: 'View customers directory' },
            { permission: Permissions.CUSTOMER_EDIT, label: 'Customers (Edit)', description: 'Edit customer details' },
          ],
        },
        {
          group: 'Accounts & Purchase (Accounts, Expenses, Invoices, Suppliers & Purchases)',
          items: [
            { permission: Permissions.ACCOUNTS_VIEW, label: 'Accounts & Ledger (View)', description: 'View collections, receivables & ledger' },
            { permission: Permissions.ACCOUNTS_MANAGE, label: 'Accounts & Payouts (Manage)', description: 'Manage accounts & payouts' },
            { permission: Permissions.EXPENSE_VIEW, label: 'Expenses (View)', description: 'View clinic & operational expenses' },
            { permission: Permissions.EXPENSE_MANAGE, label: 'Expenses (Manage)', description: 'Record, edit & delete clinic expenses' },
            { permission: Permissions.INVOICE_VIEW, label: 'Invoices (View)', description: 'View invoices and payment status' },
            { permission: Permissions.INVOICE_CREATE, label: 'Invoices (Create)', description: 'Create manual or source-linked invoices' },
            { permission: Permissions.INVOICE_EDIT, label: 'Invoices (Edit)', description: 'Update invoice notes, due date & status' },
            { permission: Permissions.INVOICE_VOID, label: 'Invoices (Void)', description: 'Void issued invoices' },
            { permission: Permissions.PAYMENT_RECORD, label: 'Payments (Record)', description: 'Record invoice payments & refunds' },
            { permission: Permissions.SUPPLIER_VIEW, label: 'Pharmacy Suppliers (View)', description: 'View pharmacy supplier directory & details' },
            { permission: Permissions.SUPPLIER_MANAGE, label: 'Pharmacy Suppliers (Manage)', description: 'Create, edit & archive pharmacy suppliers' },
            { permission: Permissions.PURCHASE_VIEW, label: 'Pharmacy Purchase Entry (View)', description: 'View pharmacy supplier purchase bills' },
            { permission: Permissions.PURCHASE_CREATE, label: 'Pharmacy Purchase Entry (Create)', description: 'Record new pharmacy purchase entries & batch stock' },
            { permission: Permissions.PURCHASE_MANAGE, label: 'Pharmacy Purchase Entry (Payments & Manage)', description: 'Record payments & manage pharmacy purchase bills' },
            { permission: Permissions.LAB_SUPPLIER_VIEW, label: 'Lab Suppliers (View)', description: 'View lab supplier directory & details' },
            { permission: Permissions.LAB_SUPPLIER_MANAGE, label: 'Lab Suppliers (Manage)', description: 'Create, edit & archive lab suppliers' },
            { permission: Permissions.LAB_PURCHASE_VIEW, label: 'Lab Purchase Entry (View)', description: 'View lab purchase history' },
            { permission: Permissions.LAB_PURCHASE_CREATE, label: 'Lab Purchase Entry (Create)', description: 'Record new lab purchase entries & update lab stock' },
            { permission: Permissions.LAB_PURCHASE_MANAGE, label: 'Lab Purchase Entry (Manage)', description: 'Manage lab purchase entries & stock receipts' },
          ],
        },
        {
          group: 'Reports & Exports',
          items: [
            { permission: Permissions.REPORT_VIEW, label: 'Reports (Clinical & Support)', description: 'View hospital, consultation & support reports' },
            { permission: Permissions.FOLLOWUP_REPORT, label: 'Reports (Follow-up)', description: 'View therapy adherence reports' },
            { permission: Permissions.PRODUCT_REPORT_VIEW, label: 'Reports (Products & Sales)', description: 'View product sales & ROI reports' },
            { permission: Permissions.FINANCE_REPORT_VIEW, label: 'Reports (Financial Year, GST & Accounts)', description: 'View Financial Year, GST Summary & financial MIS reports' },
            { permission: Permissions.EXPORT_REQUEST, label: 'Exports (Request)', description: 'Request CSV data exports' },
            { permission: Permissions.EXPORT_APPROVE, label: 'Exports (Approve)', description: 'Approve CSV export requests' },
          ],
        },
        {
          group: 'Settings & Administration',
          items: [
            { permission: Permissions.SETTINGS_MANAGE, label: 'System Settings (All / General)', description: 'Full access to System Settings, SLA thresholds & GST defaults' },
            { permission: Permissions.USER_MANAGE, label: 'Users Directory (Manage)', description: 'Create & edit staff accounts' },
            { permission: Permissions.ROLE_MANAGE, label: 'Roles & Permissions (Manage)', description: 'Create & configure roles' },
            { permission: Permissions.THERAPIST_MANAGE, label: 'Therapists & Physiotherapists Directory', description: 'Manage therapy & physiotherapy staff profiles' },
            { permission: Permissions.DOCTOR_MANAGE, label: 'Doctors Directory (Manage)', description: 'Manage treating doctors, departments & consultation fees' },
            { permission: Permissions.BRANCH_MANAGE, label: 'Hospital Branches (Manage)', description: 'Configure hospital branches, GSTIN & campus hours' },
            { permission: Permissions.ROOM_MANAGE, label: 'Rooms & Beds (Manage)', description: 'Manage room types, wards/rooms & bed availability' },
            { permission: Permissions.PIPELINE_MANAGE, label: 'Pipelines (Manage)', description: 'Configure pipeline stages, order & access' },
            { permission: Permissions.PICKLIST_MANAGE, label: 'Master Picklists (Manage)', description: 'Manage departments, sources, decline & closure codes' },
            { permission: Permissions.THERAPY_CATALOG_MANAGE, label: 'Therapy Catalog (Manage)', description: 'Manage therapy services, durations, fees & GST' },
            { permission: Permissions.PACKAGE_MANAGE, label: 'Treatment Packages (Manage)', description: 'Configure reusable IPD/OPD treatment packages' },
            { permission: Permissions.LAB_CATALOG_MANAGE, label: 'Lab Tests Catalog (Manage)', description: 'Manage diagnostic lab tests, sub-tests & default fees' },
            { permission: Permissions.COURIER_MANAGE, label: 'Courier Partners (Manage)', description: 'Configure shipping & courier partners' },
            { permission: Permissions.EXPENSE_HEADER_MANAGE, label: 'Expense Headers (Manage)', description: 'Manage expense categories & headers' },
            { permission: Permissions.CADENCE_MANAGE, label: 'Cadences (Manage)', description: 'Configure follow-up cadences' },
            { permission: Permissions.ASSIGNMENT_RULE_MANAGE, label: 'Assignment Rules', description: 'Configure round-robin rules' },
            { permission: Permissions.IMPORT_RUN, label: 'Bulk Import', description: 'Run bulk data imports' },
            { permission: Permissions.AUDIT_VIEW, label: 'Audit Logs (View)', description: 'View system audit logs' },
            { permission: Permissions.BACKUP_VIEW, label: 'Backups (View)', description: 'View database backups' },
            { permission: Permissions.BACKUP_MANAGE, label: 'Backups (Manage)', description: 'Create & restore backups' },
          ],
        },
      ];

      return reply.send(groups);
    }
  );

  // List Roles
  fastify.get(
    '/roles',
    { preHandler: [requirePermission([Permissions.ROLE_MANAGE, Permissions.USER_MANAGE, Permissions.SETTINGS_MANAGE])] },
    async (_request, reply) => {
      const roles = await prisma.role.findMany({
        include: {
          permissions: true,
          _count: { select: { users: true } },
        },
        orderBy: { id: 'asc' },
      });

      return reply.send(
        roles.map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name,
          maskPhone: r.maskPhone,
          userCount: r._count.users,
          permissions: r.permissions.map((p) => ({
            id: p.id,
            permission: p.permission,
            scope: p.scope,
          })),
        }))
      );
    }
  );

  // Get Role Detail
  fastify.get(
    '/roles/:id',
    { preHandler: [requirePermission(Permissions.ROLE_MANAGE)] },
    async (request, reply) => {
      const id = parseInt((request.params as any).id, 10);
      const role = await prisma.role.findUnique({
        where: { id },
        include: { permissions: true },
      });

      if (!role) {
        return reply.status(404).send({
          error: { code: 'NOT_FOUND', message: 'Role not found' },
        });
      }

      return reply.send(role);
    }
  );

  // Create Custom Role
  fastify.post(
    '/roles',
    { preHandler: [requirePermission(Permissions.ROLE_MANAGE)] },
    async (request, reply) => {
      const parseResult = createRoleSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid role payload',
            details: parseResult.error.format(),
          },
        });
      }

      const { code, name, maskPhone, permissions } = parseResult.data;
      const existing = await prisma.role.findUnique({ where: { code } });
      if (existing) {
        return reply.status(409).send({
          error: { code: 'DUPLICATE_ROLE', message: `Role code "${code}" already exists` },
        });
      }

      const created = await prisma.$transaction(async (tx) => {
        const role = await tx.role.create({
          data: { code, name, maskPhone },
        });
        if (permissions.length > 0) {
          await tx.rolePermission.createMany({
            data: permissions.map((p) => ({
              roleId: role.id,
              permission: p.permission,
              scope: p.scope,
            })),
          });
        }
        return tx.role.findUnique({
          where: { id: role.id },
          include: {
            permissions: true,
            _count: { select: { users: true } },
          },
        });
      });

      await logAudit(prisma, {
        userId: request.user!.id,
        action: 'ROLE_CREATED',
        entity: 'role',
        entityId: created!.id,
        after: { code, name, maskPhone, permissionsCount: permissions.length },
        req: request,
      });

      return reply.status(201).send({
        id: created!.id,
        code: created!.code,
        name: created!.name,
        maskPhone: created!.maskPhone,
        userCount: created!._count.users,
        permissions: created!.permissions.map((p) => ({
          id: p.id,
          permission: p.permission,
          scope: p.scope,
        })),
      });
    }
  );

  // Update Role Metadata (name, maskPhone)
  fastify.patch(
    '/roles/:id',
    { preHandler: [requirePermission(Permissions.ROLE_MANAGE)] },
    async (request, reply) => {
      const id = parseInt((request.params as any).id, 10);
      const parseResult = updateRoleSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid role update payload',
            details: parseResult.error.format(),
          },
        });
      }

      const existing = await prisma.role.findUnique({ where: { id } });
      if (!existing) {
        return reply.status(404).send({
          error: { code: 'NOT_FOUND', message: 'Role not found' },
        });
      }

      const updated = await prisma.role.update({
        where: { id },
        data: {
          ...(parseResult.data.name !== undefined ? { name: parseResult.data.name } : {}),
          ...(parseResult.data.maskPhone !== undefined ? { maskPhone: parseResult.data.maskPhone } : {}),
        },
        include: {
          permissions: true,
          _count: { select: { users: true } },
        },
      });

      await logAudit(prisma, {
        userId: request.user!.id,
        action: 'ROLE_UPDATED',
        entity: 'role',
        entityId: id,
        before: { name: existing.name, maskPhone: existing.maskPhone },
        after: { name: updated.name, maskPhone: updated.maskPhone },
        req: request,
      });

      return reply.send({
        id: updated.id,
        code: updated.code,
        name: updated.name,
        maskPhone: updated.maskPhone,
        userCount: updated._count.users,
        permissions: updated.permissions.map((p) => ({
          id: p.id,
          permission: p.permission,
          scope: p.scope,
        })),
      });
    }
  );

  // Update Role Permissions
  fastify.patch(
    '/roles/:id/permissions',
    { preHandler: [requirePermission(Permissions.ROLE_MANAGE)] },
    async (request, reply) => {
      const id = parseInt((request.params as any).id, 10);
      const parseResult = updateRolePermissionsSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid permissions payload',
            details: parseResult.error.format(),
          },
        });
      }

      const role = await prisma.role.findUnique({ where: { id } });
      if (!role) {
        return reply.status(404).send({
          error: { code: 'NOT_FOUND', message: 'Role not found' },
        });
      }

      const { permissions } = parseResult.data;

      // Update in transaction: clear existing and insert new
      await prisma.$transaction(async (tx) => {
        await tx.rolePermission.deleteMany({ where: { roleId: id } });
        if (permissions.length > 0) {
          await tx.rolePermission.createMany({
            data: permissions.map((p) => ({
              roleId: id,
              permission: p.permission,
              scope: p.scope,
            })),
          });
        }
      });

      await logAudit(prisma, {
        userId: request.user!.id,
        action: 'ROLE_PERMISSIONS_UPDATED',
        entity: 'role',
        entityId: id,
        after: { permissionsCount: permissions.length },
        req: request,
      });

      const updatedRole = await prisma.role.findUnique({
        where: { id },
        include: { permissions: true },
      });

      return reply.send(updatedRole);
    }
  );

  // Create Temporary Permission Grant (Owner or Admin granted access)
  fastify.post(
    '/permission-grants',
    { preHandler: [requirePermission(Permissions.ROLE_MANAGE)] },
    async (request, reply) => {
      const parseResult = createPermissionGrantSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid grant payload',
            details: parseResult.error.format(),
          },
        });
      }

      const data = parseResult.data;
      const targetUser = await prisma.user.findUnique({ where: { id: data.userId } });
      if (!targetUser) {
        return reply.status(404).send({
          error: { code: 'NOT_FOUND', message: 'Target user not found' },
        });
      }

      const startsAt = data.startsAt ? new Date(data.startsAt) : new Date();
      const endsAt = new Date(data.endsAt);

      if (endsAt <= startsAt) {
        return reply.status(400).send({
          error: {
            code: 'INVALID_TIMEFRAME',
            message: 'endsAt must be after startsAt',
          },
        });
      }

      const grant = await prisma.permissionGrant.create({
        data: {
          userId: data.userId,
          permission: data.permission,
          scope: data.scope,
          reason: data.reason,
          startsAt,
          endsAt,
          grantedBy: request.user!.id,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          granter: { select: { id: true, name: true, email: true } },
        },
      });

      await logAudit(prisma, {
        userId: request.user!.id,
        action: 'PERMISSION_GRANT_CREATED',
        entity: 'permission_grant',
        entityId: grant.id,
        after: {
          userId: grant.userId,
          permission: grant.permission,
          scope: grant.scope,
          endsAt: grant.endsAt,
          reason: grant.reason,
        },
        req: request,
      });

      return reply.status(201).send(grant);
    }
  );

  // List Permission Grants
  fastify.get(
    '/permission-grants',
    { preHandler: [requirePermission(Permissions.AUDIT_VIEW)] },
    async (_request, reply) => {
      const grants = await prisma.permissionGrant.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          granter: { select: { id: true, name: true, email: true } },
        },
      });

      return reply.send(grants);
    }
  );
};
