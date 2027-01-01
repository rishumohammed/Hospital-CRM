import { prisma } from '../../database/client';
import { UserContext, scopeWhere, getEffectiveScope, getUserBranchWhere } from '../rbac/scope';
import { Permissions, LeadStatuses, maskPhoneNumber, round2 } from '@hospital-crm/shared';
import { toZonedTime, fromZonedTime } from 'date-fns-tz';
import { startOfDay, endOfDay, format } from 'date-fns';
import { APP_TIMEZONE, parseBoundaryInTz } from '../../utils/date';

const TIMEZONE = APP_TIMEZONE;

export interface BusinessReportDateParams {
  startDate?: string;
  endDate?: string;
  branchId?: number;
  userId?: number;
  doctorId?: number;
  therapyId?: number;
  status?: string;
  risk?: string;
  page?: number;
  pageSize?: number;
}

/**
 * Resolves safe start & end timestamps in Asia/Kolkata timezone
 */
export function resolveDateBoundaries(startDate?: string, endDate?: string) {
  const now = new Date();
  const zonedNow = toZonedTime(now, TIMEZONE);

  let start: Date;
  let end: Date;

  if (startDate && endDate) {
    start = parseBoundaryInTz(startDate, false, TIMEZONE);
    end = parseBoundaryInTz(endDate, true, TIMEZONE);
  } else if (startDate && !endDate) {
    start = parseBoundaryInTz(startDate, false, TIMEZONE);
    end = parseBoundaryInTz(startDate, true, TIMEZONE);
  } else {
    const year = zonedNow.getFullYear();
    const month = zonedNow.getMonth();
    const monthStart = new Date(year, month, 1, 0, 0, 0, 0);
    const monthEnd = new Date(year, month + 1, 0, 23, 59, 59, 999);
    start = fromZonedTime(monthStart, TIMEZONE);
    end = fromZonedTime(monthEnd, TIMEZONE);
  }

  return { start, end };
}

/**
 * 1. EXECUTIVE DAY-BOOK & MIS REPORT
 */
export async function getExecutiveDayBookReport(
  params: BusinessReportDateParams,
  user: UserContext
) {
  const { start, end } = resolveDateBoundaries(params.startDate, params.endDate);
  const branchFilter = params.branchId ? { branchId: params.branchId } : {};

  const leadScope = scopeWhere(user, 'lead', Permissions.REPORT_VIEW);
  const caseScope = scopeWhere(user, 'case', Permissions.REPORT_VIEW);

  const [leads, calls, appointments, cases, orders, labs] = await Promise.all([
    prisma.lead.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        archivedAt: null,
        ...leadScope,
        ...branchFilter,
      },
      select: { id: true, createdAt: true, leadType: true, status: true },
    }),
    prisma.interaction.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        type: { in: ['call', 'aftercare_call'] },
        archivedAt: null,
        ...(params.branchId ? { lead: { branchId: params.branchId } } : {}),
      },
      select: { id: true, createdAt: true, leadId: true },
    }),
    prisma.appointment.findMany({
      where: {
        startsAt: { gte: start, lte: end },
        ...branchFilter,
      },
      select: { id: true, startsAt: true, status: true, doctorName: true },
    }),
    prisma.case.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        archivedAt: null,
        ...caseScope,
        ...branchFilter,
      },
      select: {
        id: true,
        createdAt: true,
        stage: true,
        depositAmount: true,
        estimatedAmount: true,
        advisedAdmission: true,
      },
    }),
    prisma.order.findMany({
      where: {
        createdAt: { gte: start, lte: end },
      },
      select: { id: true, createdAt: true, totalAmount: true, status: true },
    }),
    prisma.labInvestigation.findMany({
      where: {
        createdAt: { gte: start, lte: end },
      },
      select: { id: true, createdAt: true, billingAmount: true, paymentStatus: true },
    }),
  ]);

  const dayMap: Record<string, {
    date: string;
    formattedDate: string;
    newLeads: number;
    clinicalLeads: number;
    productLeads: number;
    callsMade: number;
    consultationsBooked: number;
    consultationsAttended: number;
    admissions: number;
    treatmentsStarted: number;
    productOrders: number;
    productRevenue: number;
    labOrders: number;
    labRevenue: number;
    depositsCollected: number;
    totalCollections: number;
  }> = {};

  const curr = new Date(start);
  while (curr <= end) {
    const zoned = toZonedTime(curr, TIMEZONE);
    const dateKey = format(zoned, 'yyyy-MM-dd');
    if (!dayMap[dateKey]) {
      dayMap[dateKey] = {
        date: dateKey,
        formattedDate: format(zoned, 'dd MMM yyyy (EEE)'),
        newLeads: 0,
        clinicalLeads: 0,
        productLeads: 0,
        callsMade: 0,
        consultationsBooked: 0,
        consultationsAttended: 0,
        admissions: 0,
        treatmentsStarted: 0,
        productOrders: 0,
        productRevenue: 0,
        labOrders: 0,
        labRevenue: 0,
        depositsCollected: 0,
        totalCollections: 0,
      };
    }
    curr.setDate(curr.getDate() + 1);
  }

  for (const l of leads) {
    const key = format(toZonedTime(l.createdAt, TIMEZONE), 'yyyy-MM-dd');
    if (dayMap[key]) {
      dayMap[key].newLeads++;
      if (l.leadType === 'product') dayMap[key].productLeads++;
      else dayMap[key].clinicalLeads++;
    }
  }

  for (const c of calls) {
    const key = format(toZonedTime(c.createdAt, TIMEZONE), 'yyyy-MM-dd');
    if (dayMap[key]) dayMap[key].callsMade++;
  }

  for (const a of appointments) {
    const key = format(toZonedTime(a.startsAt, TIMEZONE), 'yyyy-MM-dd');
    if (dayMap[key]) {
      dayMap[key].consultationsBooked++;
      if (a.status === 'visited') dayMap[key].consultationsAttended++;
    }
  }

  for (const cs of cases) {
    const key = format(toZonedTime(cs.createdAt, TIMEZONE), 'yyyy-MM-dd');
    if (dayMap[key]) {
      if (cs.advisedAdmission) dayMap[key].admissions++;
      if (['plan_accepted', 'in_treatment', 'completed'].includes(cs.stage)) {
        dayMap[key].treatmentsStarted++;
      }
      const dep = Number(cs.depositAmount || 0);
      dayMap[key].depositsCollected += dep;
      dayMap[key].totalCollections += dep;
    }
  }

  for (const o of orders) {
    if (o.status !== 'cancelled') {
      const key = format(toZonedTime(o.createdAt, TIMEZONE), 'yyyy-MM-dd');
      if (dayMap[key]) {
        dayMap[key].productOrders++;
        const amt = Number(o.totalAmount || 0);
        dayMap[key].productRevenue += amt;
        dayMap[key].totalCollections += amt;
      }
    }
  }

  for (const lb of labs) {
    const key = format(toZonedTime(lb.createdAt, TIMEZONE), 'yyyy-MM-dd');
    if (dayMap[key]) {
      dayMap[key].labOrders++;
      const amt = Number(lb.billingAmount || 0);
      dayMap[key].labRevenue += amt;
      dayMap[key].totalCollections += amt;
    }
  }

  const rows = Object.values(dayMap).sort((a, b) => b.date.localeCompare(a.date));

  const totals = rows.reduce(
    (acc, r) => ({
      newLeads: acc.newLeads + r.newLeads,
      clinicalLeads: acc.clinicalLeads + r.clinicalLeads,
      productLeads: acc.productLeads + r.productLeads,
      callsMade: acc.callsMade + r.callsMade,
      consultationsBooked: acc.consultationsBooked + r.consultationsBooked,
      consultationsAttended: acc.consultationsAttended + r.consultationsAttended,
      admissions: acc.admissions + r.admissions,
      treatmentsStarted: acc.treatmentsStarted + r.treatmentsStarted,
      productOrders: acc.productOrders + r.productOrders,
      productRevenue: acc.productRevenue + r.productRevenue,
      labOrders: acc.labOrders + r.labOrders,
      labRevenue: acc.labRevenue + r.labRevenue,
      depositsCollected: acc.depositsCollected + r.depositsCollected,
      totalCollections: acc.totalCollections + r.totalCollections,
    }),
    {
      newLeads: 0,
      clinicalLeads: 0,
      productLeads: 0,
      callsMade: 0,
      consultationsBooked: 0,
      consultationsAttended: 0,
      admissions: 0,
      treatmentsStarted: 0,
      productOrders: 0,
      productRevenue: 0,
      labOrders: 0,
      labRevenue: 0,
      depositsCollected: 0,
      totalCollections: 0,
    }
  );

  return {
    period: {
      startDate: format(toZonedTime(start, TIMEZONE), 'yyyy-MM-dd'),
      endDate: format(toZonedTime(end, TIMEZONE), 'yyyy-MM-dd'),
    },
    totals,
    rows,
  };
}

/**
 * 2. CLINICAL & DOCTOR CONSULTATIONS REPORT
 */
export async function getDoctorConsultationsReport(
  params: BusinessReportDateParams,
  user: UserContext
) {
  const { start, end } = resolveDateBoundaries(params.startDate, params.endDate);
  const branchFilter = params.branchId ? { branchId: params.branchId } : {};

  const appointmentWhere: any = {
    startsAt: { gte: start, lte: end },
    ...branchFilter,
  };

  if (params.status && params.status !== 'all') {
    appointmentWhere.status = params.status;
  }

  const appointments = await prisma.appointment.findMany({
    where: appointmentWhere,
    include: {
      branch: { select: { id: true, name: true } },
      lead: { select: { id: true, name: true, mobileNorm: true, status: true, source: { select: { labelEn: true } } } },
      case: {
        select: {
          id: true,
          stage: true,
          depositAmount: true,
          estimatedAmount: true,
          patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
        },
      },
    },
    orderBy: { startsAt: 'desc' },
  });

  const doctorMap: Record<string, {
    doctorName: string;
    totalScheduled: number;
    attended: number;
    missed: number;
    cancelled: number;
    treatmentsConverted: number;
    showRate: number;
    conversionRate: number;
    totalDeposits: number;
  }> = {};

  for (const a of appointments) {
    const doc = a.doctorName?.trim() || 'General / Unspecified';
    if (!doctorMap[doc]) {
      doctorMap[doc] = {
        doctorName: doc,
        totalScheduled: 0,
        attended: 0,
        missed: 0,
        cancelled: 0,
        treatmentsConverted: 0,
        showRate: 0,
        conversionRate: 0,
        totalDeposits: 0,
      };
    }

    doctorMap[doc].totalScheduled++;
    if (a.status === 'visited') {
      doctorMap[doc].attended++;
      if (a.case && ['plan_accepted', 'in_treatment', 'completed'].includes(a.case.stage)) {
        doctorMap[doc].treatmentsConverted++;
      }
      if (a.case?.depositAmount) {
        doctorMap[doc].totalDeposits += Number(a.case.depositAmount);
      }
    } else if (a.status === 'missed') {
      doctorMap[doc].missed++;
    } else if (a.status === 'cancelled') {
      doctorMap[doc].cancelled++;
    }
  }

  const doctorSummary = Object.values(doctorMap).map((d) => {
    const showRate = d.totalScheduled > 0 ? Number(((d.attended / d.totalScheduled) * 100).toFixed(1)) : 0;
    const conversionRate = d.attended > 0 ? Number(((d.treatmentsConverted / d.attended) * 100).toFixed(1)) : 0;
    return {
      ...d,
      showRate,
      conversionRate,
    };
  });

  doctorSummary.sort((a, b) => b.totalScheduled - a.totalScheduled);

  const totals = doctorSummary.reduce(
    (acc, d) => ({
      totalScheduled: acc.totalScheduled + d.totalScheduled,
      attended: acc.attended + d.attended,
      missed: acc.missed + d.missed,
      cancelled: acc.cancelled + d.cancelled,
      treatmentsConverted: acc.treatmentsConverted + d.treatmentsConverted,
      totalDeposits: acc.totalDeposits + d.totalDeposits,
      showRate: 0,
      conversionRate: 0,
    }),
    {
      totalScheduled: 0,
      attended: 0,
      missed: 0,
      cancelled: 0,
      treatmentsConverted: 0,
      totalDeposits: 0,
      showRate: 0,
      conversionRate: 0,
    }
  );

  if (totals.totalScheduled > 0) {
    totals.showRate = Number(((totals.attended / totals.totalScheduled) * 100).toFixed(1));
  }
  if (totals.attended > 0) {
    totals.conversionRate = Number(((totals.treatmentsConverted / totals.attended) * 100).toFixed(1));
  }

  const detailedAppointments = appointments.map((a) => ({
    id: a.id,
    appointmentDate: format(toZonedTime(a.startsAt, TIMEZONE), 'dd MMM yyyy, hh:mm a'),
    doctorName: a.doctorName,
    branchName: a.branch.name,
    patientName: a.case?.patient?.name || a.lead?.name || 'Walk-in Inquiry',
    patientCode: a.case?.patient?.patientCode || null,
    mobile: a.case?.patient?.mobileNorm || a.lead?.mobileNorm || null,
    source: a.lead?.source?.labelEn || 'Direct',
    status: a.status,
    caseStage: a.case?.stage || null,
    depositAmount: a.case?.depositAmount ? Number(a.case.depositAmount) : 0,
  }));

  return {
    period: {
      startDate: format(toZonedTime(start, TIMEZONE), 'yyyy-MM-dd'),
      endDate: format(toZonedTime(end, TIMEZONE), 'yyyy-MM-dd'),
    },
    totals,
    doctors: doctorSummary,
    appointments: detailedAppointments,
  };
}

