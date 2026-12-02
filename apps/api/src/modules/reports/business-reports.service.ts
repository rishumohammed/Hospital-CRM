import { prisma } from '../../database/client';
import { UserContext, scopeWhere } from '../rbac/scope';
import { Permissions, LeadStatuses } from '@hospital-crm/shared';
import { toZonedTime, fromZonedTime } from 'date-fns-tz';
import { startOfDay, endOfDay, format } from 'date-fns';

const TIMEZONE = 'Asia/Kolkata';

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
    start = fromZonedTime(startOfDay(new Date(startDate)), TIMEZONE);
    end = fromZonedTime(endOfDay(new Date(endDate)), TIMEZONE);
  } else if (startDate && !endDate) {
    start = fromZonedTime(startOfDay(new Date(startDate)), TIMEZONE);
    end = fromZonedTime(endOfDay(new Date(startDate)), TIMEZONE);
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

  const staff = await prisma.user.findMany({
    where: {
      status: 'active',
      role: {
        code: {
          in: ['support_telecaller', 'caller', 'counselor', 'product_sales_executive', 'receptionist', 'telecaller_manager'],
        },
      },
      ...(params.userId ? { id: params.userId } : {}),
      ...(params.branchId ? { userBranches: { some: { branchId: params.branchId } } } : {}),
    },
    select: { id: true, name: true, email: true, role: { select: { code: true, name: true } } },
    orderBy: { name: 'asc' },
  });

  const staffRows = await Promise.all(
    staff.map(async (tc) => {
      const calls = await prisma.interaction.findMany({
        where: {
          userId: tc.id,
          type: { in: ['call', 'aftercare_call'] },
          createdAt: { gte: start, lte: end },
          archivedAt: null,
          ...(params.branchId ? { lead: { branchId: params.branchId } } : {}),
        },
        select: { id: true, leadId: true },
      });

      const totalCalls = calls.length;
      const uniqueLeadsContacted = new Set(calls.map((c) => c.leadId).filter(Boolean)).size;

      const [callbacksDue, callbacksDone] = await Promise.all([
        prisma.task.count({
          where: {
            ownerId: tc.id,
            dueAt: { gte: start, lte: end },
            NOT: { title: { startsWith: 'Inquiry Call:' } },
          },
        }),
        prisma.task.count({
          where: {
            ownerId: tc.id,
            completedAt: { gte: start, lte: end },
            status: 'done',
            NOT: { title: { startsWith: 'Inquiry Call:' } },
          },
        }),
      ]);

      const appointmentsBooked = await prisma.appointment.count({
        where: {
          createdAt: { gte: start, lte: end },
          OR: [{ createdBy: tc.id }, { lead: { ownerId: tc.id } }],
          ...(params.branchId ? { branchId: params.branchId } : {}),
        },
      });

      const patientsVisited = await prisma.appointment.count({
        where: {
          startsAt: { gte: start, lte: end },
          status: 'visited',
          OR: [{ createdBy: tc.id }, { lead: { ownerId: tc.id } }],
          ...(params.branchId ? { branchId: params.branchId } : {}),
        },
      });

      const callbackCompliance = callbacksDue > 0 ? Number(((callbacksDone / callbacksDue) * 100).toFixed(1)) : 100;
      const bookingRatio = uniqueLeadsContacted > 0
        ? Number(((appointmentsBooked / Math.max(uniqueLeadsContacted, appointmentsBooked)) * 100).toFixed(1))
        : 0;
      const visitRatio = appointmentsBooked > 0
        ? Number(((patientsVisited / Math.max(appointmentsBooked, patientsVisited)) * 100).toFixed(1))
        : 0;
      const leadsToVisitRatio = uniqueLeadsContacted > 0
        ? Number(((patientsVisited / Math.max(uniqueLeadsContacted, patientsVisited)) * 100).toFixed(1))
        : 0;

      return {
        user: tc,
        totalCalls,
        uniqueLeadsContacted,
        callbacksDue,
        callbacksDone,
        callbackCompliance,
        appointmentsBooked,
        patientsVisited,
        bookingRatio,
        visitRatio,
        leadsToVisitRatio,
      };
    })
  );

  staffRows.sort((a, b) => b.totalCalls - a.totalCalls);

  const totals = staffRows.reduce(
    (acc, r) => ({
      totalCalls: acc.totalCalls + r.totalCalls,
      uniqueLeadsContacted: acc.uniqueLeadsContacted + r.uniqueLeadsContacted,
      callbacksDue: acc.callbacksDue + r.callbacksDue,
      callbacksDone: acc.callbacksDone + r.callbacksDone,
      appointmentsBooked: acc.appointmentsBooked + r.appointmentsBooked,
      patientsVisited: acc.patientsVisited + r.patientsVisited,
      callbackCompliance: 0,
      bookingRatio: 0,
      visitRatio: 0,
      leadsToVisitRatio: 0,
    }),
    {
      totalCalls: 0,
      uniqueLeadsContacted: 0,
      callbacksDue: 0,
      callbacksDone: 0,
      appointmentsBooked: 0,
      patientsVisited: 0,
      callbackCompliance: 0,
      bookingRatio: 0,
      visitRatio: 0,
      leadsToVisitRatio: 0,
    }
  );

  if (totals.callbacksDue > 0) {
    totals.callbackCompliance = Number(((totals.callbacksDone / totals.callbacksDue) * 100).toFixed(1));
  }
  if (totals.uniqueLeadsContacted > 0) {
    totals.bookingRatio = Number(((totals.appointmentsBooked / totals.uniqueLeadsContacted) * 100).toFixed(1));
    totals.leadsToVisitRatio = Number(((totals.patientsVisited / totals.uniqueLeadsContacted) * 100).toFixed(1));
  }
  if (totals.appointmentsBooked > 0) {
    totals.visitRatio = Number(((totals.patientsVisited / totals.appointmentsBooked) * 100).toFixed(1));
  }

  return {
    period: {
      startDate: format(toZonedTime(start, TIMEZONE), 'yyyy-MM-dd'),
      endDate: format(toZonedTime(end, TIMEZONE), 'yyyy-MM-dd'),
    },
    totals,
    telecallers: staffRows,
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
    team: 'treatment_followup',
    ...scopeWhere(user, 'case', Permissions.FOLLOWUP_REPORT),
  };

  if (params.branchId) where.branchId = params.branchId;
  if (params.doctorId) where.treatingDoctorId = params.doctorId;
  if (params.risk && params.risk !== 'all') where.adherenceRisk = params.risk;

  const cases = await prisma.case.findMany({
    where,
    include: {
      patient: { select: { id: true, name: true, patientCode: true, mobileNorm: true } },
      branch: { select: { id: true, name: true } },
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
  const avgAttendance = caseRows.length > 0
    ? Math.round(caseRows.reduce((sum, r) => sum + r.attendanceRate, 0) / caseRows.length)
    : 100;

  return {
    totals: {
      totalCourses: caseRows.length,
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

  const orders = await prisma.order.findMany({
    where: orderWhere,
    include: {
      customer: { select: { id: true, name: true, phoneNorm: true, city: true } },
      items: {
        include: {
          product: { select: { id: true, name: true, sku: true, price: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const skuMap: Record<string, { name: string; sku: string; unitsSold: number; totalRevenue: number }> = {};

  const orderRows = orders.map((o) => {
    const itemsSummary = o.items.map((it) => `${it.product?.name || 'Item'} (${it.quantity})`).join(', ');

    for (const it of o.items) {
      const pName = it.product?.name || 'Unknown Product';
      const sku = it.product?.sku || 'SKU';
      if (!skuMap[sku]) {
        skuMap[sku] = { name: pName, sku, unitsSold: 0, totalRevenue: 0 };
      }
      skuMap[sku].unitsSold += it.quantity;
      skuMap[sku].totalRevenue += Number(it.unitPrice) * it.quantity;
    }

    return {
      id: o.id,
      orderNumber: o.orderNumber,
      date: format(toZonedTime(o.createdAt, TIMEZONE), 'dd MMM yyyy, hh:mm a'),
      customerName: o.customer.name,
      mobile: o.customer.phoneNorm,
      city: o.customer.city || 'Kerala',
      status: o.status,
      paymentMethod: o.paymentMethod,
      totalAmount: Number(o.totalAmount),
      itemsCount: o.items.length,
      itemsSummary,
    };
  });

  const skuList = Object.values(skuMap).sort((a, b) => b.totalRevenue - a.totalRevenue);

  const totals = {
    totalOrders: orders.length,
    grossRevenue: orderRows.reduce((sum, r) => sum + r.totalAmount, 0),
    deliveredOrders: orderRows.filter((r) => r.status === 'delivered').length,
    dispatchedOrders: orderRows.filter((r) => r.status === 'dispatched').length,
    cancelledOrders: orderRows.filter((r) => r.status === 'cancelled').length,
    pendingOrders: orderRows.filter((r) => ['order_received', 'packed'].includes(r.status)).length,
  };

  return {
    period: {
      startDate: format(toZonedTime(start, TIMEZONE), 'yyyy-MM-dd'),
      endDate: format(toZonedTime(end, TIMEZONE), 'yyyy-MM-dd'),
    },
    totals,
    topProducts: skuList.slice(0, 8),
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
    telecaller: {
      totalCalls: callsCount,
      uniqueLeads: uniqueLeadsCount,
      callbackCompliance: callbackDoneRate,
      appointmentsBooked: bookedConsultations,
      leadsToVisitRate,
    },
    therapy: {
      totalCourses,
      avgAttendanceRate: avgAttendance,
      highRiskCount,
      onTrackCount: Math.max(0, totalCourses - highRiskCount),
    },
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
  };
}

/**
 * 8. THERAPIST PERFORMANCE & PRODUCTIVITY AUDIT REPORT
 */
export async function getTherapistPerformanceReport(
  params: BusinessReportDateParams,
  user: UserContext
) {
  const { start, end } = resolveDateBoundaries(params.startDate, params.endDate);
  const branchFilter = params.branchId ? { case: { branchId: params.branchId } } : {};

  // Fetch all scheduled visits within date boundaries
  const visits = await prisma.scheduledVisit.findMany({
    where: {
      scheduledDate: { gte: start, lte: end },
      ...branchFilter,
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
  if (params.startDate) dateFilter.gte = new Date(params.startDate);
  if (params.endDate) {
    const end = new Date(params.endDate);
    end.setHours(23, 59, 59, 999);
    dateFilter.lte = end;
  }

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
