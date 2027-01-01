import { prisma } from '../../database/client';
import { dayRangeInTz } from '../../utils/date';
import { assertNoTimeOverlap, resolveTimeWindowMinutes } from './schedule-conflict.service';
import {
  round2,
  CreateTherapySessionInput,
  UpdateTherapySessionStatusInput,
  RecordTherapyPaymentInput,
  UpsertTherapyCatalogInput,
  UpsertTreatmentPackageInput,
} from '@hospital-crm/shared';
import { createInvoice } from '../finance/invoice.service';
import { getUserBranchWhere, UserContext } from '../rbac/scope';

async function generateSessionNumber(tx: any): Promise<string> {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `THP-${ym}-`;
  const last = await tx.therapySession.findFirst({
    where: { sessionNumber: { startsWith: prefix } },
    orderBy: { id: 'desc' },
    select: { sessionNumber: true },
  });
  let nextSeq = 1;
  if (last?.sessionNumber) {
    const parts = last.sessionNumber.split('-');
    const parsed = parseInt(parts[parts.length - 1] || '0', 10);
    if (!isNaN(parsed)) nextSeq = parsed + 1;
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

export async function listTherapySessions(
  filters: {
    date?: string;
    executionStatus?: string;
    paymentStatus?: string;
    therapyId?: number;
    therapistId?: number;
    branchId?: number;
    category?: 'therapy' | 'physiotherapy';
    search?: string;
  },
  user?: UserContext
) {
  const where: any = {};

  const branchWhere = user ? getUserBranchWhere(user, filters.branchId) : filters.branchId;
  if (branchWhere !== undefined) where.branchId = branchWhere;
  if (filters.therapyId) where.therapyId = Number(filters.therapyId);
  if (filters.therapistId) where.therapistId = Number(filters.therapistId);
  if (filters.category) where.therapy = { category: filters.category };
  if (filters.paymentStatus && filters.paymentStatus !== 'all') {
    where.paymentStatus = filters.paymentStatus;
  }

  if (filters.date) {
    const { start, end } = dayRangeInTz(filters.date);
    where.scheduledDate = { gte: start, lte: end };
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { sessionNumber: { contains: q } },
      { patient: { name: { contains: q } } },
      { patient: { patientCode: { contains: q } } },
      { therapy: { labelEn: { contains: q } } },
    ];
  }

  const allForCounters = await prisma.therapySession.findMany({
    where,
    select: { executionStatus: true, paymentStatus: true },
  });

  const counters = {
    all: allForCounters.length,
    queued: 0,
    in_progress: 0,
    completed: 0,
    missed: 0,
    unpaid: 0,
  };
  for (const row of allForCounters) {
    if (row.executionStatus === 'queued') counters.queued++;
    else if (row.executionStatus === 'in_progress') counters.in_progress++;
    else if (row.executionStatus === 'completed') counters.completed++;
    else if (row.executionStatus === 'missed') counters.missed++;
    if (row.paymentStatus === 'pending' && row.executionStatus !== 'cancelled') counters.unpaid++;
  }

  const queryWhere = { ...where };
  if (filters.executionStatus && filters.executionStatus !== 'all') {
    if (filters.executionStatus === 'unpaid') {
      queryWhere.paymentStatus = 'pending';
      queryWhere.executionStatus = { not: 'cancelled' };
    } else {
      queryWhere.executionStatus = filters.executionStatus;
    }
  }

  const sessions = await prisma.therapySession.findMany({
    where: queryWhere,
    orderBy: [{ scheduledDate: 'asc' }, { id: 'desc' }],
    take: 200,
    include: {
      patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
      case: { select: { id: true, stage: true } },
      therapy: { select: { id: true, code: true, labelEn: true, price: true, durationMinutes: true, gstRate: true, sacCode: true } },
      therapist: { select: { id: true, name: true } },
      room: { select: { id: true, roomNumber: true, floor: true } },
      branch: { select: { id: true, name: true } },
    },
  });

  return { data: sessions, counters };
}

export async function createTherapySession(input: CreateTherapySessionInput, user: any) {
  return prisma.$transaction(async (tx) => {
    const therapy = await tx.therapy.findUnique({ where: { id: input.therapyId } });
    if (!therapy) {
      const err: any = new Error('Therapy not found');
      err.statusCode = 404;
      throw err;
    }

    const patient = await tx.patient.findUnique({ where: { id: input.patientId } });
    if (!patient) {
      const err: any = new Error('Patient not found');
      err.statusCode = 404;
      throw err;
    }

    const branchId = input.branchId || patient.branchId || user.branchId || user.branchIds?.[0];
    const scheduledDate = input.scheduledDate ? new Date(input.scheduledDate) : new Date();
    const durationMinutes = therapy.durationMinutes || 60;

    await assertNoTimeOverlap(tx, {
      patientId: input.patientId,
      therapistId: input.therapistId || null,
      roomId: input.roomId || null,
      scheduledDate,
      durationMinutes,
    });

    const sessionNumber = await generateSessionNumber(tx);
    const billingAmount = input.billingAmount !== undefined ? round2(input.billingAmount) : round2(Number(therapy.price || 0));

    return tx.therapySession.create({
      data: {
        sessionNumber,
        branchId,
        patientId: input.patientId,
        caseId: input.caseId || null,
        therapyId: input.therapyId,
        therapistId: input.therapistId || null,
        roomId: input.roomId || null,
        scheduledDate,
        durationMinutes,
        executionStatus: 'queued',
        billingAmount,
        gstRate: therapy.gstRate || 0,
        sacCode: therapy.sacCode || '999311',
        paymentStatus: 'pending',
        notes: input.notes || null,
        createdById: user.id,
      },
      include: {
        patient: { select: { id: true, name: true, patientCode: true } },
        therapy: { select: { id: true, labelEn: true } },
        therapist: { select: { id: true, name: true } },
      },
    });
  });
}

export async function updateTherapySessionStatus(id: number, input: UpdateTherapySessionStatusInput) {
  const existing = await prisma.therapySession.findUnique({ where: { id } });
  if (!existing) {
    const err: any = new Error('Therapy session not found');
    err.statusCode = 404;
    throw err;
  }

  const data: any = {};
  if (input.therapistId !== undefined) data.therapistId = input.therapistId;
  if (input.roomId !== undefined) data.roomId = input.roomId;
  if (input.therapistNotes !== undefined) data.therapistNotes = input.therapistNotes;

  if (
    (input.therapistId !== undefined || input.roomId !== undefined) &&
    ['queued', 'in_progress'].includes(existing.executionStatus)
  ) {
    await assertNoTimeOverlap(prisma, {
      patientId: existing.patientId,
      therapistId: input.therapistId !== undefined ? input.therapistId : existing.therapistId,
      roomId: input.roomId !== undefined ? input.roomId : existing.roomId,
      scheduledDate: existing.scheduledDate,
      durationMinutes: existing.durationMinutes,
      excludeSessionId: id,
    });
  }

  if (input.executionStatus) {
    data.executionStatus = input.executionStatus;
    if (input.executionStatus === 'in_progress' && !existing.startedAt) {
      data.startedAt = new Date();
    }
    if (input.executionStatus === 'completed') {
      if (!existing.startedAt) data.startedAt = new Date();
      data.completedAt = new Date();
    }
  }

  return prisma.therapySession.update({
    where: { id },
    data,
  });
}

export async function recordTherapyPaymentOrInvoice(
  id: number,
  input: RecordTherapyPaymentInput,
  user: any
) {
  const session = await prisma.therapySession.findUnique({
    where: { id },
    include: {
      patient: true,
      therapy: true,
    },
  });
  if (!session) {
    const err: any = new Error('Therapy session not found');
    err.statusCode = 404;
    throw err;
  }

  let invoiceId = session.invoiceId;
  if (input.generateInvoice && !invoiceId) {
    const invoice = await createInvoice(
      {
        invoiceType: 'manual',
        status: 'issued',
        branchId: session.branchId,
        patientId: session.patientId,
        caseId: session.caseId,
        partyName: session.patient.name,
        partyPhone: session.patient.mobileNorm,
        discountAmount: 0,
        isInterState: false,
        notes: `Therapy Session ${session.sessionNumber}`,
        items: [
          {
            description: `${session.therapy.labelEn} (${session.durationMinutes} mins) — ${session.sessionNumber}`,
            hsnSac: session.sacCode || '999311',
            quantity: 1,
            unitPrice: Number(session.billingAmount || 0),
            discount: 0,
            gstRate: Number(session.gstRate || 0),
            taxInclusive: true,
          },
        ],
        initialPayment:
          Number(session.billingAmount || 0) > 0
            ? {
                amount: Number(session.billingAmount),
                paymentMethod: input.paymentMethod,
                notes: `Collected at Therapy Desk (${session.sessionNumber})`,
              }
            : null,
      },
      user
    );
    invoiceId = invoice.id;
  }

  const updated = await prisma.therapySession.update({
    where: { id },
    data: {
      paymentStatus: 'paid',
      paymentMethod: input.paymentMethod,
      ...(invoiceId ? { invoiceId } : {}),
    },
  });

  return updated;
}

export async function listTherapyCatalog(includeInactive = false, category?: 'therapy' | 'physiotherapy') {
  return prisma.therapy.findMany({
    where: {
      ...(includeInactive ? {} : { active: true }),
      ...(category ? { category } : {}),
    },
    orderBy: [{ sort: 'asc' }, { labelEn: 'asc' }],
    include: { _count: { select: { sessions: true } } },
  });
}

export async function createTherapyCatalogItem(input: UpsertTherapyCatalogInput) {
  const labelEn = input.labelEn.trim();
  const code =
    input.code?.trim().toUpperCase() ||
    labelEn
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '') ||
    `THP_${Date.now()}`;

  return prisma.therapy.create({
    data: {
      code,
      category: input.category || 'therapy',
      labelEn,
      labelMl: input.labelMl?.trim() || labelEn,
      price: round2(Number(input.price || 0)),
      durationMinutes: input.durationMinutes || 60,
      gstRate: round2(Number(input.gstRate || 0)),
      sacCode: input.sacCode?.trim() || '999311',
      description: input.description?.trim() || null,
      active: input.active ?? true,
      sort: input.sort ?? 0,
    },
  });
}