/**
 * 3. TELECALLER CALLING & CONVERSION AUDIT REPORT
 */
export async function getTelecallerAuditReport(
  params: BusinessReportDateParams,
  user: UserContext
) {
  const { start, end } = resolveDateBoundaries(params.startDate, params.endDate);

  const isManager = [
    'owner',
    'admin',
    'super_admin',
    'center_head',
    'telecaller_manager',
    'product_manager',
    'auditor',
  ].includes((user.roleCode || '').toLowerCase());

  const effectiveUserId = isManager ? params.userId : user.id;

  let activeActivityUserIds: number[] = [];
  if (!effectiveUserId) {
    const [callUsers, leadUsers, orderUsers] = await Promise.all([
      prisma.interaction.findMany({
        where: {
          type: { in: ['call', 'aftercare_call'] },
          occurredAt: { gte: start, lte: end },
          archivedAt: null,
        },
        select: { userId: true },
        distinct: ['userId'],
      }),
      prisma.lead.findMany({
        where: {
          ownerId: { not: null },
          createdAt: { gte: start, lte: end },
          archivedAt: null,
        },
        select: { ownerId: true },
        distinct: ['ownerId'],
      }),
      prisma.order.findMany({
        where: {
          OR: [
            { createdAt: { gte: start, lte: end } },
            { packedAt: { gte: start, lte: end } },
            { dispatchedAt: { gte: start, lte: end } },
            { deliveredAt: { gte: start, lte: end } },
          ],
        },
        select: { createdById: true, packedById: true, dispatchedById: true, deliveredById: true },
      }),
    ]);

    const idSet = new Set<number>();
    callUsers.forEach((c) => idSet.add(c.userId));
    leadUsers.forEach((l) => {
      if (l.ownerId) idSet.add(l.ownerId);
    });
    orderUsers.forEach((o) => {
      idSet.add(o.createdById);
      if (o.packedById) idSet.add(o.packedById);
      if (o.dispatchedById) idSet.add(o.dispatchedById);
      if (o.deliveredById) idSet.add(o.deliveredById);
    });
    activeActivityUserIds = Array.from(idSet);
  }

  const staff = await prisma.user.findMany({
    where: {
      status: 'active',
      archivedAt: null,
      OR: [
        {
          role: {
            code: {
              in: ['support_telecaller', 'caller', 'counselor', 'product_sales_executive', 'product_caller', 'product_manager', 'receptionist', 'telecaller_manager'],
            },
          },
        },
        ...(activeActivityUserIds.length > 0 ? [{ id: { in: activeActivityUserIds } }] : []),
      ],
      ...(effectiveUserId ? { id: effectiveUserId } : {}),
      ...(params.branchId ? { userBranches: { some: { branchId: params.branchId } } } : {}),
    },
    select: { id: true, name: true, email: true, role: { select: { code: true, name: true } } },
    orderBy: { name: 'asc' },
  });

  const staffRows = await Promise.all(
    staff.map(async (tc) => {
      const logs = await prisma.interaction.findMany({
        where: {
          userId: tc.id,
          occurredAt: { gte: start, lte: end },
          archivedAt: null,
          leadId: { not: null },
          lead: {
            archivedAt: null,
            ...(params.branchId ? { branchId: params.branchId } : {}),
          },
        },
        select: {
          id: true,
          type: true,
          leadId: true,
          lead: { select: { id: true, createdAt: true, leadType: true } },
        },
        orderBy: { occurredAt: 'asc' },
      });

      const calls = logs.filter((l) => l.type === 'call' || l.type === 'aftercare_call');
      const totalCalls = calls.length;
      const uniqueLeadsContacted = new Set(calls.map((c) => c.leadId).filter(Boolean)).size;
      const newCallLeadIds = new Set<number>();

      let clinicTotalCalls = 0;
      let productTotalCalls = 0;
      const clinicUniqueLeadIds = new Set<number>();
      const productUniqueLeadIds = new Set<number>();
      const clinicNewCallLeadIds = new Set<number>();
      const productNewCallLeadIds = new Set<number>();

      for (const c of calls) {
        const lId = c.lead?.id || c.leadId;
        const isProd = c.lead?.leadType === 'product';
        const isFresh = Boolean(lId && c.lead?.createdAt && c.lead.createdAt >= start && c.lead.createdAt <= end);

        if (isFresh && lId) newCallLeadIds.add(lId);

        if (isProd) {
          productTotalCalls++;
          if (lId) productUniqueLeadIds.add(lId);
          if (isFresh && lId) productNewCallLeadIds.add(lId);
        } else {
          clinicTotalCalls++;
          if (lId) clinicUniqueLeadIds.add(lId);
          if (isFresh && lId) clinicNewCallLeadIds.add(lId);
        }
      }

      let clinicFollowUpLogs = 0;
      let productFollowUpLogs = 0;
      const seenFreshLogLeadIds = new Set<number>();
      for (const lg of logs) {
        if (lg.type === 'status_change' || lg.type === 'visit') continue;
        const lId = lg.lead?.id || lg.leadId;
        const isProd = lg.lead?.leadType === 'product';
        const isFresh = Boolean(lId && lg.lead?.createdAt && lg.lead.createdAt >= start && lg.lead.createdAt <= end);
        if (isFresh && lId && !seenFreshLogLeadIds.has(lId)) {
          seenFreshLogLeadIds.add(lId);
          continue;
        }
        if (isProd) productFollowUpLogs++;
        else clinicFollowUpLogs++;
      }

      const newCalls = newCallLeadIds.size;
      const followUpCalls = Math.max(0, totalCalls - newCalls);
      const clinicNewCalls = clinicNewCallLeadIds.size;
      const clinicFollowUpCalls = Math.max(0, clinicTotalCalls - clinicNewCalls);
      const clinicUniqueLeadsContacted = clinicUniqueLeadIds.size;

      const productNewCalls = productNewCallLeadIds.size;
      const productFollowUpCalls = Math.max(0, productTotalCalls - productNewCalls);
      const productUniqueLeadsContacted = productUniqueLeadIds.size;

      const [patientLeads, productLeads] = await Promise.all([
        prisma.lead.count({
          where: {
            ownerId: tc.id,
            createdAt: { gte: start, lte: end },
            archivedAt: null,
            leadType: { not: 'product' },
            ...(params.branchId ? { branchId: params.branchId } : {}),
          },
        }),
        prisma.lead.count({
          where: {
            ownerId: tc.id,
            createdAt: { gte: start, lte: end },
            archivedAt: null,
            leadType: 'product',
            ...(params.branchId ? { branchId: params.branchId } : {}),
          },
        }),
      ]);
      const freshLeads = patientLeads + productLeads;

      const [ordersConfirmed, ordersPacked, dispatchedOrdersList, ordersDelivered] = await Promise.all([
        prisma.order.count({
          where: {
            createdAt: { gte: start, lte: end },
            status: { not: 'cancelled' },
            OR: [
              { lead: { ownerId: tc.id } },
              { AND: [{ OR: [{ leadId: null }, { lead: { ownerId: null } }] }, { createdById: tc.id }] },
            ],
          },
        }),
        prisma.order.count({
          where: {
            packedById: tc.id,
            packedAt: { gte: start, lte: end },
            status: { not: 'cancelled' },
          },
        }),
        prisma.order.findMany({
          where: {
            dispatchedById: tc.id,
            dispatchedAt: { gte: start, lte: end },
            status: { not: 'cancelled' },
          },
          select: { createdAt: true, dispatchedAt: true },
        }),
        prisma.order.count({
          where: {
            deliveredById: tc.id,
            deliveredAt: { gte: start, lte: end },
            status: 'delivered',
          },
        }),
      ]);

      const ordersDispatched = dispatchedOrdersList.length;
      let dispatchHoursSum = 0;
      for (const dOrd of dispatchedOrdersList) {
        if (dOrd.dispatchedAt && dOrd.createdAt) {
          dispatchHoursSum += Math.max(0, (dOrd.dispatchedAt.getTime() - dOrd.createdAt.getTime()) / 3600000);
        }
      }
      const avgDispatchHours = ordersDispatched > 0 ? Number((dispatchHoursSum / ordersDispatched).toFixed(1)) : null;

      const [clinicCallbacksDue, clinicCallbacksDone, productCallbacksDue, productCallbacksDone] = await Promise.all([
        prisma.task.count({
          where: {
            ownerId: tc.id,
            dueAt: { gte: start, lte: end },
            NOT: { title: { startsWith: 'Inquiry Call:' } },
            OR: [{ leadId: null }, { lead: { leadType: { not: 'product' } } }],
          },
        }),
        prisma.task.count({
          where: {
            ownerId: tc.id,
            completedAt: { gte: start, lte: end },
            status: 'done',
            NOT: { title: { startsWith: 'Inquiry Call:' } },
            OR: [{ leadId: null }, { lead: { leadType: { not: 'product' } } }],
          },
        }),
        prisma.task.count({
          where: {
            ownerId: tc.id,
            dueAt: { gte: start, lte: end },
            NOT: { title: { startsWith: 'Inquiry Call:' } },
            lead: { leadType: 'product' },
          },
        }),
        prisma.task.count({
          where: {
            ownerId: tc.id,
            completedAt: { gte: start, lte: end },
            status: 'done',
            NOT: { title: { startsWith: 'Inquiry Call:' } },
            lead: { leadType: 'product' },
          },
        }),
      ]);
      const callbacksDue = clinicCallbacksDue + productCallbacksDue;
      const callbacksDone = clinicCallbacksDone + productCallbacksDone;

      const [visitedCasesPeriod, visitedApptsPeriod, pendingAppointmentsPeriod, bookedLeadsPeriod, convertedClinicalLeadsPeriod] = await Promise.all([
        prisma.case.count({
          where: {
            archivedAt: null,
            OR: [
              { lead: { ownerId: tc.id } },
              { AND: [{ OR: [{ leadId: null }, { lead: { ownerId: null } }] }, { ownerId: tc.id }] },
            ],
            AND: [
              {
                OR: [
                  { consultationCompletedAt: { gte: start, lte: end } },
                  {
                    consultationCompletedAt: null,
                    createdAt: { gte: start, lte: end },
                    stage: { in: ['visited', 'plan_given', 'counseling_estimate', 'plan_accepted', 'in_treatment', 'aftercare_follow_up', 'completed'] },
                  },
                ],
              },
            ],
            ...(params.branchId ? { branchId: params.branchId } : {}),
          },
        }),
        prisma.appointment.count({
          where: {
            status: 'visited',
            startsAt: { gte: start, lte: end },
            caseId: null,
            OR: [
              { lead: { ownerId: tc.id } },
              { AND: [{ OR: [{ leadId: null }, { lead: { ownerId: null } }] }, { createdBy: tc.id }] },
            ],
            ...(params.branchId ? { branchId: params.branchId } : {}),
          },
        }),
        prisma.appointment.count({
          where: {
            createdAt: { gte: start, lte: end },
            status: { not: 'cancelled' },
            OR: [
              { lead: { ownerId: tc.id } },
              { AND: [{ OR: [{ leadId: null }, { lead: { ownerId: null } }] }, { createdBy: tc.id }] },
            ],
            ...(params.branchId ? { branchId: params.branchId } : {}),
          },
        }),
        prisma.lead.count({
          where: {
            ownerId: tc.id,
            createdAt: { gte: start, lte: end },
            status: 'appointment_booked',
            archivedAt: null,
            leadType: { not: 'product' },
            ...(params.branchId ? { branchId: params.branchId } : {}),
          },
        }),
        prisma.lead.count({
          where: {
            ownerId: tc.id,
            createdAt: { gte: start, lte: end },
            status: 'converted',
            archivedAt: null,
            leadType: { not: 'product' },
            ...(params.branchId ? { branchId: params.branchId } : {}),
          },
        }),
      ]);

      const patientsVisited = Math.max(convertedClinicalLeadsPeriod, visitedCasesPeriod + visitedApptsPeriod);
      const appointmentsBooked = pendingAppointmentsPeriod;

      const effectivePatientLeads = patientLeads;
      const effectiveProductLeads = productLeads;
      const effectiveLeads = freshLeads;
      const callbackCompliance: number | null = callbacksDue > 0 ? Math.min(100, Number(((callbacksDone / callbacksDue) * 100).toFixed(1))) : null;
      const clinicCallbackCompliance: number | null = clinicCallbacksDue > 0 ? Math.min(100, Number(((clinicCallbacksDone / clinicCallbacksDue) * 100).toFixed(1))) : null;
      const productCallbackCompliance: number | null = productCallbacksDue > 0 ? Math.min(100, Number(((productCallbacksDone / productCallbacksDue) * 100).toFixed(1))) : null;
      const bookingRatio: number | null = effectivePatientLeads > 0
        ? Math.min(100, Number(((appointmentsBooked / effectivePatientLeads) * 100).toFixed(1)))
        : null;
      const visitRatio: number | null = appointmentsBooked > 0
        ? Math.min(100, Number(((patientsVisited / appointmentsBooked) * 100).toFixed(1)))
        : null;
      const leadsToVisitRatio: number | null = effectivePatientLeads > 0
        ? Math.min(100, Number(((patientsVisited / effectivePatientLeads) * 100).toFixed(1)))
        : null;
      const orderConvRatio: number | null = effectiveProductLeads > 0
        ? Math.min(100, Number(((ordersConfirmed / effectiveProductLeads) * 100).toFixed(1)))
        : null;

      return {
        user: tc,
        totalCalls,
        newCalls,
        followUpCalls,
        freshLeads,
        patientLeads,
        productLeads,
        uniqueLeadsContacted,
        effectiveLeads,
        effectivePatientLeads,
        effectiveProductLeads,
        clinicTotalCalls,
        clinicNewCalls,
        clinicFollowUpCalls,
        clinicFollowUpLogs,
        clinicUniqueLeadsContacted,
        clinicCallbacksDue,
        clinicCallbacksDone,
        clinicCallbackCompliance,
        productTotalCalls,
        productNewCalls,
        productFollowUpCalls,
        productFollowUpLogs,
        productUniqueLeadsContacted,
        productCallbacksDue,
        productCallbacksDone,
        productCallbackCompliance,
        callbacksDue,
        callbacksDone,
        callbackCompliance,
        appointmentsBooked,
        patientsVisited,
        bookingRatio,
        visitRatio,
        leadsToVisitRatio,
        ordersConfirmed,
        orderConvRatio,
        ordersPacked,
        ordersDispatched,
        ordersDelivered,
        avgDispatchHours,
        _dispatchHoursSum: dispatchHoursSum,
      };
    })
  );

  staffRows.sort(
    (a, b) =>
      b.totalCalls + b.ordersConfirmed + b.ordersPacked + b.ordersDispatched + b.ordersDelivered -
      (a.totalCalls + a.ordersConfirmed + a.ordersPacked + a.ordersDispatched + a.ordersDelivered)
  );

  let totalDispatchHoursSum = 0;
  let totalPatientEffectiveLeads = 0;
  for (const r of staffRows) {
    totalDispatchHoursSum += r._dispatchHoursSum;
    totalPatientEffectiveLeads += Math.max(r.uniqueLeadsContacted, r.patientLeads);
  }

  const totals = staffRows.reduce(
    (acc, r) => ({
      totalCalls: acc.totalCalls + r.totalCalls,
      newCalls: acc.newCalls + r.newCalls,
      followUpCalls: acc.followUpCalls + r.followUpCalls,
      freshLeads: acc.freshLeads + r.freshLeads,
      patientLeads: acc.patientLeads + r.patientLeads,
      productLeads: acc.productLeads + r.productLeads,
      uniqueLeadsContacted: acc.uniqueLeadsContacted + r.uniqueLeadsContacted,
      effectiveLeads: acc.effectiveLeads + r.effectiveLeads,
      callbacksDue: acc.callbacksDue + r.callbacksDue,
      callbacksDone: acc.callbacksDone + r.callbacksDone,
      appointmentsBooked: acc.appointmentsBooked + r.appointmentsBooked,
      patientsVisited: acc.patientsVisited + r.patientsVisited,
      ordersConfirmed: acc.ordersConfirmed + r.ordersConfirmed,
      ordersPacked: acc.ordersPacked + r.ordersPacked,
      ordersDispatched: acc.ordersDispatched + r.ordersDispatched,
      ordersDelivered: acc.ordersDelivered + r.ordersDelivered,
      callbackCompliance: 0,
      bookingRatio: 0,
      visitRatio: 0,
      leadsToVisitRatio: 0,
      orderConvRatio: 0,
      avgDispatchHours: null as number | null,
    }),
    {
      totalCalls: 0,
      newCalls: 0,
      followUpCalls: 0,
      freshLeads: 0,
      patientLeads: 0,
      productLeads: 0,
      uniqueLeadsContacted: 0,
      effectiveLeads: 0,
      callbacksDue: 0,
      callbacksDone: 0,
      appointmentsBooked: 0,
      patientsVisited: 0,
      ordersConfirmed: 0,
      ordersPacked: 0,
      ordersDispatched: 0,
      ordersDelivered: 0,
      callbackCompliance: 0,
      bookingRatio: 0,
      visitRatio: 0,
      leadsToVisitRatio: 0,
      orderConvRatio: 0,
      avgDispatchHours: null as number | null,
    }
  );

  if (totals.callbacksDue > 0) {
    totals.callbackCompliance = Math.min(100, Number(((totals.callbacksDone / totals.callbacksDue) * 100).toFixed(1)));
  }
  if (totalPatientEffectiveLeads > 0) {
    totals.bookingRatio = Math.min(100, Number(((totals.appointmentsBooked / totalPatientEffectiveLeads) * 100).toFixed(1)));
    totals.leadsToVisitRatio = Math.min(100, Number(((totals.patientsVisited / totalPatientEffectiveLeads) * 100).toFixed(1)));
  }
  if (totals.appointmentsBooked > 0) {
    totals.visitRatio = Math.min(100, Number(((totals.patientsVisited / totals.appointmentsBooked) * 100).toFixed(1)));
  }
  if (totals.productLeads > 0) {
    totals.orderConvRatio = Math.min(100, Number(((totals.ordersConfirmed / totals.productLeads) * 100).toFixed(1)));
  }
  if (totals.ordersDispatched > 0) {
    totals.avgDispatchHours = Number((totalDispatchHoursSum / totals.ordersDispatched).toFixed(1));
  }

  const sanitizedRows = staffRows.map(({ _dispatchHoursSum, ...rest }) => rest);

  // Split into 3 clean tables: Clinic Telecallers, Product Telecallers, Order Fulfillment Staff
  const clinicRoles = new Set(['support_telecaller', 'caller', 'counselor', 'receptionist', 'telecaller_manager']);
  const productRoles = new Set(['product_sales_executive', 'product_caller', 'product_manager']);

  const clinicTelecallers = sanitizedRows.filter(
    (r) =>
      clinicRoles.has(r.user.role?.code || '') ||
      r.clinicTotalCalls > 0 ||
      r.patientLeads > 0 ||
      r.appointmentsBooked > 0 ||
      r.patientsVisited > 0
  );

  const productTelecallers = sanitizedRows.filter(
    (r) =>
      productRoles.has(r.user.role?.code || '') ||
      r.productTotalCalls > 0 ||
      r.productLeads > 0 ||
      r.ordersConfirmed > 0
  );

  const fulfillmentStaff = sanitizedRows
    .filter((r) => r.ordersPacked > 0 || r.ordersDispatched > 0 || r.ordersDelivered > 0)
    .sort((a, b) => b.ordersDispatched + b.ordersPacked + b.ordersDelivered - (a.ordersDispatched + a.ordersPacked + a.ordersDelivered));

  const clinicTotals = clinicTelecallers.reduce(
    (acc, r) => ({
      totalCalls: acc.totalCalls + r.clinicTotalCalls,
      newCalls: acc.newCalls + r.clinicNewCalls,
      followUpCalls: acc.followUpCalls + r.clinicFollowUpCalls,
      followUpLogs: acc.followUpLogs + r.clinicFollowUpLogs,
      freshLeads: acc.freshLeads + r.patientLeads,
      uniqueLeadsContacted: acc.uniqueLeadsContacted + r.clinicUniqueLeadsContacted,
      effectiveLeads: acc.effectiveLeads + r.effectivePatientLeads,
      callbacksDue: acc.callbacksDue + r.clinicCallbacksDue,
      callbacksDone: acc.callbacksDone + r.clinicCallbacksDone,
      appointmentsBooked: acc.appointmentsBooked + r.appointmentsBooked,
      patientsVisited: acc.patientsVisited + r.patientsVisited,
      callbackCompliance: null as number | null,
      bookingRatio: null as number | null,
      leadsToVisitRatio: null as number | null,
    }),
    {
      totalCalls: 0,
      newCalls: 0,
      followUpCalls: 0,
      followUpLogs: 0,
      freshLeads: 0,
      uniqueLeadsContacted: 0,
      effectiveLeads: 0,
      callbacksDue: 0,
      callbacksDone: 0,
      appointmentsBooked: 0,
      patientsVisited: 0,
      callbackCompliance: null as number | null,
      bookingRatio: null as number | null,
      leadsToVisitRatio: null as number | null,
    }
  );
  if (clinicTotals.callbacksDue > 0) {
    clinicTotals.callbackCompliance = Math.min(100, Number(((clinicTotals.callbacksDone / clinicTotals.callbacksDue) * 100).toFixed(1)));
  }
  if (clinicTotals.effectiveLeads > 0) {
    clinicTotals.bookingRatio = Math.min(100, Number(((clinicTotals.appointmentsBooked / clinicTotals.effectiveLeads) * 100).toFixed(1)));
    clinicTotals.leadsToVisitRatio = Math.min(100, Number(((clinicTotals.patientsVisited / clinicTotals.effectiveLeads) * 100).toFixed(1)));
  }

  const productTotals = productTelecallers.reduce(
    (acc, r) => ({
      totalCalls: acc.totalCalls + r.productTotalCalls,
      newCalls: acc.newCalls + r.productNewCalls,
      followUpCalls: acc.followUpCalls + r.productFollowUpCalls,
      followUpLogs: acc.followUpLogs + r.productFollowUpLogs,
      freshLeads: acc.freshLeads + r.productLeads,
      uniqueLeadsContacted: acc.uniqueLeadsContacted + r.productUniqueLeadsContacted,
      effectiveLeads: acc.effectiveLeads + r.effectiveProductLeads,
      callbacksDue: acc.callbacksDue + r.productCallbacksDue,
      callbacksDone: acc.callbacksDone + r.productCallbacksDone,
      ordersConfirmed: acc.ordersConfirmed + r.ordersConfirmed,
      callbackCompliance: null as number | null,
      orderConvRatio: null as number | null,
    }),
    {
      totalCalls: 0,
      newCalls: 0,
      followUpCalls: 0,
      followUpLogs: 0,
      freshLeads: 0,
      uniqueLeadsContacted: 0,
      effectiveLeads: 0,
      callbacksDue: 0,
      callbacksDone: 0,
      ordersConfirmed: 0,
      callbackCompliance: null as number | null,
      orderConvRatio: null as number | null,
    }
  );
  if (productTotals.callbacksDue > 0) {
    productTotals.callbackCompliance = Math.min(100, Number(((productTotals.callbacksDone / productTotals.callbacksDue) * 100).toFixed(1)));
  }
  if (productTotals.effectiveLeads > 0) {
    productTotals.orderConvRatio = Math.min(100, Number(((productTotals.ordersConfirmed / productTotals.effectiveLeads) * 100).toFixed(1)));
  }

  const fulfillmentTotals = {
    ordersPacked: totals.ordersPacked,
    ordersDispatched: totals.ordersDispatched,
    ordersDelivered: totals.ordersDelivered,
    avgDispatchHours: totals.avgDispatchHours,
  };

  return {
    period: {
      startDate: format(toZonedTime(start, TIMEZONE), 'yyyy-MM-dd'),
      endDate: format(toZonedTime(end, TIMEZONE), 'yyyy-MM-dd'),
    },
    totals,
    telecallers: sanitizedRows,
    clinicTelecallers,
    clinicTotals,
    productTelecallers,
    productTotals,
    fulfillmentStaff,
    fulfillmentTotals,
  };
}

