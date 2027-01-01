import { prisma } from '../../database/client';
import { parseBoundaryInTz } from '../../utils/date';
import { UserContext, scopeWhere } from '../rbac/scope';
import { Permissions, calculateLineGst } from '@hospital-crm/shared';
import { recordAuditLog } from '../audit/audit.service';

export interface OrderLabInput {
  testName: string;
  category?: 'blood_test' | 'scan' | 'x_ray' | 'urine' | 'other';
  billingAmount?: number;
  sacCode?: string;
  gstRate?: number;
  taxInclusive?: boolean;
  provider?: 'in_house' | 'referral_partner';
  clinicalNotes?: string;
  paymentStatus?: 'pending' | 'paid';
  paymentMethod?: 'cash' | 'upi' | 'card';
}

export interface ListHospitalLabsQuery {
  status?: string;
  category?: string;
  branchId?: number;
  paymentStatus?: string;
  provider?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface UpdateLabInput {
  testName?: string;
  category?: 'blood_test' | 'scan' | 'x_ray' | 'urine' | 'other';
  status?: 'ordered' | 'sample_collected' | 'report_uploaded' | 'reviewed';
  reportUrl?: string | null;
  reportFileName?: string | null;
  billingAmount?: number;
  sacCode?: string;
  gstRate?: number;
  taxInclusive?: boolean;
  paymentStatus?: 'pending' | 'paid';
  paymentMethod?: 'cash' | 'upi' | 'card' | null;
  clinicalNotes?: string | null;
  doctorReview?: string | null;
}

export async function listCaseLabs(caseId: number, user: UserContext): Promise<any[]> {
  // Authorize user to view case
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', Permissions.CASE_VIEW),
    },
  });

  if (!patientCase) {
    const err = new Error('Case not found or access denied');
    (err as any).statusCode = 404;
    throw err;
  }

  return prisma.labInvestigation.findMany({
    where: { caseId },
    include: {
      orderedBy: {
        select: { id: true, name: true, email: true },
      },
      _count: {
        select: { materialsUsed: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

function generatePatientCode(): string {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const timePart = Date.now().toString().slice(-5);
  const randPart = Math.floor(100 + Math.random() * 900);
  return `PAT-${yearMonth}-${timePart}${randPart}`;
}

export interface WalkInLabPatientInput {
  name: string;
  mobile: string;
  branchId?: number;
}

export async function createWalkInLabCase(
  walkIn: WalkInLabPatientInput,
  user: UserContext
): Promise<number> {
  const digits = walkIn.mobile.replace(/\D/g, '');
  const mobileNorm = digits.length >= 10 ? digits.slice(-10) : digits;
  if (mobileNorm.length < 6) {
    const err = new Error('Please enter a valid mobile number');
    (err as any).statusCode = 400;
    throw err;
  }

  let branchId: number | undefined = walkIn.branchId || user.branchIds?.[0];
  if (!branchId) {
    const firstBranch = await prisma.branch.findFirst({
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    branchId = firstBranch?.id;
  }
  if (!branchId) {
    const err = new Error('No active branch found for walk-in lab order');
    (err as any).statusCode = 400;
    throw err;
  }

  let dept = await prisma.department.findFirst({
    where: { active: true },
    orderBy: [{ sort: 'asc' }, { id: 'asc' }],
    select: { id: true },
  });
  if (!dept) {
    dept = await prisma.department.findFirst({
      orderBy: { id: 'asc' },
      select: { id: true },
    });
  }
  if (!dept) {
    const err = new Error('No department configured for walk-in lab order');
    (err as any).statusCode = 400;
    throw err;
  }

  const newCase = await prisma.$transaction(async (tx) => {
    const candidates = await tx.patient.findMany({
      where: { mobileNorm, branchId: branchId!, archivedAt: null },
    });
    let patient =
      candidates.find((p) => p.name.trim().toLowerCase() === walkIn.name.trim().toLowerCase()) || null;

    if (!patient) {
      patient = await tx.patient.create({
        data: {
          patientCode: generatePatientCode(),
          name: walkIn.name.trim(),
          mobileNorm,
          language: 'en',
          branchId: branchId!,
        },
      });
    }

    return tx.case.create({
      data: {
        patientId: patient.id,
        branchId: branchId!,
        departmentId: dept!.id,
        consultationLayer: 'done',
        stage: 'lab_only',
        careType: 'lab_only',
        setting: 'opd',
        team: 'labs',
        ownerId: user.id,
        advisedAdmission: false,
      },
      select: { id: true },
    });
  });

  return newCase.id;
}

export async function orderLabInvestigation(
  caseId: number,
  input: OrderLabInput,
  user: UserContext,
  ip?: string,
  userAgent?: string
): Promise<any> {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', Permissions.CASE_EDIT),
    },
    include: { patient: true },
  });

  if (!patientCase) {
    const err = new Error('Case not found or access denied');
    (err as any).statusCode = 404;
    throw err;
  }

  const rawAmount = Number(input.billingAmount || 0);
  const gstRate = Number(input.gstRate || 0);
  const taxInclusive = input.taxInclusive !== false;
  const gst = calculateLineGst({
    unitPrice: rawAmount,
    quantity: 1,
    gstRate,
    taxInclusive,
    isInterState: false,
  });

  const lab = await prisma.labInvestigation.create({
    data: {
      caseId,
      testName: input.testName.trim(),
      category: input.category || 'blood_test',
      orderedById: user.id,
      status: 'ordered',
      billingAmount: gst.lineTotal,
      sacCode: input.sacCode || '999312',
      gstRate,
      taxInclusive,
      taxableAmount: gst.taxableAmount,
      cgstAmount: gst.cgstAmount,
      sgstAmount: gst.sgstAmount,
      igstAmount: gst.igstAmount,
      totalTax: gst.totalTax,
      paymentStatus: input.paymentStatus || 'pending',
      paymentMethod: input.paymentMethod || null,
      provider: input.provider || 'in_house',
      clinicalNotes: input.clinicalNotes || null,
      orderedAt: new Date(),
    },
    include: {
      orderedBy: {
        select: { id: true, name: true, email: true },
      },
      _count: {
        select: { materialsUsed: true },
      },
    },
  });

  // Log interaction on Case timeline
  await prisma.interaction.create({
    data: {
      type: 'note',
      direction: 'inbound',
      userId: user.id,
      caseId,
      note: `Diagnostic Investigation Ordered: ${lab.testName} (${lab.category.replace('_', ' ').toUpperCase()}). Billing: ₹${Number(lab.billingAmount).toLocaleString('en-IN')}${lab.clinicalNotes ? ' | Notes: ' + lab.clinicalNotes : ''}`,
      occurredAt: new Date(),
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'LAB_INVESTIGATION_ORDERED',
    entity: 'lab_investigation',
    entityId: lab.id,
    after: { testName: lab.testName, caseId, billingAmount: lab.billingAmount },
    ip,
    userAgent,
  });

  return lab;
}

export async function updateLabInvestigation(
  labId: number,
  input: UpdateLabInput,
  user: UserContext,
  ip?: string,
  userAgent?: string
): Promise<any> {
  const lab = await prisma.labInvestigation.findUnique({
    where: { id: labId },
    include: { case: true },
  });

  if (!lab) {
    const err = new Error('Lab investigation not found');
    (err as any).statusCode = 404;
    throw err;
  }

  // Authorize user against case
  const authorizedCase = await prisma.case.findFirst({
    where: {
      id: lab.caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', Permissions.CASE_EDIT),
    },
  });

  if (!authorizedCase) {
    const err = new Error('Access denied to update lab investigation');
    (err as any).statusCode = 403;
    throw err;
  }

  const updateData: any = { updatedAt: new Date() };
  if (input.testName !== undefined) updateData.testName = input.testName;
  if (input.category !== undefined) updateData.category = input.category;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.reportUrl !== undefined) updateData.reportUrl = input.reportUrl;
  if (input.reportFileName !== undefined) updateData.reportFileName = input.reportFileName;
  if (
    input.billingAmount !== undefined ||
    input.gstRate !== undefined ||
    input.taxInclusive !== undefined ||
    input.sacCode !== undefined
  ) {
    const baseAmount = input.billingAmount !== undefined ? Number(input.billingAmount) : Number(lab.billingAmount || 0);
    const gstRate = input.gstRate !== undefined ? Number(input.gstRate) : Number(lab.gstRate || 0);
    const taxInclusive = input.taxInclusive !== undefined ? input.taxInclusive : lab.taxInclusive;
    const gst = calculateLineGst({
      unitPrice: baseAmount,
      quantity: 1,
      gstRate,
      taxInclusive,
      isInterState: false,
    });
    updateData.billingAmount = gst.lineTotal;
    updateData.gstRate = gstRate;
    updateData.taxInclusive = taxInclusive;
    updateData.taxableAmount = gst.taxableAmount;
    updateData.cgstAmount = gst.cgstAmount;
    updateData.sgstAmount = gst.sgstAmount;
    updateData.igstAmount = gst.igstAmount;
    updateData.totalTax = gst.totalTax;
    if (input.sacCode !== undefined) updateData.sacCode = input.sacCode || '999312';
  }
  if (input.paymentStatus !== undefined) updateData.paymentStatus = input.paymentStatus;
  if (input.paymentMethod !== undefined) updateData.paymentMethod = input.paymentMethod;
  if (input.clinicalNotes !== undefined) updateData.clinicalNotes = input.clinicalNotes;
  if (input.doctorReview !== undefined) {
    updateData.doctorReview = input.doctorReview;
    if (input.doctorReview) {
      updateData.reviewedAt = new Date();
      if (!input.status) updateData.status = 'reviewed';
    }
  }

  const updated = await prisma.labInvestigation.update({
    where: { id: labId },
    data: updateData,
    include: {
      orderedBy: { select: { id: true, name: true, email: true } },
    },
  });

  // Log timeline interaction when report is uploaded, created, or reviewed
  if (input.status === 'report_uploaded' || input.reportUrl || input.clinicalNotes) {
    await prisma.interaction.create({
      data: {
        type: 'note',
        direction: 'inbound',
        userId: user.id,
        caseId: lab.caseId,
        note: updated.reportUrl
          ? `Diagnostic Report Uploaded for ${updated.testName}. File: ${updated.reportFileName || 'report document'}.`
          : `Diagnostic Report Created for ${updated.testName}.`,
        occurredAt: new Date(),
      },
    });
  } else if (input.doctorReview) {
    await prisma.interaction.create({
      data: {
        type: 'note',
        direction: 'inbound',
        userId: user.id,
        caseId: lab.caseId,
        note: `Doctor Reviewed Lab Report (${updated.testName}): ${input.doctorReview}`,
        occurredAt: new Date(),
      },
    });
  }

  await recordAuditLog({
    userId: user.id,
    action: 'LAB_INVESTIGATION_UPDATED',
    entity: 'lab_investigation',
    entityId: labId,
    before: { status: lab.status, paymentStatus: lab.paymentStatus },
    after: { status: updated.status, paymentStatus: updated.paymentStatus },
    ip,
    userAgent,
  });

  return updated;
}

export async function deleteLabInvestigation(
  labId: number,
  user: UserContext,
  ip?: string,
  userAgent?: string
): Promise<{ deleted: boolean }> {
  const lab = await prisma.labInvestigation.findUnique({
    where: { id: labId },
  });

  if (!lab) {
    const err = new Error('Lab investigation not found');
    (err as any).statusCode = 404;
    throw err;
  }

  const authorizedCase = await prisma.case.findFirst({
    where: {
      id: lab.caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', Permissions.CASE_EDIT),
    },
  });

  if (!authorizedCase) {
    const err = new Error('Access denied to delete lab investigation');
    (err as any).statusCode = 403;
    throw err;
  }

  await prisma.labInvestigation.delete({ where: { id: labId } });

  await recordAuditLog({
    userId: user.id,
    action: 'LAB_INVESTIGATION_DELETED',
    entity: 'lab_investigation',
    entityId: labId,
    before: { testName: lab.testName, caseId: lab.caseId, billingAmount: lab.billingAmount },
    ip,
    userAgent,
  });

  return { deleted: true };
}

export async function listHospitalLabs(
  query: ListHospitalLabsQuery,
  user: UserContext
): Promise<{
  items: any[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<string, number>;
}> {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 50));
  const skip = (page - 1) * pageSize;

  const caseScope = scopeWhere(user, 'case', Permissions.CASE_VIEW);
  const where: any = {
    case: {
      archivedAt: null,
      ...caseScope,
    },
  };

  if (query.branchId) {
    const targetBranch = Number(query.branchId);
    if (where.case.branchId && typeof where.case.branchId === 'object' && Array.isArray(where.case.branchId.in)) {
      if (where.case.branchId.in.includes(targetBranch)) {
        where.case.branchId = targetBranch;
      } else {
        where.case.branchId = -1;
      }
    } else {
      where.case.branchId = targetBranch;
    }
  }

  if (query.status && query.status !== 'all') {
    where.status = query.status;
  }

  if (query.category && query.category !== 'all') {
    where.category = query.category;
  }

  if (query.paymentStatus && query.paymentStatus !== 'all') {
    where.paymentStatus = query.paymentStatus;
  }

  if (query.provider && query.provider !== 'all') {
    where.provider = query.provider;
  }

  if (query.startDate || query.endDate) {
    where.orderedAt = {};
    if (query.startDate) where.orderedAt.gte = parseBoundaryInTz(query.startDate, false);
    if (query.endDate) where.orderedAt.lte = parseBoundaryInTz(query.endDate, true);
  }

  if (query.search && query.search.trim()) {
    const s = query.search.trim();
    const sNum = parseInt(s, 10);
    where.AND = [
      {
        OR: [
          { testName: { contains: s } },
          { clinicalNotes: { contains: s } },
          { case: { patient: { name: { contains: s } } } },
          { case: { patient: { mobileNorm: { contains: s } } } },
          { case: { patient: { patientCode: { contains: s } } } },
          ...(isNaN(sNum) ? [] : [{ id: sNum }, { caseId: sNum }]),
        ],
      },
    ];
  }

  const [total, items, statusGroups] = await Promise.all([
    prisma.labInvestigation.count({ where }),
    prisma.labInvestigation.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { orderedAt: 'desc' },
      include: {
        orderedBy: {
          select: { id: true, name: true, email: true },
        },
        case: {
          select: {
            id: true,
            branchId: true,
            branch: { select: { id: true, name: true, code: true } },
            patient: {
              select: {
                id: true,
                name: true,
                mobileNorm: true,
                patientCode: true,
                dateOfBirth: true,
              },
            },
            treatingDoctor: {
              select: { id: true, name: true },
            },
          },
        },
        _count: {
          select: { materialsUsed: true },
        },
      },
    }),
    prisma.labInvestigation.groupBy({
      by: ['status'],
      where: {
        case: {
          archivedAt: null,
          ...caseScope,
          ...(query.branchId ? { branchId: where.case.branchId } : {}),
        },
      },
      _count: { status: true },
    }),
  ]);

  const counts: Record<string, number> = {
    all: 0,
    ordered: 0,
    sample_collected: 0,
    report_uploaded: 0,
    reviewed: 0,
  };

  for (const group of statusGroups) {
    if (counts[group.status] !== undefined) {
      counts[group.status] = group._count.status;
    }
    counts.all += group._count.status;
  }

  return {
    items,
    total,
    page,
    pageSize,
    counts,
  };
}