export async function updateTherapyCatalogItem(id: number, input: Partial<UpsertTherapyCatalogInput>) {
  const existing = await prisma.therapy.findUnique({ where: { id } });
  if (!existing) {
    const err: any = new Error('Therapy not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.therapy.update({
    where: { id },
    data: {
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.labelEn !== undefined ? { labelEn: input.labelEn.trim() } : {}),
      ...(input.labelMl !== undefined ? { labelMl: input.labelMl.trim() } : {}),
      ...(input.price !== undefined ? { price: round2(Number(input.price)) } : {}),
      ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
      ...(input.gstRate !== undefined ? { gstRate: round2(Number(input.gstRate)) } : {}),
      ...(input.sacCode !== undefined ? { sacCode: input.sacCode?.trim() || null } : {}),
      ...(input.description !== undefined ? { description: input.description?.trim() || null } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
      ...(input.sort !== undefined ? { sort: input.sort } : {}),
    },
  });
}

// ==================== TREATMENT PACKAGES ====================

export async function listTreatmentPackages(includeInactive = false) {
  return prisma.treatmentPackage.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: [{ name: 'asc' }],
    include: { items: { orderBy: { id: 'asc' } } },
  });
}

export async function createTreatmentPackage(input: UpsertTreatmentPackageInput) {
  const name = input.name.trim();
  const code =
    input.code?.trim().toUpperCase() ||
    name
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '') ||
    `PKG_${Date.now()}`;

  const items = (input.items || []).map((it) => ({
    description: it.description.trim(),
    hsnSac: it.hsnSac?.trim() || input.sacCode || '999311',
    quantity: Math.max(1, Number(it.quantity) || 1),
    unitPrice: round2(Number(it.unitPrice) || 0),
    gstRate: round2(Number(it.gstRate) || 0),
    taxInclusive: it.taxInclusive ?? input.taxInclusive ?? true,
  }));

  const computedTotal =
    items.length > 0
      ? round2(items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0))
      : round2(Number(input.totalPrice || 0));

  return prisma.treatmentPackage.create({
    data: {
      code,
      name,
      description: input.description?.trim() || null,
      durationDays: input.durationDays || 1,
      sacCode: input.sacCode?.trim() || '999311',
      gstRate: round2(Number(input.gstRate || 0)),
      taxInclusive: input.taxInclusive ?? true,
      totalPrice: input.totalPrice !== undefined ? round2(Number(input.totalPrice)) : computedTotal,
      isActive: input.isActive ?? true,
      items: items.length > 0 ? { create: items } : undefined,
    },
    include: { items: { orderBy: { id: 'asc' } } },
  });
}

