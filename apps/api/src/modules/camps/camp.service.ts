import { prisma } from '../../database/client';
import { UserContext, getEffectiveScope } from '../rbac/scope';
import { Permissions, maskPhoneNumber } from '@hospital-crm/shared';
import { recordAuditLog } from '../audit/audit.service';

export interface CreateCampInput {
  name: string;
  campDate: string;
  location?: string | null;
  guest?: string | null;
  programs?: string | null;
  branchId?: number | null;
  notes?: string | null;
  isActive?: boolean;
}

export async function listCamps(user: UserContext) {
  const where: any = { archivedAt: null };
  const roleCode = String(user.roleCode || '').toLowerCase();
  if (!['owner', 'admin', 'super_admin'].includes(roleCode) && user.branchIds?.length) {
    where.OR = [{ branchId: null }, { branchId: { in: user.branchIds } }];
  }

  const camps = await prisma.camp.findMany({
    where,
    orderBy: [{ isActive: 'desc' }, { campDate: 'desc' }, { id: 'desc' }],
    include: {
      branch: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
      registrations: {
        select: {
          id: true,
          attendanceStatus: true,
          movedToFollowup: true,
        },
      },
    },
  });

  return camps.map((c: any) => {
    const regs = c.registrations || [];
    const totalRegistered = regs.length;
    const attendedCount = regs.filter((r: any) => r.attendanceStatus === 'attended').length;
    const absentCount = regs.filter((r: any) => r.attendanceStatus === 'absent').length;
    const pendingCount = regs.filter((r: any) => r.attendanceStatus === 'registered').length;
    const movedToFollowupCount = regs.filter((r: any) => r.movedToFollowup).length;

    const { registrations: _ignored, ...rest } = c;
    return {
      ...rest,
      year: c.campDate ? new Date(c.campDate).getFullYear() : null,
      stats: {
        totalRegistered,
        attendedCount,
        absentCount,
        pendingCount,
        movedToFollowupCount,
      },
    };
  });
}

export async function createCamp(input: CreateCampInput, user: UserContext, ip?: string, userAgent?: string) {
  const campDate = new Date(input.campDate);
  if (isNaN(campDate.getTime())) {
    const err: any = new Error('Invalid campDate');
    err.statusCode = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const makeActive = input.isActive !== false; // default true so latest created camp becomes active

  const camp = await prisma.$transaction(async (tx: any) => {
    if (makeActive) {
      await tx.camp.updateMany({
        where: { isActive: true, archivedAt: null },
        data: { isActive: false },
      });
    }

    return tx.camp.create({
      data: {
        name: input.name.trim(),
        campDate,
        location: input.location?.trim() || null,
        guest: input.guest?.trim() || null,
        programs: input.programs?.trim() || null,
        branchId: input.branchId ?? (user.branchIds?.[0] || null),
        notes: input.notes?.trim() || null,
        isActive: makeActive,
        createdById: user.id,
      },
      include: {
        branch: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CAMP_CREATED',
    entity: 'camp',
    entityId: camp.id,
    after: camp,
    ip,
    userAgent,
  });

  return camp;
}

export async function setActiveCamp(campId: number, user: UserContext, ip?: string, userAgent?: string) {
  const existing = await prisma.camp.findFirst({ where: { id: campId, archivedAt: null } });
  if (!existing) {
    const err: any = new Error('Camp not found');
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const updated = await prisma.$transaction(async (tx: any) => {
    await tx.camp.updateMany({
      where: { isActive: true, archivedAt: null },
      data: { isActive: false },
    });
    return tx.camp.update({
      where: { id: campId },
      data: { isActive: true },
    });
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CAMP_ACTIVATED',
    entity: 'camp',
    entityId: campId,
    after: { isActive: true },
    ip,
    userAgent,
  });

  return updated;
}

export async function listCampRegistrations(
  campId: number,
  filters: {
    attendanceStatus?: string;
    movedToFollowup?: string;
    telecallerId?: number;
    search?: string;
  },
  user: UserContext
) {
  const camp = await prisma.camp.findFirst({
    where: { id: campId, archivedAt: null },
    include: { branch: { select: { id: true, name: true } } },
  });
  if (!camp) {
    const err: any = new Error('Camp not found');
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const where: any = { campId };

  // Scope telecallers with 'own' lead scope to their own registered leads
  const leadScope = getEffectiveScope(user, Permissions.LEAD_VIEW);
  if (leadScope === 'own') {
    where.OR = [{ telecallerId: user.id }, { lead: { ownerId: user.id } }];
  } else if (filters.telecallerId) {
    where.telecallerId = filters.telecallerId;
  }

  if (filters.attendanceStatus && filters.attendanceStatus !== 'all') {
    where.attendanceStatus = filters.attendanceStatus;
  }
  if (filters.movedToFollowup === 'true') {
    where.movedToFollowup = true;
  } else if (filters.movedToFollowup === 'false') {
    where.movedToFollowup = false;
  }

  if (filters.search && filters.search.trim()) {
    const s = filters.search.trim();
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { lead: { name: { contains: s } } },
          { lead: { mobileNorm: { contains: s } } },
          { lead: { mobile: { contains: s } } },
          { telecaller: { name: { contains: s } } },
        ],
      },
    ];
  }

  const registrations = await prisma.campRegistration.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }],
    include: {
      telecaller: { select: { id: true, name: true } },
      lead: {
        select: {
          id: true,
          name: true,
          mobile: true,
          mobileNorm: true,
          age: true,
          location: true,
          concern: true,
          priority: true,
          status: true,
          ownerId: true,
          owner: { select: { id: true, name: true } },
          department: { select: { id: true, labelEn: true } },
          source: { select: { id: true, code: true, labelEn: true } },
        },
      },
    },
  });

  const formatted = registrations.map((r: any) => ({
    ...r,
    lead: r.lead
      ? {
          ...r.lead,
          mobile: user.maskPhone ? maskPhoneNumber(r.lead.mobileNorm) : r.lead.mobile,
          mobileNorm: user.maskPhone ? maskPhoneNumber(r.lead.mobileNorm) : r.lead.mobileNorm,
        }
      : null,
  }));

  return {
    camp,
    registrations: formatted,
  };
}