export async function getTelecallerAuditDetails(
  params: BusinessReportDateParams & {
    section?: 'clinic' | 'product' | 'fulfillment';
    logType?: 'all' | 'new_lead' | 'follow_up';
    status?: string;
  },
  user: UserContext
) {
  const { start, end } = resolveDateBoundaries(params.startDate, params.endDate);
  const section = params.section || 'clinic';
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(params.pageSize) || 15));
  const skip = (page - 1) * pageSize;

  const isManager = [
    'owner',
    'admin',
    'super_admin',
    'center_head',
    'telecaller_manager',
    'product_manager',
    'auditor',
  ].includes((user.roleCode || '').toLowerCase());

  if (section === 'fulfillment') {
    const where: any = {
      OR: [
        { packedAt: { gte: start, lte: end } },
        { dispatchedAt: { gte: start, lte: end } },
        { deliveredAt: { gte: start, lte: end } },
        { createdAt: { gte: start, lte: end } },
      ],
    };
    if (!isManager) {
      where.AND = [
        {
          OR: [
            { packedById: user.id },
            { dispatchedById: user.id },
            { deliveredById: user.id },
            { createdById: user.id },
          ],
        },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { updatedAt: 'desc' },
        include: {
          customer: { select: { name: true, phone: true } },
          createdBy: { select: { name: true } },
          packedBy: { select: { name: true } },
          dispatchedBy: { select: { name: true } },
          deliveredBy: { select: { name: true } },
        },
      }),
      prisma.order.count({ where }),
    ]);

    const items = orders.map((o) => {
      const employeeName =
        o.deliveredBy?.name ||
        o.dispatchedBy?.name ||
        o.packedBy?.name ||
        o.createdBy?.name ||
        '—';
      const ts = o.deliveredAt || o.dispatchedAt || o.packedAt || o.createdAt;
      const summaryParts: string[] = [];
      if (o.trackingNumber) summaryParts.push(`AWB: ${o.trackingNumber}`);
      if (o.outOfStockNote) summaryParts.push(o.outOfStockNote);
      else if (o.customerNotes) summaryParts.push(o.customerNotes);

      return {
        id: o.id,
        orderNumber: o.orderNumber,
        name: o.recipientName || o.customer?.name || 'Customer',
        phone: o.phoneNumber || o.customer?.phone || '—',
        status: o.status,
        logOutcome: summaryParts.join(' • ') || `Order ${o.status.replace(/_/g, ' ')}`,
        employeeName,
        loggedAt: format(toZonedTime(ts, TIMEZONE), 'dd MMM yyyy, hh:mm a'),
      };
    });

    return {
      section,
      isManager,
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  }

  const statusFilter = params.status && params.status !== 'all' ? params.status : undefined;

  const where: any = {
    archivedAt: null,
    occurredAt: { gte: start, lte: end },
    leadId: { not: null },
    lead: {
      archivedAt: null,
      leadType: section === 'product' ? 'product' : { not: 'product' },
      ...(params.branchId ? { branchId: params.branchId } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    },
  };

  const scopedUserId = !isManager ? user.id : params.userId;
  if (scopedUserId) {
    where.OR = [
      { userId: scopedUserId },
      { lead: { ownerId: scopedUserId } },
    ];
  }

  // Identify the first interaction on each fresh lead (created in [start, end]) to distinguish New Lead vs Follow-up
  const firstFreshLogs = await prisma.interaction.findMany({
    where: {
      ...where,
      lead: {
        ...where.lead,
        createdAt: { gte: start, lte: end },
      },
    },
    distinct: ['leadId'],
    orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
    select: { id: true },
  });
  const firstFreshInteractionIds = new Set(firstFreshLogs.map((l) => l.id));

  if (params.logType === 'new_lead') {
    where.id = { in: Array.from(firstFreshInteractionIds) };
  } else if (params.logType === 'follow_up' && firstFreshInteractionIds.size > 0) {
    where.id = { notIn: Array.from(firstFreshInteractionIds) };
  }

  const [logs, interactionTotal, freshLeadsWithoutLogs] = await Promise.all([
    prisma.interaction.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { occurredAt: 'desc' },
      include: {
        lead: {
          select: {
            id: true,
            name: true,
            mobile: true,
            status: true,
            owner: { select: { name: true } },
          },
        },
        outcome: { select: { labelEn: true } },
        user: { select: { id: true, name: true } },
      },
    }),
    prisma.interaction.count({ where }),
    params.logType !== 'follow_up'
      ? prisma.lead.findMany({
          where: {
            archivedAt: null,
            leadType: section === 'product' ? 'product' : { not: 'product' },
            createdAt: { gte: start, lte: end },
            ...(params.branchId ? { branchId: params.branchId } : {}),
            ...(statusFilter ? { status: statusFilter } : {}),
            ...(scopedUserId ? { ownerId: scopedUserId } : {}),
            interactions: { none: { occurredAt: { gte: start, lte: end }, archivedAt: null } },
          },
          select: {
            id: true,
            name: true,
            mobile: true,
            status: true,
            createdAt: true,
            owner: { select: { name: true } },
          },
          orderBy: { createdAt: 'desc' },
        })
      : Promise.resolve([]),
  ]);

  const items = logs.map((lg) => {
    const outcomeLabel = lg.outcome?.labelEn;
    const rawNote = lg.note?.trim();
    const noteText = rawNote
      ? rawNote.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g, (iso) => {
          const d = new Date(iso);
          return isNaN(d.getTime()) ? iso : format(toZonedTime(d, TIMEZONE), 'dd MMM yyyy, hh:mm a');
        })
      : undefined;
    const logParts: string[] = [lg.type.replace(/_/g, ' ')];
    if (outcomeLabel) logParts.push(outcomeLabel);
    if (noteText) logParts.push(noteText);

    return {
      id: lg.id,
      leadId: lg.lead!.id,
      entryType: firstFreshInteractionIds.has(lg.id) ? ('new_lead' as const) : ('follow_up' as const),
      name: lg.lead!.name,
      phone: lg.lead!.mobile,
      status: lg.lead!.status,
      logOutcome: logParts.join(' — '),
      employeeName: lg.user?.name || lg.lead?.owner?.name || 'Unassigned',
      loggedAt: format(toZonedTime(lg.occurredAt, TIMEZONE), 'dd MMM yyyy, hh:mm a'),
    };
  });

  if (page === 1 && freshLeadsWithoutLogs.length > 0) {
    for (const fl of freshLeadsWithoutLogs) {
      items.push({
        id: -fl.id,
        leadId: fl.id,
        entryType: 'new_lead' as const,
        name: fl.name,
        phone: fl.mobile,
        status: fl.status,
        logOutcome: 'Fresh lead (no log yet)',
        employeeName: fl.owner?.name || 'Unassigned',
        loggedAt: format(toZonedTime(fl.createdAt, TIMEZONE), 'dd MMM yyyy, hh:mm a'),
      });
    }
  }

  const total = interactionTotal + freshLeadsWithoutLogs.length;

  return {
    section,
    isManager,
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

/**
 * 4. IPD & THERAPY COURSE ADHERENCE REPORT
 */
export async function getTherapyAdherenceReport(
  params: BusinessReportDateParams,
  user: UserContext
) {
  const where: any = {
    archivedAt: null,
    stage: { not: 'visited' },
    AND: [
      scopeWhere(user, 'case', Permissions.FOLLOWUP_REPORT),
      {
        OR: [
          { setting: 'ipd' },
          { careType: { in: ['in_patient', 'opd_course', 'procedure'] } },
          { schedules: { some: {} } },
        ],
      },
      { careType: { not: 'consultation_only' } },
    ],
  };

  if (params.branchId) where.branchId = params.branchId;
  if (params.doctorId) where.treatingDoctorId = params.doctorId;
  if (params.risk && params.risk !== 'all') where.adherenceRisk = params.risk;

  const cases = await prisma.case.findMany({
    where,
    include: {
      patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
      branch: { select: { id: true, name: true } },
      department: { select: { id: true, labelEn: true } },
      treatingDoctor: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true } },
      schedules: {
        include: {
          therapy: true,
          visits: {
            select: { id: true, status: true, scheduledDate: true, markedAt: true },
          },
        },
      },
    },
    orderBy: [{ consecutiveMissed: 'desc' }, { attendanceRate: 'asc' }],
  });

  const caseRows = cases.map((c: any) => {
    let totalSessions = 0;
    let completedSessions = 0;
    let missedSessions = 0;
    const therapyNames: string[] = [];

    for (const s of c.schedules || []) {
      if (s.therapy?.name) therapyNames.push(s.therapy.name);
      for (const v of s.visits || []) {
        totalSessions++;
        if (v.status === 'attended') completedSessions++;
        else if (v.status === 'missed') missedSessions++;
      }
    }

    const attendanceRate = c.attendanceRate ? Number(c.attendanceRate) : (totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 100);

    return {
      id: c.id,
      patientName: c.patient?.name || 'Patient',
      patientCode: c.patient?.patientCode || null,
      mobile: c.patient?.mobileNorm || null,
      branchName: c.branch?.name || 'General',
      departmentName: c.department?.labelEn || 'General',
      doctorName: c.treatingDoctor?.name || 'Unassigned',
      coordinatorName: c.owner?.name || 'Unassigned',
      therapies: therapyNames.join(', ') || 'General Course',
      totalSessions,
      completedSessions,
      missedSessions,
      consecutiveMissed: c.consecutiveMissed || 0,
      attendanceRate,
      adherenceRisk: c.adherenceRisk || (c.consecutiveMissed >= 2 ? 'high' : 'low'),
      lastAttendedAt: c.lastAttendedAt ? format(toZonedTime(c.lastAttendedAt, TIMEZONE), 'dd MMM yyyy') : null,
      nextVisitAt: c.nextVisitAt ? format(toZonedTime(c.nextVisitAt, TIMEZONE), 'dd MMM yyyy') : null,
      setting: c.setting,
      stage: c.stage,
    };
  });

  const highRiskCount = caseRows.filter((r) => r.adherenceRisk === 'high').length;
  const mediumRiskCount = caseRows.filter((r) => r.adherenceRisk === 'medium').length;
  const lowRiskCount = caseRows.filter((r) => r.adherenceRisk === 'low').length;
  const totalCompletedSessions = caseRows.reduce((sum, r) => sum + r.completedSessions, 0);
  const totalMissedSessions = caseRows.reduce((sum, r) => sum + r.missedSessions, 0);
  const avgAttendance = caseRows.length > 0
    ? Math.round(caseRows.reduce((sum, r) => sum + r.attendanceRate, 0) / caseRows.length)
    : 100;

  return {
    totals: {
      totalCourses: caseRows.length,
      totalCompletedSessions,
      totalMissedSessions,
      highRiskCount,
      mediumRiskCount,
      lowRiskCount,
      avgAttendanceRate: avgAttendance,
    },
    rows: caseRows,
  };
}