export async function updateTreatmentPackage(id: number, input: Partial<UpsertTreatmentPackageInput>) {
  const existing = await prisma.treatmentPackage.findUnique({ where: { id }, include: { items: true } });
  if (!existing) {
    const err: any = new Error('Treatment package not found');
    err.statusCode = 404;
    throw err;
  }

  const hasItems = input.items !== undefined;
  const items = (input.items || []).map((it) => ({
    description: it.description.trim(),
    hsnSac: it.hsnSac?.trim() || input.sacCode || existing.sacCode || '999311',
    quantity: Math.max(1, Number(it.quantity) || 1),
    unitPrice: round2(Number(it.unitPrice) || 0),
    gstRate: round2(Number(it.gstRate) || 0),
    taxInclusive: it.taxInclusive ?? input.taxInclusive ?? existing.taxInclusive,
  }));

  const computedTotal =
    hasItems && items.length > 0
      ? round2(items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0))
      : undefined;

  return prisma.treatmentPackage.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description?.trim() || null } : {}),
      ...(input.durationDays !== undefined ? { durationDays: input.durationDays } : {}),
      ...(input.sacCode !== undefined ? { sacCode: input.sacCode?.trim() || '999311' } : {}),
      ...(input.gstRate !== undefined ? { gstRate: round2(Number(input.gstRate)) } : {}),
      ...(input.taxInclusive !== undefined ? { taxInclusive: input.taxInclusive } : {}),
      ...(input.totalPrice !== undefined
        ? { totalPrice: round2(Number(input.totalPrice)) }
        : computedTotal !== undefined
          ? { totalPrice: computedTotal }
          : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(hasItems
        ? {
            items: {
              deleteMany: {},
              create: items,
            },
          }
        : {}),
    },
    include: { items: { orderBy: { id: 'asc' } } },
  });
}