export async function registerLeadInCamp(campId: number, leadId: number, user: UserContext) {
  const [camp, lead] = await Promise.all([
    prisma.camp.findFirst({ where: { id: campId, archivedAt: null } }),
    prisma.lead.findFirst({ where: { id: leadId, archivedAt: null } }),
  ]);

  if (!camp) {
    const err: any = new Error('Camp not found');
    err.statusCode = 404;
    throw err;
  }
  if (!lead) {
    const err: any = new Error('Lead not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.campRegistration.upsert({
    where: { campId_leadId: { campId, leadId } },
    create: {
      campId,
      leadId,
      telecallerId: lead.ownerId ?? user.id,
      attendanceStatus: 'registered',
    },
    update: {},
  });
}

export async function updateCampAttendance(
  registrationId: number,
  attendanceStatus: 'registered' | 'attended' | 'absent',
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const reg = await prisma.campRegistration.findUnique({
    where: { id: registrationId },
    include: { camp: true, lead: true },
  });
  if (!reg) {
    const err: any = new Error('Camp registration not found');
    err.statusCode = 404;
    throw err;
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx: any) => {
    const u = await tx.campRegistration.update({
      where: { id: registrationId },
      data: {
        attendanceStatus,
        attendedAt: attendanceStatus === 'attended' ? now : null,
        updatedAt: now,
      },
    });

    await tx.interaction.create({
      data: {
        leadId: reg.leadId,
        userId: user.id,
        type: 'note',
        note: `Camp "${reg.camp.name}" attendance marked as ${attendanceStatus.toUpperCase()}.`,
        occurredAt: now,
      },
    });

    return u;
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CAMP_ATTENDANCE_UPDATED',
    entity: 'camp_registration',
    entityId: registrationId,
    after: { attendanceStatus },
    ip,
    userAgent,
  });

  return updated;
}