/**
 * 5. PRODUCT & PHARMACY SALES LEDGER
 */
export async function getProductSalesLedger(
  params: BusinessReportDateParams,
  user: UserContext
) {
  const { start, end } = resolveDateBoundaries(params.startDate, params.endDate);

  const orderWhere: any = {
    createdAt: { gte: start, lte: end },
  };

  if (params.status && params.status !== 'all') {
    orderWhere.status = params.status;
  }

  const prodScope = getEffectiveScope(user, Permissions.PRODUCT_REPORT_VIEW);
  const orderScope = getEffectiveScope(user, Permissions.ORDER_VIEW);
  const effectiveScope = prodScope !== 'none' ? prodScope : orderScope;
  const isOwnScope = effectiveScope === 'own';
  const andConditions: any[] = [];

  if (isOwnScope) {
    andConditions.push({ OR: [{ createdById: user.id }, { lead: { ownerId: user.id } }] });
  } else {
    if (
      effectiveScope === 'branch' &&
      user.branchIds?.length &&
      !['owner', 'admin', 'super_admin'].includes(String(user.roleCode || '').toLowerCase())
    ) {
      andConditions.push({ OR: [{ branchId: null }, { branchId: { in: user.branchIds } }] });
    }
    if (params.userId) {
      andConditions.push({ OR: [{ createdById: params.userId }, { lead: { ownerId: params.userId } }] });
    }
  }

  if (andConditions.length > 0) {
    orderWhere.AND = andConditions;
  }

  const [orders, telecallersList] = await Promise.all([
    prisma.order.findMany({
      where: orderWhere,
      include: {
        customer: { select: { id: true, name: true, phoneNorm: true, city: true } },
        createdBy: { select: { id: true, name: true } },
        lead: { select: { id: true, owner: { select: { id: true, name: true } } } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true, price: true, unit: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    isOwnScope
      ? Promise.resolve([])
      : prisma.user.findMany({
          where: { status: 'active', role: { code: 'telecaller' } },
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        }),
  ]);

  const skuMap: Record<
    string,
    {
      productId: number | null;
      name: string;
      sku: string;
      unit: string;
      orderIds: Set<number>;
      ordersCount: number;
      unitsSold: number;
      deliveredUnits: number;
      pendingUnits: number;
      cancelledOrReturnedUnits: number;
      totalRevenue: number;
    }
  > = {};

  const telecallerMap: Record<
    string,
    {
      telecallerId: number | null;
      telecallerName: string;
      orderIds: Set<number>;
      ordersCount: number;
      unitsSold: number;
      deliveredUnits: number;
      pendingUnits: number;
      cancelledOrReturnedUnits: number;
      totalRevenue: number;
      products: Record<
        string,
        {
          productId: number | null;
          name: string;
          sku: string;
          unit: string;
          orderIds: Set<number>;
          ordersCount: number;
          unitsSold: number;
          deliveredUnits: number;
          pendingUnits: number;
          cancelledOrReturnedUnits: number;
          totalRevenue: number;
        }
      >;
    }
  > = {};

  const orderRows = orders.map((o) => {
    const itemsSummary = o.items.map((it) => `${it.product?.name || 'Item'} (${it.quantity})`).join(', ');
    const isCancelledOrReturned = ['cancelled', 'returned', 'refund_pending'].includes(o.status);
    const isDelivered = o.status === 'delivered';
    const tcId = o.lead?.owner?.id || o.createdBy?.id || null;
    const tcName = o.lead?.owner?.name || o.createdBy?.name || 'Unassigned';
    const tcKey = String(tcId ?? tcName);

    if (!telecallerMap[tcKey]) {
      telecallerMap[tcKey] = {
        telecallerId: tcId,
        telecallerName: tcName,
        orderIds: new Set<number>(),
        ordersCount: 0,
        unitsSold: 0,
        deliveredUnits: 0,
        pendingUnits: 0,
        cancelledOrReturnedUnits: 0,
        totalRevenue: 0,
        products: {},
      };
    }
    const tcEntry = telecallerMap[tcKey];
    tcEntry.orderIds.add(o.id);
    tcEntry.ordersCount = tcEntry.orderIds.size;

    for (const it of o.items) {
      const pName = it.product?.name || 'Unknown Product';
      const sku = it.product?.sku || `PROD-${it.productId}`;
      const unit = it.product?.unit || it.unit || 'pcs';
      const lineRevenue = !isCancelledOrReturned ? Number(it.totalPrice || Number(it.unitPrice) * it.quantity) : 0;

      if (!skuMap[sku]) {
        skuMap[sku] = {
          productId: it.productId || null,
          name: pName,
          sku,
          unit,
          orderIds: new Set<number>(),
          ordersCount: 0,
          unitsSold: 0,
          deliveredUnits: 0,
          pendingUnits: 0,
          cancelledOrReturnedUnits: 0,
          totalRevenue: 0,
        };
      }
      skuMap[sku].orderIds.add(o.id);
      skuMap[sku].ordersCount = skuMap[sku].orderIds.size;
      skuMap[sku].unitsSold += it.quantity;
      if (isDelivered) skuMap[sku].deliveredUnits += it.quantity;
      else if (isCancelledOrReturned) skuMap[sku].cancelledOrReturnedUnits += it.quantity;
      else skuMap[sku].pendingUnits += it.quantity;
      skuMap[sku].totalRevenue += lineRevenue;

      if (!tcEntry.products[sku]) {
        tcEntry.products[sku] = {
          productId: it.productId || null,
          name: pName,
          sku,
          unit,
          orderIds: new Set<number>(),
          ordersCount: 0,
          unitsSold: 0,
          deliveredUnits: 0,
          pendingUnits: 0,
          cancelledOrReturnedUnits: 0,
          totalRevenue: 0,
        };
      }
      const tcProd = tcEntry.products[sku];
      tcProd.orderIds.add(o.id);
      tcProd.ordersCount = tcProd.orderIds.size;
      tcProd.unitsSold += it.quantity;
      tcEntry.unitsSold += it.quantity;
      if (isDelivered) {
        tcProd.deliveredUnits += it.quantity;
        tcEntry.deliveredUnits += it.quantity;
      } else if (isCancelledOrReturned) {
        tcProd.cancelledOrReturnedUnits += it.quantity;
        tcEntry.cancelledOrReturnedUnits += it.quantity;
      } else {
        tcProd.pendingUnits += it.quantity;
        tcEntry.pendingUnits += it.quantity;
      }
      tcProd.totalRevenue += lineRevenue;
      tcEntry.totalRevenue += lineRevenue;
    }

    return {
      id: o.id,
      orderNumber: o.orderNumber,
      date: format(toZonedTime(o.createdAt, TIMEZONE), 'dd MMM yyyy, hh:mm a'),
      customerName: o.customer.name,
      mobile: o.customer.phoneNorm,
      city: o.customer.city || 'Kerala',
      telecallerName: tcName,
      status: o.status,
      paymentMethod: o.paymentMethod,
      totalAmount: Number(o.totalAmount),
      itemsCount: o.items.length,
      itemsSummary,
    };
  });

  const productSummary = Object.values(skuMap)
    .map(({ orderIds: _ignored, ...rest }) => rest)
    .sort((a, b) => b.unitsSold - a.unitsSold || b.totalRevenue - a.totalRevenue);

  const telecallerProductSummary = Object.values(telecallerMap)
    .map(({ orderIds: _ignored, products, ...rest }) => ({
      ...rest,
      products: Object.values(products)
        .map(({ orderIds: _prodOrderIds, ...pRest }) => pRest)
        .sort((a, b) => b.unitsSold - a.unitsSold || b.totalRevenue - a.totalRevenue),
    }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue || b.unitsSold - a.unitsSold);

  const totals = {
    totalOrders: orders.length,
    totalProductsOrdered: productSummary.length,
    totalUnitsOrdered: productSummary.reduce((s, p) => s + p.unitsSold, 0),
    grossRevenue: orderRows.reduce((sum, r) => sum + r.totalAmount, 0),
    deliveredOrders: orderRows.filter((r) => r.status === 'delivered').length,
    dispatchedOrders: orderRows.filter((r) => r.status === 'dispatched').length,
    cancelledOrders: orderRows.filter((r) => ['cancelled', 'returned', 'refund_pending'].includes(r.status)).length,
    pendingOrders: orderRows.filter((r) => ['order_received', 'packed', 'out_of_stock'].includes(r.status)).length,
  };

  return {
    period: {
      startDate: format(toZonedTime(start, TIMEZONE), 'yyyy-MM-dd'),
      endDate: format(toZonedTime(end, TIMEZONE), 'yyyy-MM-dd'),
    },
    isOwnScope,
    telecallers: telecallersList,
    totals,
    topProducts: productSummary.slice(0, 8),
    productSummary,
    telecallerProductSummary,
    orders: orderRows,
  };
}

/**
 * 6. MARKETING CHANNELS & SOURCE ROI REPORT
 */
export async function getMarketingRoiReport(
  params: BusinessReportDateParams,
  user: UserContext
) {
  const { start, end } = resolveDateBoundaries(params.startDate, params.endDate);
  const branchFilter = params.branchId ? { branchId: params.branchId } : {};

  const leads = await prisma.lead.findMany({
    where: {
      createdAt: { gte: start, lte: end },
      archivedAt: null,
      ...branchFilter,
    },
    include: {
      source: true,
      cases: { select: { id: true, stage: true, depositAmount: true, estimatedAmount: true } },
    },
  });

  const sourceMap: Record<string, {
    sourceCode: string;
    sourceName: string;
    totalLeads: number;
    contacted: number;
    booked: number;
    visited: number;
    converted: number;
    estimatedRevenue: number;
    depositsCollected: number;
    contactRate: number;
    bookingRate: number;
    visitRate: number;
    conversionRate: number;
  }> = {};

  for (const l of leads) {
    const srcKey = l.source?.labelEn || 'Direct / Walk-in';
    const srcCode = l.source?.code || 'direct';

    if (!sourceMap[srcKey]) {
      sourceMap[srcKey] = {
        sourceCode: srcCode,
        sourceName: srcKey,
        totalLeads: 0,
        contacted: 0,
        booked: 0,
        visited: 0,
        converted: 0,
        estimatedRevenue: 0,
        depositsCollected: 0,
        contactRate: 0,
        bookingRate: 0,
        visitRate: 0,
        conversionRate: 0,
      };
    }

    const s = sourceMap[srcKey];
    s.totalLeads++;

    if (l.status !== LeadStatuses.NEW) s.contacted++;
    if (l.status === LeadStatuses.APPOINTMENT_BOOKED || l.status === 'visited' || l.status === LeadStatuses.CONVERTED) {
      s.booked++;
    }
    if (l.status === 'visited' || l.status === LeadStatuses.CONVERTED || l.cases.length > 0) {
      s.visited++;
    }
    const hasConvertedCase = l.cases.some((c) => ['plan_accepted', 'in_treatment', 'completed'].includes(c.stage));
    if (l.status === LeadStatuses.CONVERTED || hasConvertedCase) {
      s.converted++;
    }

    for (const cs of l.cases) {
      if (cs.estimatedAmount) s.estimatedRevenue += Number(cs.estimatedAmount);
      if (cs.depositAmount) s.depositsCollected += Number(cs.depositAmount);
    }
  }

  const rows = Object.values(sourceMap).map((s) => {
    return {
      ...s,
      contactRate: s.totalLeads > 0 ? Number(((s.contacted / s.totalLeads) * 100).toFixed(1)) : 0,
      bookingRate: s.totalLeads > 0 ? Number(((s.booked / s.totalLeads) * 100).toFixed(1)) : 0,
      visitRate: s.totalLeads > 0 ? Number(((s.visited / s.totalLeads) * 100).toFixed(1)) : 0,
      conversionRate: s.totalLeads > 0 ? Number(((s.converted / s.totalLeads) * 100).toFixed(1)) : 0,
    };
  });

  rows.sort((a, b) => b.totalLeads - a.totalLeads);

  const totals = rows.reduce(
    (acc, r) => ({
      totalLeads: acc.totalLeads + r.totalLeads,
      contacted: acc.contacted + r.contacted,
      booked: acc.booked + r.booked,
      visited: acc.visited + r.visited,
      converted: acc.converted + r.converted,
      estimatedRevenue: acc.estimatedRevenue + r.estimatedRevenue,
      depositsCollected: acc.depositsCollected + r.depositsCollected,
      contactRate: 0,
      bookingRate: 0,
      visitRate: 0,
      conversionRate: 0,
    }),
    {
      totalLeads: 0,
      contacted: 0,
      booked: 0,
      visited: 0,
      converted: 0,
      estimatedRevenue: 0,
      depositsCollected: 0,
      contactRate: 0,
      bookingRate: 0,
      visitRate: 0,
      conversionRate: 0,
    }
  );

  if (totals.totalLeads > 0) {
    totals.contactRate = Number(((totals.contacted / totals.totalLeads) * 100).toFixed(1));
    totals.bookingRate = Number(((totals.booked / totals.totalLeads) * 100).toFixed(1));
    totals.visitRate = Number(((totals.visited / totals.totalLeads) * 100).toFixed(1));
    totals.conversionRate = Number(((totals.converted / totals.totalLeads) * 100).toFixed(1));
  }

  return {
    period: {
      startDate: format(toZonedTime(start, TIMEZONE), 'yyyy-MM-dd'),
      endDate: format(toZonedTime(end, TIMEZONE), 'yyyy-MM-dd'),
    },
    totals,
    sources: rows,
  };
}

/**
 * 7. LANDING VIEW ANALYTICAL STATS
 * Lightweight summary metrics for the 6 cards on /reports landing view.
 */
export async function getReportsLandingStats(
  params: { period?: 'today' | 'this_month'; branchId?: number },
  user: UserContext
) {
  const now = new Date();
  const zonedNow = toZonedTime(now, TIMEZONE);

  let start: Date;
  let end: Date;

  if (params.period === 'today') {
    start = fromZonedTime(startOfDay(zonedNow), TIMEZONE);
    end = fromZonedTime(endOfDay(zonedNow), TIMEZONE);
  } else {
    // default to this_month
    const year = zonedNow.getFullYear();
    const month = zonedNow.getMonth();
    const monthStart = new Date(year, month, 1, 0, 0, 0, 0);
    const monthEnd = new Date(year, month + 1, 0, 23, 59, 59, 999);
    start = fromZonedTime(monthStart, TIMEZONE);
    end = fromZonedTime(monthEnd, TIMEZONE);
  }

  const branchFilter = params.branchId ? { branchId: params.branchId } : {};

  const [
    leads,
    callsCount,
    appointments,
    cases,
    callbacksDue,
    callbacksDone,
    orders,
  ] = await Promise.all([
    prisma.lead.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        archivedAt: null,
        ...branchFilter,
      },
      select: { id: true, leadType: true, status: true },
    }),
    prisma.interaction.count({
      where: {
        createdAt: { gte: start, lte: end },
        type: { in: ['call', 'aftercare_call'] },
        archivedAt: null,
        ...(params.branchId ? { lead: { branchId: params.branchId } } : {}),
      },
    }),
    prisma.appointment.findMany({
      where: {
        startsAt: { gte: start, lte: end },
        ...branchFilter,
      },
      select: { id: true, status: true, startsAt: true },
    }),
    prisma.case.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        archivedAt: null,
        ...branchFilter,
      },
      select: {
        id: true,
        stage: true,
        depositAmount: true,
        adherenceRisk: true,
        consecutiveMissed: true,
        attendanceRate: true,
      },
    }),
    prisma.task.count({
      where: {
        dueAt: { gte: start, lte: end },
        NOT: { title: { startsWith: 'Inquiry Call:' } },
      },
    }),
    prisma.task.count({
      where: {
        completedAt: { gte: start, lte: end },
        status: 'done',
        NOT: { title: { startsWith: 'Inquiry Call:' } },
      },
    }),
    prisma.order.findMany({
      where: {
        createdAt: { gte: start, lte: end },
      },
      select: { id: true, totalAmount: true, status: true },
    }),
  ]);

  const newLeads = leads.length;
  const consultationsBooked = appointments.length;
  const consultationsAttended = appointments.filter((a) => a.status === 'visited').length;
  const depositsTotal = cases.reduce((sum, c) => sum + Number(c.depositAmount || 0), 0);
  const productRevenueTotal = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const totalCollections = depositsTotal + productRevenueTotal;

  const docShowRate = consultationsBooked > 0
    ? Number(((consultationsAttended / consultationsBooked) * 100).toFixed(1))
    : 0;
  const treatmentsConverted = cases.filter((c) => ['plan_accepted', 'in_treatment', 'completed'].includes(c.stage)).length;

  const uniqueLeadsCount = new Set(leads.map((l) => l.id)).size;
  const callbackDoneRate = callbacksDue > 0
    ? Number(((callbacksDone / callbacksDue) * 100).toFixed(1))
    : 100;
  const bookedConsultations = appointments.filter((a) => a.status === 'booked' || a.status === 'visited').length;
  const leadsToVisitRate = uniqueLeadsCount > 0
    ? Number(((consultationsAttended / uniqueLeadsCount) * 100).toFixed(1))
    : 0;

  const totalCourses = cases.length;
  const highRiskCount = cases.filter((c) => c.adherenceRisk === 'high' || (c.consecutiveMissed || 0) >= 2).length;
  const avgAttendance = cases.length > 0
    ? Math.round(cases.reduce((sum, c) => sum + (c.attendanceRate ? Number(c.attendanceRate) : 100), 0) / cases.length)
    : 100;

  const totalOrders = orders.length;
  const deliveredOrders = orders.filter((o) => o.status === 'delivered').length;
  const pendingOrders = orders.filter((o) => ['order_received', 'packed', 'dispatched'].includes(o.status)).length;

  const bookedLeadsCount = leads.filter((l) => ['appointment_booked', 'visited', 'converted'].includes(l.status)).length;
  const marketingBookingRate = newLeads > 0
    ? Number(((bookedLeadsCount / newLeads) * 100).toFixed(1))
    : 0;

  const isManager = [
    'owner',
    'admin',
    'super_admin',
    'center_head',
    'telecaller_manager',
    'product_manager',
    'auditor',
  ].includes((user.roleCode || '').toLowerCase());

  const startIstDate = format(toZonedTime(start, TIMEZONE), 'yyyy-MM-dd');
  const endIstDate = format(toZonedTime(end, TIMEZONE), 'yyyy-MM-dd');

  const todayZoned = toZonedTime(new Date(), TIMEZONE);
  const todayYmd = format(todayZoned, 'yyyy-MM-dd');
  const tomorrowDateObj = new Date(todayZoned);
  tomorrowDateObj.setDate(tomorrowDateObj.getDate() + 1);
  const tomorrowYmd = format(tomorrowDateObj, 'yyyy-MM-dd');
  const todayStartUtc = parseBoundaryInTz(todayYmd, false, TIMEZONE);
  const todayEndUtc = parseBoundaryInTz(todayYmd, true, TIMEZONE);
  const tomorrowStartUtc = parseBoundaryInTz(tomorrowYmd, false, TIMEZONE);
  const tomorrowEndUtc = parseBoundaryInTz(tomorrowYmd, true, TIMEZONE);

  const upcomingBookedAppts = await prisma.appointment.findMany({
    where: {
      startsAt: { gte: todayStartUtc },
      status: 'booked',
      ...(params.branchId ? { branchId: params.branchId } : {}),
    },
    select: { startsAt: true },
  });

  const upcomingTotal = upcomingBookedAppts.length;
  const upcomingTodayCount = upcomingBookedAppts.filter(
    (a) => a.startsAt >= todayStartUtc && a.startsAt <= todayEndUtc
  ).length;
  const upcomingTomorrowCount = upcomingBookedAppts.filter(
    (a) => a.startsAt >= tomorrowStartUtc && a.startsAt <= tomorrowEndUtc
  ).length;
  const upcomingFutureCount = upcomingBookedAppts.filter((a) => a.startsAt > todayEndUtc).length;

  const gstSummary = await getGstSummaryReport(
    {
      startDate: startIstDate,
      endDate: endIstDate,
      branchId: params.branchId,
    },
    user
  );

  const auditSummary = await getTelecallerAuditReport(
    {
      startDate: startIstDate,
      endDate: endIstDate,
      branchId: params.branchId,
    },
    user
  );
  const isProdUser = ['product_sales_executive', 'product_caller'].includes((user.roleCode || '').toLowerCase());
  const auditTotals = isProdUser ? auditSummary.productTotals : auditSummary.clinicTotals;
  const auditBooked = isProdUser
    ? (auditSummary.productTotals.ordersConfirmed || 0)
    : (auditSummary.clinicTotals.appointmentsBooked || 0);
  const auditVisited = isProdUser ? 0 : (auditSummary.clinicTotals.patientsVisited || 0);
  const auditFresh = isManager
    ? (auditSummary.clinicTotals.freshLeads || 0) + (auditSummary.productTotals.freshLeads || 0)
    : (auditTotals.freshLeads || 0);
  const auditFollowUps = isManager
    ? (auditSummary.clinicTotals.followUpLogs || 0) + (auditSummary.productTotals.followUpLogs || 0)
    : (auditTotals.followUpLogs || 0);

  const telecallerCardStats = {
    totalCalls: auditTotals.totalCalls || 0,
    uniqueLeads: auditTotals.uniqueLeadsContacted || 0,
    callbackCompliance: auditTotals.callbackCompliance ?? 100,
    freshLeads: auditFresh,
    followUpLogs: auditFollowUps,
    appointmentsBooked: isProdUser
      ? (auditSummary.productTotals.ordersConfirmed || 0)
      : (auditSummary.clinicTotals.appointmentsBooked || 0),
    visited: isManager ? (auditSummary.clinicTotals.patientsVisited || 0) : auditVisited,
    leadsToVisitRate: auditFresh > 0 ? Number(((auditVisited / auditFresh) * 100).toFixed(1)) : 0,
  };

  const [therapyPerf, physioPerf] = await Promise.all([
    getTherapistPerformanceReport(
      { startDate: start.toISOString(), endDate: end.toISOString(), branchId: params.branchId, category: 'therapy' },
      user
    ),
    getTherapistPerformanceReport(
      { startDate: start.toISOString(), endDate: end.toISOString(), branchId: params.branchId, category: 'physiotherapy' },
      user
    ),
  ]);

  return {
    period: params.period || 'this_month',
    executive: {
      newLeads,
      consultationsAttended,
      consultationsBooked,
      totalCollections,
    },
    clinical: {
      scheduled: consultationsBooked,
      attended: consultationsAttended,
      showRate: docShowRate,
      treatmentsConverted,
      deposits: depositsTotal,
    },
    telecaller: telecallerCardStats,
    therapy: {
      totalCourses,
      avgAttendanceRate: avgAttendance,
      highRiskCount,
      onTrackCount: Math.max(0, totalCourses - highRiskCount),
    },
    therapist: therapyPerf.summary,
    physiotherapy: physioPerf.summary,
    pharmacy: {
      totalOrders,
      deliveredOrders,
      pendingOrders,
      grossRevenue: productRevenueTotal,
    },
    marketing: {
      totalLeads: newLeads,
      bookingRate: marketingBookingRate,
      visitRate: leadsToVisitRate,
      totalRevenue: totalCollections,
    },
    gst: {
      invoiceCount: gstSummary.summary.invoiceCount,
      taxableAmount: gstSummary.summary.taxableAmount,
      totalTax: gstSummary.summary.totalTax,
      totalAmount: gstSummary.summary.totalAmount,
    },
    dailyBookings: {
      upcomingTotal,
      todayCount: upcomingTodayCount,
      tomorrowCount: upcomingTomorrowCount,
      futureCount: upcomingFutureCount,
    },
  };
}