export async function deleteTreatmentPackage(id: number) {
  const existing = await prisma.treatmentPackage.findUnique({ where: { id } });
  if (!existing) {
    const err: any = new Error('Treatment package not found');
    err.statusCode = 404;
    throw err;
  }
  await prisma.treatmentPackage.delete({ where: { id } });
  return { success: true };
}

// ==================== UNIFIED DAILY TIMETABLE ====================

export async function getDailyTimetable(
  filters: {
    date?: string;
    branchId?: number;
    category?: 'therapy' | 'physiotherapy';
    therapistId?: number;
  },
  user?: UserContext
) {
  const { start: dayStart, end: dayEnd } = dayRangeInTz(filters.date || new Date());

  const branchWhere = user ? getUserBranchWhere(user, filters.branchId) : filters.branchId;

  const sessionWhere: any = {
    scheduledDate: { gte: dayStart, lte: dayEnd },
    executionStatus: { not: 'cancelled' },
  };
  if (branchWhere !== undefined) sessionWhere.branchId = branchWhere;
  if (filters.therapistId) sessionWhere.therapistId = filters.therapistId;
  if (filters.category) sessionWhere.therapy = { category: filters.category };

  const visitWhere: any = {
    scheduledDate: { gte: dayStart, lte: dayEnd },
    status: { notIn: ['cancelled', 'excused'] },
    case: {
      archivedAt: null,
      ...(branchWhere !== undefined ? { branchId: branchWhere } : {}),
    },
  };
  if (filters.therapistId) visitWhere.therapistId = filters.therapistId;

  const [sessions, visits, staffUsers] = await Promise.all([
    prisma.therapySession.findMany({
      where: sessionWhere,
      include: {
        patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
        therapy: { select: { id: true, code: true, labelEn: true, category: true, durationMinutes: true } },
        therapist: { select: { id: true, name: true } },
        room: { select: { id: true, roomNumber: true, floor: true } },
      },
      orderBy: [{ scheduledDate: 'asc' }, { id: 'asc' }],
    }),
    prisma.scheduledVisit.findMany({
      where: visitWhere,
      include: {
        case: {
          select: {
            id: true,
            setting: true,
            branchId: true,
            patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
          },
        },
        therapy: { select: { id: true, code: true, labelEn: true, category: true, durationMinutes: true } },
        schedule: {
          select: {
            id: true,
            setting: true,
            durationMinutes: true,
            therapy: { select: { id: true, code: true, labelEn: true, category: true, durationMinutes: true } },
          },
        },
        therapist: { select: { id: true, name: true } },
        therapists: {
          include: {
            therapist: { select: { id: true, name: true } },
          },
        },
        room: { select: { id: true, roomNumber: true, floor: true } },
      },
      orderBy: [{ windowStart: 'asc' }, { id: 'asc' }],
    }),
    prisma.user.findMany({
      where: {
        status: 'active',
        archivedAt: null,
        ...(filters.branchId ? { userBranches: { some: { branchId: filters.branchId } } } : {}),
      },
      select: { id: true, name: true, role: { select: { code: true, name: true } } },
      orderBy: { name: 'asc' },
    }),
  ]);

  const entries: any[] = [];

  for (const s of sessions) {
    const win = resolveTimeWindowMinutes(new Date(s.scheduledDate), s.durationMinutes || s.therapy?.durationMinutes || 60);
    entries.push({
      uid: `session-${s.id}`,
      source: 'on_demand' as const,
      id: s.id,
      sessionNumber: s.sessionNumber,
      caseId: s.caseId,
      setting: 'opd',
      patientId: s.patientId,
      patientName: s.patient?.name || 'Patient',
      patientCode: s.patient?.patientCode || '',
      therapyId: s.therapyId,
      therapyName: s.therapy?.labelEn || 'Therapy',
      category: s.therapy?.category || 'therapy',
      isSwitched: false,
      switchReason: null,
      therapistId: s.therapistId,
      therapistName: s.therapist?.name || null,
      roomId: s.roomId,
      roomLabel: s.room ? `Room ${s.room.roomNumber}` : null,
      startTime: win.startLabel,
      endTime: win.endLabel,
      startMin: win.startMin,
      status: s.executionStatus,
    });
  }

  for (const v of visits) {
    const effectiveTherapy = v.therapy || v.schedule?.therapy;
    const category = effectiveTherapy?.category || 'therapy';
    if (filters.category && category !== filters.category) continue;

    const win = resolveTimeWindowMinutes(
      new Date(v.scheduledDate),
      v.schedule?.durationMinutes || effectiveTherapy?.durationMinutes || 60,
      v.windowStart,
      v.windowEnd
    );
    const coList = (v.therapists || []).map((t: any) => t.therapist).filter(Boolean);
    const mergedMap = new Map<number, { id: number; name: string }>();
    if (v.therapist) mergedMap.set(v.therapist.id, v.therapist);
    for (const ct of coList) mergedMap.set(ct.id, ct);
    const allTherapists = Array.from(mergedMap.values());

    entries.push({
      uid: `visit-${v.id}`,
      source: 'course' as const,
      id: v.id,
      scheduleId: v.scheduleId,
      sessionNo: v.sessionNo,
      caseId: v.caseId,
      setting: v.case?.setting || v.schedule?.setting || 'opd',
      patientId: v.case?.patient?.id,
      patientName: v.case?.patient?.name || 'Patient',
      patientCode: v.case?.patient?.patientCode || '',
      therapyId: effectiveTherapy?.id || null,
      therapyName: effectiveTherapy?.labelEn || 'Scheduled Therapy',
      category,
      isSwitched: Boolean(v.therapyId && v.therapyId !== v.schedule?.therapy?.id),
      switchReason: v.therapyChangedReason || null,
      therapistId: v.therapistId,
      therapistName: allTherapists.length > 0 ? allTherapists.map((t) => t.name).join(', ') : null,
      therapists: allTherapists,
      therapistIds: allTherapists.map((t) => t.id),
      roomId: v.roomId,
      roomLabel: v.room ? `Room ${v.room.roomNumber}` : null,
      startTime: win.startLabel,
      endTime: win.endLabel,
      startMin: win.startMin,
      status: v.status,
    });
  }

  entries.sort((a, b) => a.startMin - b.startMin || a.id - b.id);

  return {
    date: dayStart.toISOString().slice(0, 10),
    entries,
    staff: staffUsers,
  };
}