export async function moveCampAttendeeToFollowup(
  registrationId: number,
  input: { dueAt?: string; priority?: 'hot' | 'warm' | 'cold'; outcomeId?: number | null; note?: string },
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const reg = await prisma.campRegistration.findUnique({
    where: { id: registrationId },
    include: { camp: true, lead: true },
  });
  if (!reg) {
    const err: any = new Error('Camp registration not found');
    err.statusCode = 404;
    throw err;
  }

  const now = new Date();
  const dueAt = input.dueAt ? new Date(input.dueAt) : new Date(now.getTime() + 60 * 60 * 1000);
  const taskOwnerId = reg.telecallerId ?? reg.lead.ownerId ?? user.id;
  const priority = input.priority || (reg.lead.priority as 'hot' | 'warm' | 'cold') || 'hot';

  const result = await prisma.$transaction(async (tx: any) => {
    const task = await tx.task.create({
      data: {
        type: 'call',
        title: `Camp Follow-up (${reg.camp.name}): ${reg.lead.name}`,
        dueAt,
        priority,
        ownerId: taskOwnerId,
        leadId: reg.leadId,
        cadenceKey: 'camp.followup',
        status: 'open',
      },
    });

    await tx.lead.update({
      where: { id: reg.leadId },
      data: {
        priority,
        status: reg.lead.status === 'new' ? 'in_followup' : reg.lead.status,
        updatedAt: now,
      },
    });

    const updatedReg = await tx.campRegistration.update({
      where: { id: registrationId },
      data: {
        movedToFollowup: true,
        movedToFollowupAt: now,
        followupTaskId: task.id,
        notes: input.note?.trim() || reg.notes,
        updatedAt: now,
      },
    });

    await tx.interaction.create({
      data: {
        leadId: reg.leadId,
        userId: user.id,
        type: input.outcomeId ? 'call' : 'note',
        outcomeId: input.outcomeId || null,
        note: `Moved from Camp "${reg.camp.name}" to Follow-up for further treatment.${input.note?.trim() ? ` Note: ${input.note.trim()}` : ''}`,
        occurredAt: now,
      },
    });

    return { registration: updatedReg, task };
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CAMP_MOVED_TO_FOLLOWUP',
    entity: 'camp_registration',
    entityId: registrationId,
    after: { taskId: result.task.id, taskOwnerId, dueAt },
    ip,
    userAgent,
  });

  return result;
}

export async function getUnlinkedCampLeadsCount(user: UserContext): Promise<number> {
  const campSource = await prisma.source.findFirst({
    where: { code: 'CAMP_EVENT' },
    select: { id: true },
  });
  if (!campSource) return 0;

  const where: any = {
    sourceId: campSource.id,
    archivedAt: null,
    campRegistrations: { none: {} },
  };
  const roleCode = String(user.roleCode || '').toLowerCase();
  if (!['owner', 'admin', 'super_admin'].includes(roleCode) && user.branchIds?.length) {
    where.branchId = { in: user.branchIds };
  }

  return prisma.lead.count({ where });
}

export async function importExistingCampLeads(
  campId: number,
  options: { onlyUnlinked?: boolean; fromDate?: string; toDate?: string },
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const camp = await prisma.camp.findFirst({ where: { id: campId, archivedAt: null } });
  if (!camp) {
    const err: any = new Error('Camp not found');
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const campSource = await prisma.source.findFirst({
    where: { code: 'CAMP_EVENT' },
    select: { id: true },
  });
  if (!campSource) {
    return { importedCount: 0, totalMatched: 0 };
  }

  const onlyUnlinked = options.onlyUnlinked !== false;
  const where: any = {
    sourceId: campSource.id,
    archivedAt: null,
    campRegistrations: onlyUnlinked ? { none: {} } : { none: { campId } },
  };

  const roleCode = String(user.roleCode || '').toLowerCase();
  if (!['owner', 'admin', 'super_admin'].includes(roleCode) && user.branchIds?.length) {
    where.branchId = { in: user.branchIds };
  }

  if (options.fromDate || options.toDate) {
    where.createdAt = {};
    if (options.fromDate) {
      where.createdAt.gte = new Date(`${options.fromDate}T00:00:00.000Z`);
    }
    if (options.toDate) {
      where.createdAt.lte = new Date(`${options.toDate}T23:59:59.999Z`);
    }
  }

  const leads = await prisma.lead.findMany({
    where,
    select: { id: true, ownerId: true },
  });

  if (leads.length === 0) {
    return { importedCount: 0, totalMatched: 0 };
  }

  const created = await prisma.campRegistration.createMany({
    data: leads.map((l: any) => ({
      campId,
      leadId: l.id,
      telecallerId: l.ownerId ?? user.id,
      attendanceStatus: 'registered',
    })),
    skipDuplicates: true,
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CAMP_LEADS_IMPORTED',
    entity: 'camp',
    entityId: campId,
    after: { importedCount: created.count, totalMatched: leads.length, onlyUnlinked },
    ip,
    userAgent,
  });

  return { importedCount: created.count, totalMatched: leads.length };
}