/**
 * 8. THERAPIST PERFORMANCE & PRODUCTIVITY AUDIT REPORT
 */
export async function getTherapistPerformanceReport(
  params: BusinessReportDateParams & { category?: 'therapy' | 'physiotherapy' },
  user: UserContext
) {
  const { start, end } = resolveDateBoundaries(params.startDate, params.endDate);
  const branchFilter = params.branchId ? { case: { branchId: params.branchId } } : {};
  const categoryFilter = params.category ? { schedule: { therapy: { category: params.category } } } : {};

  // Fetch all scheduled visits within date boundaries
  const visits = await prisma.scheduledVisit.findMany({
    where: {
      scheduledDate: { gte: start, lte: end },
      ...branchFilter,
      ...categoryFilter,
    },
    include: {
      therapist: { select: { id: true, name: true, email: true, status: true } },
      marker: { select: { id: true, name: true } },
      schedule: { include: { therapy: true } },
      case: { include: { branch: true } },
    },
  });

  // Fetch active therapy users to ensure therapists with 0 visits also appear
  const therapyUsers = await prisma.user.findMany({
    where: {
      status: 'active',
      role: {
        code: { in: ['treatment_followup_executive', 'doctor', 'center_head'] },
      },
      ...(params.branchId ? { userBranches: { some: { branchId: params.branchId } } } : {}),
    },
    select: { id: true, name: true, email: true, role: { select: { name: true } } },
  });

  const therapistMap: Record<number, {
    therapistId: number;
    name: string;
    roleName: string;
    totalScheduled: number;
    attended: number;
    missed: number;
    rescheduled: number;
    planned: number;
    ratingsSum: number;
    ratingsCount: number;
  }> = {};

  for (const u of therapyUsers) {
    therapistMap[u.id] = {
      therapistId: u.id,
      name: u.name,
      roleName: u.role?.name || 'Therapist',
      totalScheduled: 0,
      attended: 0,
      missed: 0,
      rescheduled: 0,
      planned: 0,
      ratingsSum: 0,
      ratingsCount: 0,
    };
  }

  for (const v of visits) {
    const tId = v.therapistId || v.markedBy;
    if (tId) {
      if (!therapistMap[tId]) {
        therapistMap[tId] = {
          therapistId: tId,
          name: v.therapist?.name || v.marker?.name || `Therapist #${tId}`,
          roleName: 'Therapist',
          totalScheduled: 0,
          attended: 0,
          missed: 0,
          rescheduled: 0,
          planned: 0,
          ratingsSum: 0,
          ratingsCount: 0,
        };
      }
      therapistMap[tId].totalScheduled++;
      if (v.status === 'attended') therapistMap[tId].attended++;
      else if (v.status === 'missed') therapistMap[tId].missed++;
      else if (v.status === 'rescheduled') therapistMap[tId].rescheduled++;
      else if (v.status === 'planned') therapistMap[tId].planned++;

      if (v.therapistRating) {
        therapistMap[tId].ratingsSum += v.therapistRating;
        therapistMap[tId].ratingsCount++;
      }
    }
  }

  const therapists = Object.values(therapistMap).map((t) => {
    const completionRate = t.totalScheduled > 0 ? Math.round((t.attended / t.totalScheduled) * 100) : 100;
    const avgRating = t.ratingsCount > 0 ? Number((t.ratingsSum / t.ratingsCount).toFixed(1)) : 5.0;
    return {
      ...t,
      completionRate,
      avgRating,
    };
  }).sort((a, b) => b.attended - a.attended);

  const totalSessionsDelivered = therapists.reduce((sum, t) => sum + t.attended, 0);
  const totalSessionsScheduled = therapists.reduce((sum, t) => sum + t.totalScheduled, 0);
  const overallCompletionRate = totalSessionsScheduled > 0 ? Math.round((totalSessionsDelivered / totalSessionsScheduled) * 100) : 100;

  return {
    therapists,
    summary: {
      totalTherapists: therapists.length,
      totalSessionsScheduled,
      totalSessionsDelivered,
      overallCompletionRate,
    },
  };
}

export async function getGstSummaryReport(
  params: { startDate?: string; endDate?: string; branchId?: number },
  _user: UserContext
) {
  const dateFilter: any = {};
  if (params.startDate) dateFilter.gte = parseBoundaryInTz(params.startDate, false, TIMEZONE);
  if (params.endDate) dateFilter.lte = parseBoundaryInTz(params.endDate, true, TIMEZONE);

  const orderWhere: any = { status: { not: 'cancelled' } };
  if (params.startDate || params.endDate) orderWhere.createdAt = dateFilter;
  if (params.branchId) orderWhere.branchId = params.branchId;

  const [orders, labs] = await Promise.all([
    prisma.order.findMany({
      where: orderWhere,
      include: {
        items: { include: { product: { select: { name: true, hsnCode: true } } } },
        customer: { select: { name: true, gstin: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.labInvestigation.findMany({
      where: {
        ...(params.startDate || params.endDate ? { orderedAt: dateFilter } : {}),
        ...(params.branchId ? { case: { branchId: params.branchId } } : {}),
        billingAmount: { gt: 0 },
      },
      include: {
        case: { include: { patient: { select: { name: true } } } },
      },
      orderBy: { orderedAt: 'desc' },
    }),
  ]);

  const hsnMap = new Map<
    string,
    { hsnSac: string; gstRate: number; taxableAmount: number; cgstAmount: number; sgstAmount: number; igstAmount: number; totalTax: number; totalAmount: number; count: number }
  >();

  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;
  let totalTax = 0;
  let totalAmount = 0;
  let b2bCount = 0;
  let b2bTaxable = 0;
  let b2cCount = 0;
  let b2cTaxable = 0;

  const invoices: any[] = [];

  for (const o of orders) {
    const taxable = Number(o.taxableAmount || o.subtotal || 0);
    const cgst = Number(o.cgstAmount || 0);
    const sgst = Number(o.sgstAmount || 0);
    const igst = Number(o.igstAmount || 0);
    const tax = Number(o.totalTax || 0);
    const grand = Number(o.totalAmount || 0);
    const gstin = o.customerGstin || o.customer?.gstin || null;

    totalTaxable += taxable;
    totalCgst += cgst;
    totalSgst += sgst;
    totalIgst += igst;
    totalTax += tax;
    totalAmount += grand;

    if (gstin) {
      b2bCount++;
      b2bTaxable += taxable;
    } else {
      b2cCount++;
      b2cTaxable += taxable;
    }

    invoices.push({
      id: `ORD-${o.id}`,
      invoiceNumber: o.orderNumber,
      date: o.createdAt,
      type: 'Order / Pharmacy',
      partyName: o.recipientName,
      partyGstin: gstin,
      placeOfSupply: o.placeOfSupply || 'Intra-State',
      isInterState: o.isInterState,
      taxableAmount: taxable,
      cgstAmount: cgst,
      sgstAmount: sgst,
      igstAmount: igst,
      totalTax: tax,
      totalAmount: grand,
    });

    for (const item of o.items) {
      const code = item.hsnCode || item.product?.hsnCode || 'UNCLASSIFIED';
      const rate = Number(item.gstRate || 0);
      const key = `${code}__${rate}`;
      const cur = hsnMap.get(key) || {
        hsnSac: code,
        gstRate: rate,
        taxableAmount: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        totalTax: 0,
        totalAmount: 0,
        count: 0,
      };
      cur.taxableAmount += Number(item.taxableAmount || item.totalPrice || 0);
      cur.cgstAmount += Number(item.cgstAmount || 0);
      cur.sgstAmount += Number(item.sgstAmount || 0);
      cur.igstAmount += Number(item.igstAmount || 0);
      cur.totalTax += Number(item.totalTax || 0);
      cur.totalAmount += Number(item.totalPrice || 0);
      cur.count += item.quantity;
      hsnMap.set(key, cur);
    }
  }

  for (const l of labs) {
    const taxable = Number(l.taxableAmount || l.billingAmount || 0);
    const cgst = Number(l.cgstAmount || 0);
    const sgst = Number(l.sgstAmount || 0);
    const igst = Number(l.igstAmount || 0);
    const tax = Number(l.totalTax || 0);
    const grand = Number(l.billingAmount || 0);

    totalTaxable += taxable;
    totalCgst += cgst;
    totalSgst += sgst;
    totalIgst += igst;
    totalTax += tax;
    totalAmount += grand;
    b2cCount++;
    b2cTaxable += taxable;

    invoices.push({
      id: `LAB-${l.id}`,
      invoiceNumber: `LAB-${l.id}`,
      date: l.orderedAt,
      type: 'Lab Investigation',
      partyName: l.case?.patient?.name || 'Patient',
      partyGstin: null,
      placeOfSupply: 'Intra-State',
      isInterState: false,
      taxableAmount: taxable,
      cgstAmount: cgst,
      sgstAmount: sgst,
      igstAmount: igst,
      totalTax: tax,
      totalAmount: grand,
    });

    const code = l.sacCode || '999312';
    const rate = Number(l.gstRate || 0);
    const key = `${code}__${rate}`;
    const cur = hsnMap.get(key) || {
      hsnSac: code,
      gstRate: rate,
      taxableAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      totalTax: 0,
      totalAmount: 0,
      count: 0,
    };
    cur.taxableAmount += taxable;
    cur.cgstAmount += cgst;
    cur.sgstAmount += sgst;
    cur.igstAmount += igst;
    cur.totalTax += tax;
    cur.totalAmount += grand;
    cur.count += 1;
    hsnMap.set(key, cur);
  }

  const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

  return {
    summary: {
      invoiceCount: invoices.length,
      taxableAmount: r2(totalTaxable),
      cgstAmount: r2(totalCgst),
      sgstAmount: r2(totalSgst),
      igstAmount: r2(totalIgst),
      totalTax: r2(totalTax),
      totalAmount: r2(totalAmount),
      b2bCount,
      b2bTaxable: r2(b2bTaxable),
      b2cCount,
      b2cTaxable: r2(b2cTaxable),
    },
    hsnSummary: Array.from(hsnMap.values()).map((h) => ({
      ...h,
      taxableAmount: r2(h.taxableAmount),
      cgstAmount: r2(h.cgstAmount),
      sgstAmount: r2(h.sgstAmount),
      igstAmount: r2(h.igstAmount),
      totalTax: r2(h.totalTax),
      totalAmount: r2(h.totalAmount),
    })),
    invoices,
  };
}

/**
 * 10. UPCOMING & DAILY BOOKINGS SCHEDULE REPORT
 * Shows patients booked to visit on today and future dates (filtered by Appointment.startsAt in Asia/Kolkata).
 */
export async function getDailyBookingsReport(
  params: BusinessReportDateParams & { telecallerId?: number },
  user: UserContext
) {
  const nowZoned = toZonedTime(new Date(), TIMEZONE);
  const todayStr = format(nowZoned, 'yyyy-MM-dd');

  const start = params.startDate
    ? parseBoundaryInTz(params.startDate, false, TIMEZONE)
    : parseBoundaryInTz(todayStr, false, TIMEZONE);
  const end = params.endDate
    ? parseBoundaryInTz(params.endDate, true, TIMEZONE)
    : null;

  const where: any = {
    startsAt: end ? { gte: start, lte: end } : { gte: start },
  };

  const roleCode = String(user.roleCode || '').toLowerCase();
  if (!['owner', 'admin', 'super_admin'].includes(roleCode)) {
    if (user.branchIds && user.branchIds.length > 0) {
      where.branchId = { in: user.branchIds };
    }
  }
  if (params.branchId) {
    where.branchId = params.branchId;
  }
  if (params.status === 'active') {
    where.status = { not: 'cancelled' };
  } else if (params.status && params.status !== 'all') {
    where.status = params.status;
  }

  const appointments = await prisma.appointment.findMany({
    where,
    orderBy: { startsAt: 'asc' },
    include: {
      branch: { select: { id: true, name: true } },
      lead: {
        select: {
          id: true,
          name: true,
          mobileNorm: true,
          ownerId: true,
          owner: { select: { id: true, name: true } },
          source: { select: { id: true, labelEn: true } },
        },
      },
      case: {
        select: {
          id: true,
          stage: true,
          patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
        },
      },
    },
  });

  // Resolve Appointment.createdBy user names in one batch query
  const creatorIds = Array.from(
    new Set(appointments.map((a: any) => a.createdBy).filter((id: any): id is number => typeof id === 'number'))
  );
  const creators = creatorIds.length > 0
    ? await prisma.user.findMany({
        where: { id: { in: creatorIds } },
        select: { id: true, name: true },
      })
    : [];
  const creatorMap = new Map<number, string>(creators.map((u: any) => [u.id, u.name]));

  const mapped = appointments.map((a: any) => {
    const bookedZoned = toZonedTime(a.createdAt, TIMEZONE);
    const apptZoned = toZonedTime(a.startsAt, TIMEZONE);
    const visitDateKey = format(apptZoned, 'yyyy-MM-dd');
    const visitDateLabel = format(apptZoned, 'dd MMM yyyy (EEE)');
    const bookedAt = format(bookedZoned, 'dd MMM yyyy, hh:mm a');
    const appointmentDate = format(apptZoned, 'dd MMM yyyy, hh:mm a');

    const telecallerId: number | null = a.createdBy ?? a.lead?.ownerId ?? null;
    const telecallerName: string =
      (a.createdBy && creatorMap.get(a.createdBy)) ||
      a.lead?.owner?.name ||
      'System / Direct';

    const rawPhone = a.case?.patient?.mobileNorm || a.lead?.mobileNorm || '';
    const phone = rawPhone ? (user.maskPhone ? maskPhoneNumber(rawPhone) : rawPhone) : '-';

    return {
      id: a.id,
      leadId: a.leadId,
      caseId: a.caseId,
      bookedDateKey: visitDateKey,
      bookedDateLabel: visitDateLabel,
      bookedAt,
      appointmentDate,
      patientName: a.case?.patient?.name || a.lead?.name || 'Unknown Patient',
      patientCode: a.case?.patient?.patientCode || null,
      phone,
      telecallerId,
      telecallerName,
      doctorName: a.doctorName || 'Unspecified',
      consultationMode: a.consultationMode === 'online' ? 'online' : 'in_person',
      meetingLink: a.meetingLink || null,
      status: a.status,
      source: a.lead?.source?.labelEn || 'Direct / Walk-in',
      branchName: a.branch?.name || '-',
    };
  });

  // Distinct telecallers list (from all bookings in date range before telecaller filter)
  const telecallerOptionsMap = new Map<number, string>();
  for (const b of mapped) {
    if (b.telecallerId) {
      telecallerOptionsMap.set(b.telecallerId, b.telecallerName);
    }
  }
  const telecallers = Array.from(telecallerOptionsMap.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const bookings = params.telecallerId
    ? mapped.filter((b) => b.telecallerId === params.telecallerId)
    : mapped;

  // Day-by-Day summary (by scheduled visit date)
  const dailyMap = new Map<
    string,
    {
      dateKey: string;
      dateLabel: string;
      totalBookings: number;
      booked: number;
      visited: number;
      missed: number;
      cancelled: number;
    }
  >();

  // Telecaller summary
  const tcMap = new Map<
    string,
    {
      telecallerId: number | null;
      telecallerName: string;
      totalBookings: number;
      booked: number;
      visited: number;
      missed: number;
      cancelled: number;
    }
  >();

  let visitedCount = 0;
  let bookedCount = 0;
  let missedCount = 0;
  let cancelledCount = 0;

  for (const b of bookings) {
    if (b.status === 'visited') visitedCount++;
    else if (b.status === 'booked') bookedCount++;
    else if (b.status === 'missed') missedCount++;
    else if (b.status === 'cancelled') cancelledCount++;

    const dayCur = dailyMap.get(b.bookedDateKey) || {
      dateKey: b.bookedDateKey,
      dateLabel: b.bookedDateLabel,
      totalBookings: 0,
      booked: 0,
      visited: 0,
      missed: 0,
      cancelled: 0,
    };
    dayCur.totalBookings++;
    if (b.status === 'visited') dayCur.visited++;
    else if (b.status === 'booked') dayCur.booked++;
    else if (b.status === 'missed') dayCur.missed++;
    else if (b.status === 'cancelled') dayCur.cancelled++;
    dailyMap.set(b.bookedDateKey, dayCur);

    const tcKey = `${b.telecallerId ?? 'none'}:${b.telecallerName}`;
    const tcCur = tcMap.get(tcKey) || {
      telecallerId: b.telecallerId,
      telecallerName: b.telecallerName,
      totalBookings: 0,
      booked: 0,
      visited: 0,
      missed: 0,
      cancelled: 0,
    };
    tcCur.totalBookings++;
    if (b.status === 'visited') tcCur.visited++;
    else if (b.status === 'booked') tcCur.booked++;
    else if (b.status === 'missed') tcCur.missed++;
    else if (b.status === 'cancelled') tcCur.cancelled++;
    tcMap.set(tcKey, tcCur);
  }

  // Sort upcoming visit days chronologically (earliest/today first)
  const dailySummary = Array.from(dailyMap.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const telecallerSummary = Array.from(tcMap.values()).sort((a, b) => b.totalBookings - a.totalBookings);

  return {
    summary: {
      totalBookings: bookings.length,
      activeBookings: bookedCount + visitedCount,
      bookedCount,
      visitedCount,
      missedCount,
      cancelledCount,
      uniqueTelecallers: telecallerSummary.length,
    },
    dailySummary,
    telecallerSummary,
    telecallers,
    bookings,
  };
}

/**
 * 11. CAMP & EVENT ATTENDANCE REPORT
 * Supports per-camp attendance export and repeat attendee lookup by mobile number across multiple camps.
 */
export async function getCampReport(
  params: {
    campId?: number;
    branchId?: number;
    attendanceStatus?: string;
    search?: string;
  },
  user: UserContext
) {
  const campWhere: any = { archivedAt: null };
  if (params.branchId) {
    campWhere.branchId = params.branchId;
  } else {
    const roleCode = String(user.roleCode || '').toLowerCase();
    if (!['owner', 'admin', 'super_admin'].includes(roleCode) && user.branchIds?.length) {
      campWhere.OR = [{ branchId: null }, { branchId: { in: user.branchIds } }];
    }
  }

  const camps = await prisma.camp.findMany({
    where: campWhere,
    orderBy: [{ isActive: 'desc' }, { campDate: 'desc' }],
    select: {
      id: true,
      name: true,
      campDate: true,
      location: true,
      guest: true,
      programs: true,
      isActive: true,
    },
  });

  const regWhere: any = {
    camp: campWhere,
  };
  if (params.campId) {
    regWhere.campId = params.campId;
  }
  if (params.attendanceStatus && params.attendanceStatus !== 'all') {
    regWhere.attendanceStatus = params.attendanceStatus;
  }

  const rawRegs = await prisma.campRegistration.findMany({
    where: regWhere,
    orderBy: [{ camp: { campDate: 'desc' } }, { createdAt: 'desc' }],
    include: {
      camp: { select: { id: true, name: true, campDate: true, location: true } },
      telecaller: { select: { id: true, name: true } },
      lead: {
        select: {
          id: true,
          name: true,
          mobile: true,
          mobileNorm: true,
          concern: true,
          status: true,
          owner: { select: { id: true, name: true } },
        },
      },
    },
  });

  const searchQ = (params.search || '').trim().toLowerCase();
  const digitsQ = (params.search || '').replace(/\D/g, '');

  const registrations = rawRegs
    .map((r: any) => {
      const rawPhone = r.lead?.mobileNorm || r.lead?.mobile || '';
      const maskedPhone = rawPhone ? (user.maskPhone ? maskPhoneNumber(rawPhone) : rawPhone) : '-';
      return {
        id: r.id,
        campId: r.campId,
        campName: r.camp?.name || '-',
        campDate: r.camp?.campDate ? format(toZonedTime(r.camp.campDate, TIMEZONE), 'dd MMM yyyy') : '-',
        campLocation: r.camp?.location || '-',
        leadId: r.leadId,
        patientName: r.lead?.name || 'Unknown',
        rawPhone,
        phone: maskedPhone,
        telecallerName: r.telecaller?.name || r.lead?.owner?.name || 'Unassigned',
        attendanceStatus: r.attendanceStatus,
        attendedAt: r.attendedAt ? format(toZonedTime(r.attendedAt, TIMEZONE), 'dd MMM yyyy, hh:mm a') : '-',
        movedToFollowup: Boolean(r.movedToFollowup),
        concern: r.lead?.concern || '',
        leadStatus: r.lead?.status || '',
      };
    })
    .filter((row: any) => {
      if (!searchQ && !digitsQ) return true;
      const hay = `${row.patientName} ${row.rawPhone} ${row.telecallerName} ${row.campName}`.toLowerCase();
      if (hay.includes(searchQ)) return true;
      if (digitsQ && row.rawPhone.replace(/\D/g, '').includes(digitsQ)) return true;
      return false;
    });

  // Compute Repeat Camp Attendees across ALL camps (grouped by normalized mobile number)
  const allAttendedRegs = await prisma.campRegistration.findMany({
    where: {
      camp: campWhere,
      attendanceStatus: 'attended',
    },
    orderBy: [{ camp: { campDate: 'desc' } }],
    include: {
      camp: { select: { id: true, name: true, campDate: true, location: true } },
      lead: { select: { id: true, name: true, mobileNorm: true, mobile: true } },
    },
  });

  const byMobile = new Map<
    string,
    {
      mobileNorm: string;
      phone: string;
      patientName: string;
      leadIds: number[];
      camps: Array<{ campId: number; campName: string; campDate: string; location: string }>;
    }
  >();

  for (const r of allAttendedRegs) {
    const raw = (r.lead?.mobileNorm || r.lead?.mobile || '').trim();
    if (!raw) continue;
    const key = raw.replace(/\D/g, '').slice(-10) || raw;
    const existing = byMobile.get(key) || {
      mobileNorm: raw,
      phone: user.maskPhone ? maskPhoneNumber(raw) : raw,
      patientName: r.lead?.name || 'Unknown',
      leadIds: [],
      camps: [],
    };
    if (r.leadId && !existing.leadIds.includes(r.leadId)) {
      existing.leadIds.push(r.leadId);
    }
    if (!existing.camps.some((c) => c.campId === r.campId)) {
      existing.camps.push({
        campId: r.campId,
        campName: r.camp?.name || '-',
        campDate: r.camp?.campDate ? format(toZonedTime(r.camp.campDate, TIMEZONE), 'dd MMM yyyy') : '-',
        location: r.camp?.location || '-',
      });
    }
    byMobile.set(key, existing);
  }

  let repeatAttendees = Array.from(byMobile.values())
    .map((entry) => ({
      ...entry,
      campsAttendedCount: entry.camps.length,
      campsSummary: entry.camps.map((c) => `${c.campName} (${c.campDate})`).join(', '),
    }))
    .sort((a, b) => b.campsAttendedCount - a.campsAttendedCount);

  if (searchQ || digitsQ) {
    // When searching by mobile/name, show any matching person who attended >= 1 camp; otherwise >= 2 camps
    repeatAttendees = repeatAttendees.filter((entry) => {
      const hay = `${entry.patientName} ${entry.mobileNorm} ${entry.campsSummary}`.toLowerCase();
      if (searchQ && hay.includes(searchQ)) return true;
      if (digitsQ && entry.mobileNorm.replace(/\D/g, '').includes(digitsQ)) return true;
      return false;
    });
  } else {
    repeatAttendees = repeatAttendees.filter((entry) => entry.campsAttendedCount >= 2);
  }

  const totalRegistered = registrations.length;
  const attendedCount = registrations.filter((r: any) => r.attendanceStatus === 'attended').length;
  const absentCount = registrations.filter((r: any) => r.attendanceStatus === 'absent').length;
  const pendingCount = registrations.filter((r: any) => r.attendanceStatus === 'registered').length;
  const movedToFollowupCount = registrations.filter((r: any) => r.movedToFollowup).length;

  return {
    camps,
    summary: {
      totalRegistered,
      attendedCount,
      absentCount,
      pendingCount,
      movedToFollowupCount,
      repeatAttendeesCount: repeatAttendees.length,
    },
    registrations: registrations.map(({ rawPhone: _r, ...rest }: any) => rest),
    repeatAttendees: repeatAttendees.map(({ mobileNorm: _m, ...rest }: any) => rest),
  };
}

/**
 * 12. FINANCIAL YEAR (APRIL - MARCH) ACCOUNTS & P&L REPORT
 */
export async function getFinancialYearReport(
  params: { fyStartYear?: number; branchId?: number },
  user: UserContext
) {
  const zonedNow = toZonedTime(new Date(), TIMEZONE);
  const defaultFyStart = zonedNow.getMonth() >= 3 ? zonedNow.getFullYear() : zonedNow.getFullYear() - 1;
  const fyStartYear = params.fyStartYear && params.fyStartYear >= 2000 ? params.fyStartYear : defaultFyStart;

  const startStr = `${fyStartYear}-04-01`;
  const endStr = `${fyStartYear + 1}-03-31`;
  const start = parseBoundaryInTz(startStr, false, TIMEZONE);
  const end = parseBoundaryInTz(endStr, true, TIMEZONE);

  const branchWhere = getUserBranchWhere(user, params.branchId);
  const branchFilter = branchWhere !== undefined ? { branchId: branchWhere } : {};

  const [payments, expenses, invoices] = await Promise.all([
    prisma.payment.findMany({
      where: {
        paymentDate: { gte: start, lte: end },
        invoice: { status: { not: 'void' } },
        ...branchFilter,
      },
      select: { amount: true, paymentType: true, paymentMethod: true, paymentDate: true },
    }),
    prisma.accountExpense.findMany({
      where: {
        expenseDate: { gte: start, lte: end },
        ...branchFilter,
      },
      select: { amount: true, category: true, expenseDate: true },
    }),
    prisma.invoice.findMany({
      where: {
        issueDate: { gte: start, lte: end },
        status: { not: 'void' },
        ...branchFilter,
      },
      select: { totalAmount: true, totalTax: true, balanceDue: true, issueDate: true },
    }),
  ]);

  const monthNames = [
    'April', 'May', 'June', 'July', 'August', 'September',
    'October', 'November', 'December', 'January', 'February', 'March',
  ];

  // Build 12 buckets: Apr (idx 0, calMonth 3) -> Mar (idx 11, calMonth 2)
  const months = monthNames.map((name, idx) => {
    const calMonth = (idx + 3) % 12;
    const calYear = idx < 9 ? fyStartYear : fyStartYear + 1;
    const quarter = idx < 3 ? 'Q1' : idx < 6 ? 'Q2' : idx < 9 ? 'Q3' : 'Q4';
    return {
      index: idx + 1,
      quarter,
      monthName: `${name} ${calYear}`,
      shortLabel: `${name.slice(0, 3)} ${String(calYear).slice(-2)}`,
      calMonth,
      calYear,
      inflows: 0,
      expenses: 0,
      refunds: 0,
      netCashflow: 0,
      invoiceCount: 0,
      invoicedAmount: 0,
      taxCollected: 0,
    };
  });

  const getMonthIdx = (d: Date) => {
    const zd = toZonedTime(d, TIMEZONE);
    const m = zd.getMonth();
    return m >= 3 ? m - 3 : m + 9;
  };

  let totalInflows = 0;
  let totalRefunds = 0;
  let totalExpenses = 0;
  let totalTax = 0;
  let totalInvoiced = 0;
  let pendingReceivables = 0;
  const expenseByCategory: Record<string, number> = {};
  const methodBreakdown: Record<string, number> = {};

  for (const p of payments) {
    const amt = Number(p.amount || 0);
    const idx = getMonthIdx(p.paymentDate);
    const bucket = months[idx];
    if (p.paymentType === 'refund') {
      totalRefunds += amt;
      if (bucket) bucket.refunds = round2(bucket.refunds + amt);
    } else {
      totalInflows += amt;
      methodBreakdown[p.paymentMethod] = round2((methodBreakdown[p.paymentMethod] || 0) + amt);
      if (bucket) bucket.inflows = round2(bucket.inflows + amt);
    }
  }

  for (const e of expenses) {
    const amt = Number(e.amount || 0);
    totalExpenses += amt;
    expenseByCategory[e.category] = round2((expenseByCategory[e.category] || 0) + amt);
    const idx = getMonthIdx(e.expenseDate);
    const bucket = months[idx];
    if (bucket) bucket.expenses = round2(bucket.expenses + amt);
  }

  for (const inv of invoices) {
    const amt = Number(inv.totalAmount || 0);
    const tax = Number(inv.totalTax || 0);
    const due = Number(inv.balanceDue || 0);
    totalInvoiced += amt;
    totalTax += tax;
    pendingReceivables += due;
    const idx = getMonthIdx(inv.issueDate);
    const bucket = months[idx];
    if (bucket) {
      bucket.invoiceCount += 1;
      bucket.invoicedAmount = round2(bucket.invoicedAmount + amt);
      bucket.taxCollected = round2(bucket.taxCollected + tax);
    }
  }

  for (const m of months) {
    m.netCashflow = round2(m.inflows - m.expenses - m.refunds);
  }

  const quarters = ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => {
    const qMonths = months.filter((m) => m.quarter === q);
    const inflows = round2(qMonths.reduce((s, m) => s + m.inflows, 0));
    const qExpenses = round2(qMonths.reduce((s, m) => s + m.expenses, 0));
    const refunds = round2(qMonths.reduce((s, m) => s + m.refunds, 0));
    const taxCollected = round2(qMonths.reduce((s, m) => s + m.taxCollected, 0));
    const rangeLabel =
      q === 'Q1' ? 'Apr–Jun' : q === 'Q2' ? 'Jul–Sep' : q === 'Q3' ? 'Oct–Dec' : 'Jan–Mar';
    return {
      quarter: q,
      rangeLabel,
      inflows,
      expenses: qExpenses,
      refunds,
      netCashflow: round2(inflows - qExpenses - refunds),
      taxCollected,
    };
  });

  return {
    fyStartYear,
    fyLabel: `FY ${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`,
    startDate: startStr,
    endDate: endStr,
    summary: {
      totalInflows: round2(totalInflows),
      totalExpenses: round2(totalExpenses),
      totalRefunds: round2(totalRefunds),
      netCashflow: round2(totalInflows - totalExpenses - totalRefunds),
      totalInvoiced: round2(totalInvoiced),
      totalTax: round2(totalTax),
      pendingReceivables: round2(pendingReceivables),
    },
    quarters,
    months,
    expenseByCategory,
    methodBreakdown,
  };
}
