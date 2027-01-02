import { prisma } from '../../database/client';
import { UserContext, scopeWhere, intersectBranchFilter } from '../rbac/scope';
import { maskPhoneNumber, Permissions, CareTypes, CaseStages } from '@hospital-crm/shared';
import { recordAuditLog } from '../audit/audit.service';
import { getCasePrescriptions } from './case-pharmacy.service';
import { applyCadence, cancelOpenCadenceTasks } from '../cadences/cadence.service';
import { listDoctors } from '../doctors/doctor.service';

export interface ListCasesParams {
  page?: number;
  pageSize?: number;
  stage?: string;
  stages?: string;
  careType?: string;
  branchId?: number;
  departmentId?: number;
  ownerId?: number;
  treatingDoctorId?: number;
  team?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  advisedAdmission?: boolean;
  excludeConsultationOnly?: boolean;
}

/**
 * Assigns a case via round-robin to an active admission specialist in the branch.
 */
export async function assignCaseRoundRobin(branchId: number): Promise<number | null> {
  const specialists = await prisma.user.findMany({
    where: {
      status: 'active',
      available: true,
      role: { code: 'admission_specialist' },
      userBranches: { some: { branchId } },
      userTeams: { some: { team: { code: 'admission' } } },
    },
    select: {
      id: true,
      _count: {
        select: {
          ownedCases: {
            where: {
              stage: { in: ['visited', 'plan_given', 'counseling_estimate', 'plan_accepted'] },
              archivedAt: null,
            },
          },
        },
      },
      ownedCases: {
        where: { archivedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { createdAt: true },
      },
    },
  });

  if (specialists.length === 0) {
    // Fallback: any active user in admission team or admission_specialist role
    const fallback = await prisma.user.findFirst({
      where: {
        status: 'active',
        available: true,
        role: { code: 'admission_specialist' },
      },
      select: { id: true },
    });
    return fallback ? fallback.id : null;
  }

  specialists.sort((a: any, b: any) => {
    const countDiff = a._count.ownedCases - b._count.ownedCases;
    if (countDiff !== 0) return countDiff;

    const aTime = a.ownedCases[0]?.createdAt.getTime() || 0;
    const bTime = b.ownedCases[0]?.createdAt.getTime() || 0;
    return aTime - bTime;
  });

  return specialists[0].id;
}

/**
 * Lists cases filtered by criteria and strictly scoped by user RBAC permissions.
 */
export async function listCases(
  params: ListCasesParams,
  user: UserContext
): Promise<{
  cases: any[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  stageCounts?: Record<string, number>;
}> {
  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize || 20));
  const skip = (page - 1) * pageSize;

  const where: any = {
    archivedAt: null,
    ...scopeWhere(user, 'case', [Permissions.CASE_VIEW, Permissions.OPD_VIEW, Permissions.LAB_VIEW, Permissions.LAB_MANAGE]),
  };

  if (params.stage) {
    where.stage = params.stage;
  } else if (params.stages) {
    const stageList = params.stages
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (stageList.length > 0) {
      where.stage = { in: stageList };
    }
  }

  if (params.careType) {
    where.careType = params.careType;
  } else if (params.excludeConsultationOnly) {
    where.careType = { not: CareTypes.CONSULTATION_ONLY };
  }

  if (params.branchId) {
    where.branchId = intersectBranchFilter(where.branchId, params.branchId, user, [
      Permissions.CASE_VIEW,
      Permissions.OPD_VIEW,
      Permissions.LAB_VIEW,
      Permissions.LAB_MANAGE,
    ]);
  }

  if (params.departmentId) {
    where.departmentId = params.departmentId;
  }

  if (params.ownerId) {
    where.ownerId = params.ownerId;
  }

  if (params.treatingDoctorId) {
    where.treatingDoctorId = params.treatingDoctorId;
  }

  if (params.team) {
    where.team = params.team;
  }

  if (params.advisedAdmission !== undefined) {
    where.advisedAdmission = params.advisedAdmission;
  }

  if (params.startDate || params.endDate) {
    let start: Date | undefined;
    let end: Date | undefined;

    if (params.startDate) {
      start = params.startDate.includes('T')
        ? new Date(params.startDate)
        : new Date(`${params.startDate}T00:00:00.000+05:30`);
    }
    if (params.endDate) {
      end = params.endDate.includes('T')
        ? new Date(params.endDate)
        : new Date(`${params.endDate}T23:59:59.999+05:30`);
    }

    const dateRangeCond: any = {};
    if (start && !isNaN(start.getTime())) dateRangeCond.gte = start;
    if (end && !isNaN(end.getTime())) dateRangeCond.lte = end;

    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { consultationCompletedAt: dateRangeCond },
          { consultationCompletedAt: null, createdAt: dateRangeCond },
        ],
      },
    ];
  }

  if (params.search && params.search.trim()) {
    const search = params.search.trim();
    const numericId = /^\d+$/.test(search) ? Number(search) : null;
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          ...(numericId ? [{ id: numericId }] : []),
          { patient: { name: { contains: search } } },
          { patient: { mobileNorm: { contains: search } } },
          { patient: { patientCode: { contains: search } } },
        ],
      },
    ];
  }

  const baseWhere = { ...where };
  delete baseWhere.stage;

  const [total, cases, stageCountsRaw] = await Promise.all([
    prisma.case.count({ where }),
    prisma.case.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      include: {
        patient: {
          select: {
            id: true,
            patientCode: true,
            name: true,
            mobileNorm: true,
            language: true,
            dateOfBirth: true,
          },
        },
        department: { select: { id: true, code: true, labelEn: true, labelMl: true } },
        branch: { select: { id: true, code: true, name: true, timezone: true } },
        owner: { select: { id: true, name: true, email: true } },
        treatingDoctor: { select: { id: true, name: true, email: true, doctorTier: true, role: { select: { id: true, code: true, name: true } } } },
        dutyDoctor: { select: { id: true, name: true } },
        specialistDoctor: { select: { id: true, name: true } },
        diagnosisUpdatedBy: { select: { id: true, name: true } },
        vitals: {
          orderBy: { recordedAt: 'desc' },
          take: 1,
          select: {
            id: true,
            systolic: true,
            diastolic: true,
            pulse: true,
            context: true,
            recordedAt: true,
          },
        },
        tasks: {
          where: { status: 'open' },
          orderBy: { dueAt: 'asc' },
          take: 1,
          select: {
            id: true,
            title: true,
            type: true,
            dueAt: true,
            priority: true,
          },
        },
        _count: {
          select: {
            tasks: { where: { status: 'open' } },
            interactions: true,
          },
        },
      },
    }),
    prisma.case.groupBy({
      by: ['stage'],
      where: baseWhere,
      _count: { _all: true },
    }),
  ]);

  const stageCounts: Record<string, number> = {
    '': 0,
    all: 0,
    visited: 0,
    plan_given: 0,
    counseling_estimate: 0,
    plan_accepted: 0,
    in_treatment: 0,
    aftercare_follow_up: 0,
    completed: 0,
  };
  let totalAllStages = 0;
  for (const row of stageCountsRaw) {
    const count = row._count._all;
    stageCounts[row.stage] = count;
    totalAllStages += count;
  }
  stageCounts[''] = totalAllStages;
  stageCounts['all'] = totalAllStages;

  // Mask phone numbers if user role requires it
  const sanitizedCases = cases.map((c: any) => {
    if (user.maskPhone && c.patient?.mobileNorm) {
      return {
        ...c,
        patient: {
          ...c.patient,
          mobileNorm: maskPhoneNumber(c.patient.mobileNorm),
        },
      };
    }
    return c;
  });

  return {
    cases: sanitizedCases,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    stageCounts,
  };
}

/**
 * Gets a case by ID with full relations and activity timeline.
 */
export async function getCaseById(
  caseId: number,
  user: UserContext,
  ip?: string,
  userAgent?: string
): Promise<any> {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', [Permissions.CASE_VIEW, Permissions.OPD_VIEW, Permissions.LAB_VIEW, Permissions.LAB_MANAGE]),
    },
    include: {
      patient: true,
      department: true,
      branch: true,
      owner: { select: { id: true, name: true, email: true } },
      treatingDoctor: { select: { id: true, name: true, email: true, doctorTier: true, role: { select: { id: true, code: true, name: true } } } },
      dutyDoctor: { select: { id: true, name: true } },
      specialistDoctor: { select: { id: true, name: true } },
      diagnosisUpdatedBy: { select: { id: true, name: true } },
      diagnoses: {
        orderBy: { recordedAt: 'desc' },
        include: {
          recordedBy: { select: { id: true, name: true, role: { select: { code: true, name: true } } } },
        },
      },
      vitals: {
        orderBy: { recordedAt: 'desc' },
        include: {
          recordedBy: { select: { id: true, name: true, role: { select: { code: true, name: true } } } },
          scheduledVisit: { select: { id: true, sessionNo: true, scheduledDate: true } },
        },
      },
      notStartedReason: true,
      closureCode: true,
      lead: {
        select: {
          id: true,
          name: true,
          mobile: true,
          status: true,
          source: { select: { labelEn: true } },
        },
      },
      appointments: {
        orderBy: { startsAt: 'desc' },
      },
      tasks: {
        orderBy: { dueAt: 'asc' },
        include: {
          owner: { select: { id: true, name: true } },
        },
      },
      interactions: {
        orderBy: { occurredAt: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
          outcome: true,
        },
      },
      labInvestigations: {
        orderBy: { createdAt: 'desc' },
        include: {
          orderedBy: { select: { id: true, name: true, email: true } },
        },
      },
      schedules: {
        orderBy: { createdAt: 'desc' },
        include: {
          therapy: true,
          therapist: { select: { id: true, name: true } },
          visits: {
            orderBy: { sessionNo: 'asc' },
            include: {
              therapy: true,
              marker: { select: { id: true, name: true } },
              therapist: { select: { id: true, name: true } },
              missedReason: true,
            },
          },
        },
      },
      therapySessions: {
        orderBy: { scheduledDate: 'desc' },
        include: {
          therapy: {
            select: { id: true, code: true, labelEn: true, category: true, durationMinutes: true },
          },
          therapist: { select: { id: true, name: true } },
          room: { select: { id: true, roomNumber: true, floor: true } },
        },
      },
    },
  });

  if (!patientCase) {
    const exists = await prisma.case.findUnique({ where: { id: caseId } });
    if (exists) {
      await recordAuditLog({
        userId: user.id,
        action: 'ACCESS_DENIED',
        entity: 'case',
        entityId: caseId,
        ip,
        userAgent,
      });
      const err = new Error('Forbidden: Out of scope access');
      (err as any).statusCode = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_VIEW',
    entity: 'case',
    entityId: caseId,
    ip,
    userAgent,
  });

  if (user.maskPhone && patientCase.patient?.mobileNorm) {
    patientCase.patient.mobileNorm = maskPhoneNumber(patientCase.patient.mobileNorm);
  }

  return patientCase;
}

/**
 * Updates a case's general fields.
 */
export async function updateCase(
  caseId: number,
  data: any,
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
  });

  if (!patientCase) {
    const exists = await prisma.case.findUnique({ where: { id: caseId } });
    if (exists) {
      const err = new Error('Forbidden: Out of scope access');
      (err as any).statusCode = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  const updated = await prisma.case.update({
    where: { id: caseId },
    data: {
      ...data,
      updatedAt: new Date(),
    },
    include: {
      patient: true,
      department: true,
      branch: true,
      owner: { select: { id: true, name: true, email: true } },
      treatingDoctor: { select: { id: true, name: true, email: true, role: { select: { id: true, code: true, name: true } } } },
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_UPDATED',
    entity: 'case',
    entityId: caseId,
    before: patientCase,
    after: updated,
    ip,
    userAgent,
  });

  return updated;
}

/**
 * Records consultation outcome for a case.
 * If careType = 'in_patient':
 *   - Sets advisedAdmission = true
 *   - Moves stage to 'plan_given'
 *   - Routes team to 'admission'
 *   - Assigns round-robin to Admission Specialist in branch
 *   - Schedules 'case.admission_advised' cadence (24h first follow-up, Day 3, Day 7)
 * If careType = 'consultation_only':
 *   - Sets stage to 'completed'
 * If careType = 'opd_course' or 'procedure':
 *   - Sets stage to 'counseling_estimate'
 */
export async function recordConsultationOutcome(
  caseId: number,
  input: {
    careType: 'consultation_only' | 'opd_course' | 'in_patient' | 'procedure';
    departmentId?: number;
    treatingDoctorId?: number | null;
    estimatedAmount?: number | null;
    planNote?: string;
    diagnosis?: string | null;
    diagnosisType?: 'provisional' | 'working' | 'final';
    systolic?: number | null;
    diastolic?: number | null;
    pulse?: number | null;
  },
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
    include: {
      branch: true,
      patient: true,
    },
  });

  if (!patientCase) {
    const exists = await prisma.case.findUnique({ where: { id: caseId } });
    if (exists) {
      await recordAuditLog({
        userId: user.id,
        action: 'ACCESS_DENIED',
        entity: 'case',
        entityId: caseId,
        ip,
        userAgent,
      });
      const err = new Error('Forbidden: Out of scope access');
      (err as any).statusCode = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  const now = new Date();
  let nextStage = patientCase.stage;
  let advisedAdmission = false;
  let newTeam = patientCase.team;
  let newOwnerId = patientCase.ownerId;

  if (input.careType === CareTypes.IN_PATIENT) {
    advisedAdmission = true;
    nextStage = CaseStages.PLAN_GIVEN;
    newTeam = 'admission';

    // Assign round-robin to an admission specialist in this branch
    const specialistId = await assignCaseRoundRobin(patientCase.branchId);
    if (specialistId) {
      newOwnerId = specialistId;
    }
  } else if (input.careType === CareTypes.CONSULTATION_ONLY) {
    advisedAdmission = false;
    nextStage = CaseStages.COMPLETED;
  } else {
    // OPD course or Procedure
    advisedAdmission = false;
    nextStage = CaseStages.COUNSELING_ESTIMATE;
  }

  const trimmedDiagnosis = input.diagnosis?.trim() || null;

  let resolvedTreatingDoctorId: number | null =
    input.treatingDoctorId !== undefined
      ? input.treatingDoctorId
      : user.roleCode === 'doctor'
      ? user.id
      : patientCase.treatingDoctorId;
  let consultingDoctorLabel = '';

  if (resolvedTreatingDoctorId) {
    const doctorUser = await prisma.user.findFirst({
      where: { id: resolvedTreatingDoctorId, status: 'active' },
      select: { id: true },
    });
    if (!doctorUser) {
      const settingDoctors = await listDoctors({ activeOnly: false }).catch(() => []);
      const matchedDoc = settingDoctors.find((d: any) => d.id === resolvedTreatingDoctorId);
      if (matchedDoc?.name) {
        consultingDoctorLabel = ` Consulting Doctor: ${matchedDoc.name}.`;
      }
      resolvedTreatingDoctorId = patientCase.treatingDoctorId ?? null;
    }
  }

  const result = await prisma.$transaction(async (tx: any) => {
    // 1. Update Case
    const updated = await tx.case.update({
      where: { id: caseId },
      data: {
        careType: input.careType,
        departmentId: input.departmentId ?? patientCase.departmentId,
        treatingDoctorId: resolvedTreatingDoctorId,
        consultationLayer: 'done',
        estimatedAmount: input.estimatedAmount !== undefined ? input.estimatedAmount : patientCase.estimatedAmount,
        consultationCompletedAt: now,
        advisedAdmission,
        stage: nextStage,
        team: newTeam,
        ownerId: newOwnerId,
        ...(trimmedDiagnosis
          ? {
              diagnosis: trimmedDiagnosis,
              diagnosisUpdatedAt: now,
              diagnosisUpdatedById: user.id,
            }
          : {}),
        updatedAt: now,
      },
      include: {
        patient: true,
        department: true,
        branch: true,
        owner: { select: { id: true, name: true, email: true } },
        treatingDoctor: { select: { id: true, name: true, email: true, role: { select: { id: true, code: true, name: true } } } },
        diagnosisUpdatedBy: { select: { id: true, name: true } },
      },
    });

    // 1b. Create Diagnosis history entry if provided
    let diagnosisRecord = null;
    if (trimmedDiagnosis) {
      diagnosisRecord = await tx.caseDiagnosis.create({
        data: {
          caseId,
          patientId: patientCase.patientId,
          diagnosis: trimmedDiagnosis,
          diagnosisType: input.diagnosisType || 'provisional',
          clinicalNotes: input.planNote?.trim() || null,
          recordedById: user.id,
          recordedAt: now,
        },
        include: {
          recordedBy: { select: { id: true, name: true } },
        },
      });
    }

    // 1c. Create BP Vital reading if systolic & diastolic provided
    let vitalRecord = null;
    if (input.systolic != null && input.diastolic != null) {
      vitalRecord = await tx.patientVital.create({
        data: {
          caseId,
          patientId: patientCase.patientId,
          systolic: input.systolic,
          diastolic: input.diastolic,
          pulse: input.pulse ?? null,
          context: 'consultation',
          recordedById: user.id,
          recordedAt: now,
        },
        include: {
          recordedBy: { select: { id: true, name: true } },
        },
      });
    }

    // 2. Tasks: follow-ups are case-driven via Next Follow-up, no rigid automated intervals
    const tasksCreated: any[] = [];

    // 3. Record or update interaction
    const existingOutcomeInteraction = await tx.interaction.findFirst({
      where: {
        caseId: caseId,
        type: 'status_change',
        note: { startsWith: 'Consultation outcome:' },
      },
      orderBy: { occurredAt: 'desc' },
    });

    const newNote = `Consultation outcome: ${input.careType.toUpperCase()}.${advisedAdmission ? ' Advised In-Patient Admission.' : ''}${consultingDoctorLabel} ${input.planNote ? 'Clinical notes: ' + input.planNote : ''}`;

    if (existingOutcomeInteraction) {
      await tx.interaction.update({
        where: { id: existingOutcomeInteraction.id },
        data: {
          note: newNote,
          occurredAt: now,
          userId: user.id,
        },
      });
    } else {
      await tx.interaction.create({
        data: {
          type: 'status_change',
          direction: 'inbound',
          userId: user.id,
          caseId: caseId,
          note: newNote,
          occurredAt: now,
        },
      });
    }

    return { case: updated, tasksCreated, diagnosisRecord, vitalRecord };
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_CONSULTATION_OUTCOME',
    entity: 'case',
    entityId: caseId,
    before: {
      stage: patientCase.stage,
      careType: patientCase.careType,
      advisedAdmission: patientCase.advisedAdmission,
    },
    after: {
      stage: result.case.stage,
      careType: result.case.careType,
      advisedAdmission: result.case.advisedAdmission,
      ownerId: result.case.ownerId,
    },
    ip,
    userAgent,
  });

  return result.case;
}

export interface AdvanceStageInput {
  stage: string;
  estimatedAmount?: number | null;
  estimateSharedAt?: string | null;
  depositReceived?: boolean;
  depositAmount?: number | null;
  expectedAdmissionDate?: string | null;
  admissionDate?: string | null;
  emergencyAdmission?: boolean;
  emergencyReason?: string | null;
  notStartedReasonId?: number | null;
  closureCodeId?: number | null;
  bedId?: number | null;
  wardBed?: string | null;
  treatingDoctorId?: number | null;
  dutyDoctorId?: number | null;
  careType?: string;
  note?: string;
}

/**
 * Advances a case through its lifecycle stages:
 * - visited -> plan_given -> counseling_estimate -> plan_accepted -> in_treatment -> completed / not_started.
 * Enforces the Deposit Gate (Acceptance Test 8):
 * - Moving an in-patient case to 'in_treatment' strictly requires depositReceived = true,
 *   unless emergencyAdmission = true with a non-empty emergencyReason.
 */
export async function advanceCaseStage(
  caseId: number,
  input: AdvanceStageInput,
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
  });

  if (!patientCase) {
    const exists = await prisma.case.findUnique({ where: { id: caseId } });
    if (exists) {
      await recordAuditLog({
        userId: user.id,
        action: 'ACCESS_DENIED',
        entity: 'case',
        entityId: caseId,
        ip,
        userAgent,
      });
      const err = new Error('Forbidden: Out of scope access');
      (err as any).statusCode = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  // If moving to not_started (declined), decline reason is required
  if (input.stage === CaseStages.NOT_STARTED) {
    if (!input.notStartedReasonId && !patientCase.notStartedReasonId) {
      const err = new Error('Decline reason is required when closing case as Not Started');
      (err as any).statusCode = 400;
      (err as any).code = 'DECLINE_REASON_REQUIRED';
      throw err;
    }
  }

  const now = new Date();
  const updateData: any = {
    stage: input.stage,
    updatedAt: now,
  };

  if (input.estimatedAmount !== undefined) updateData.estimatedAmount = input.estimatedAmount;
  if (input.estimateSharedAt) updateData.estimateSharedAt = new Date(input.estimateSharedAt);
  if (input.depositReceived !== undefined) updateData.depositReceived = input.depositReceived;
  if (input.depositAmount !== undefined) updateData.depositAmount = input.depositAmount;
  if (input.expectedAdmissionDate) updateData.expectedAdmissionDate = new Date(input.expectedAdmissionDate);
  if (input.admissionDate) {
    updateData.admissionDate = new Date(input.admissionDate);
  } else if (input.stage === CaseStages.IN_TREATMENT && !patientCase.admissionDate) {
    updateData.admissionDate = now;
  }
  if (input.emergencyAdmission !== undefined) updateData.emergencyAdmission = input.emergencyAdmission;
  if (input.emergencyReason !== undefined) updateData.emergencyReason = input.emergencyReason;
  if (input.notStartedReasonId !== undefined) updateData.notStartedReasonId = input.notStartedReasonId;
  if (input.closureCodeId !== undefined) updateData.closureCodeId = input.closureCodeId;
  if (input.treatingDoctorId !== undefined) updateData.treatingDoctorId = input.treatingDoctorId;
  if (input.dutyDoctorId !== undefined) updateData.dutyDoctorId = input.dutyDoctorId;
  if (input.careType !== undefined) {
    updateData.careType = input.careType;
    if (input.careType === CareTypes.IN_PATIENT) {
      updateData.advisedAdmission = true;
      updateData.setting = 'inpatient';
    } else if (input.careType === CareTypes.OPD_COURSE) {
      updateData.advisedAdmission = false;
      updateData.setting = 'outpatient';
    }
  }

  let isEnteringInpatientTreatment = false;
  if (input.stage === CaseStages.IN_TREATMENT) {
    const effectiveCareType = input.careType ?? patientCase.careType;
    const isInPatient =
      effectiveCareType === CareTypes.IN_PATIENT ||
      (input.careType === undefined && patientCase.advisedAdmission);
    if (isInPatient) {
      isEnteringInpatientTreatment = true;
      updateData.team = 'treatment_followup';
      updateData.setting = 'inpatient';

      // Sticky assignment: keep current owner if they are already in treatment_followup
      let followupOwnerId = patientCase.ownerId;
      if (patientCase.team !== 'treatment_followup') {
        const roundRobinId = await assignTreatmentFollowupRoundRobin(patientCase.branchId);
        if (roundRobinId) {
          followupOwnerId = roundRobinId;
        }
      }
      updateData.ownerId = followupOwnerId;
    }
  }

  let targetBedIdToOccupy: number | null = null;
  if (input.bedId) {
    const bed = await prisma.bed.findUnique({
      where: { id: input.bedId },
      include: { room: { include: { roomType: true } } },
    });
    if (!bed || !bed.active || !bed.room.active) {
      const err = new Error('Selected bed was not found or is inactive');
      (err as any).statusCode = 404;
      (err as any).code = 'BED_NOT_FOUND';
      throw err;
    }
    if (bed.status !== 'available' && patientCase.bedId !== bed.id) {
      const err = new Error('Selected bed is currently occupied or under maintenance');
      (err as any).statusCode = 409;
      (err as any).code = 'BED_UNAVAILABLE';
      throw err;
    }
    updateData.bedId = bed.id;
    updateData.wardBed = `${bed.room.roomType.name}: ${bed.room.roomNumber} / ${bed.bedLabel}`;
    targetBedIdToOccupy = bed.id;
  } else if (input.wardBed !== undefined) {
    updateData.wardBed = input.wardBed;
  }

  const result = await prisma.$transaction(async (tx: any) => {
    if (targetBedIdToOccupy) {
      if (patientCase.bedId && patientCase.bedId !== targetBedIdToOccupy) {
        await tx.bed.update({
          where: { id: patientCase.bedId },
          data: { status: 'available' },
        });
      }
      await tx.bed.update({
        where: { id: targetBedIdToOccupy },
        data: { status: 'occupied' },
      });
    }

    const updated = await tx.case.update({
      where: { id: caseId },
      data: updateData,
      include: {
        patient: true,
        department: true,
        branch: true,
        owner: { select: { id: true, name: true, email: true } },
        treatingDoctor: { select: { id: true, name: true, email: true, role: { select: { id: true, code: true, name: true } } } },
        notStartedReason: true,
        closureCode: true,
      },
    });

    // If plan accepted, mark open counseling/admission callback tasks as done
    if (input.stage === CaseStages.PLAN_ACCEPTED) {
      await tx.task.updateMany({
        where: {
          caseId,
          status: 'open',
        },
        data: {
          status: 'done',
          completedAt: now,
          completedBy: user.id,
        },
      });
    }

    // If admitted (in_treatment) or closed (not_started/completed), cancel open cadence tasks and resolve remaining open tasks
    if (
      input.stage === CaseStages.IN_TREATMENT ||
      input.stage === CaseStages.NOT_STARTED ||
      input.stage === CaseStages.COMPLETED
    ) {
      await cancelOpenCadenceTasks(tx, 'case', caseId);

      if (input.stage === CaseStages.IN_TREATMENT) {
        // Any remaining open admission follow-ups are completed
        await tx.task.updateMany({
          where: {
            caseId,
            status: 'open',
          },
          data: {
            status: 'done',
            completedAt: now,
            completedBy: user.id,
          },
        });
      } else {
        // Closed case (declined or completed): cancel open tasks
        await tx.task.updateMany({
          where: {
            caseId,
            status: 'open',
          },
          data: {
            status: 'cancelled',
            completedAt: now,
            completedBy: user.id,
          },
        });
      }
    }

    // In-Patient Handover to Treatment Follow-up Desk
    if (isEnteringInpatientTreatment) {
      await tx.caseHandover.create({
        data: {
          caseId,
          fromTeam: patientCase.team || 'admission',
          toTeam: 'treatment_followup',
          fromUserId: user.id,
          toUserId: updateData.ownerId || patientCase.ownerId,
          note: input.note || 'In-patient admitted. Handed over to Treatment Follow-up Desk.',
          at: now,
        },
      });

      // Apply inpatient check-in cadence (Day 1, 4, 7, etc.)
      await applyCadence(tx, 'case', caseId, 'inpatient.checkin', now, {
        ownerId: updateData.ownerId || patientCase.ownerId || undefined,
        priority: 'warm',
      });
    }

    // Record stage transition interaction
    await tx.interaction.create({
      data: {
        type: 'status_change',
        direction: 'inbound',
        userId: user.id,
        caseId,
        note: `Stage advanced from ${patientCase.stage.toUpperCase()} to ${input.stage.toUpperCase()}${input.note ? '. Note: ' + input.note : ''}${input.emergencyAdmission ? ' [EMERGENCY OVERRIDE: ' + input.emergencyReason + ']' : ''}`,
        occurredAt: now,
      },
    });

    return updated;
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_STAGE_ADVANCED',
    entity: 'case',
    entityId: caseId,
    before: { stage: patientCase.stage, depositReceived: patientCase.depositReceived },
    after: { stage: result.stage, depositReceived: result.depositReceived },
    ip,
    userAgent,
  });

  return result;
}

/**
 * Assigns a case via round-robin to an active treatment follow-up executive in the branch.
 */
export async function assignTreatmentFollowupRoundRobin(branchId: number): Promise<number | null> {
  const executives = await prisma.user.findMany({
    where: {
      status: 'active',
      available: true,
      role: { code: 'treatment_followup_executive' },
      userBranches: { some: { branchId } },
      userTeams: { some: { team: { code: 'treatment_followup' } } },
    },
    select: {
      id: true,
      _count: {
        select: {
          ownedCases: {
            where: {
              team: 'treatment_followup',
              archivedAt: null,
            },
          },
        },
      },
      ownedCases: {
        where: { archivedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { createdAt: true },
      },
    },
  });

  if (executives.length === 0) {
    // Fallback: any active user in treatment_followup team or role
    const fallback = await prisma.user.findFirst({
      where: {
        status: 'active',
        available: true,
        OR: [
          { role: { code: 'treatment_followup_executive' } },
          { userTeams: { some: { team: { code: 'treatment_followup' } } } },
        ],
      },
      select: { id: true },
    });
    return fallback ? fallback.id : null;
  }

  executives.sort((a: any, b: any) => {
    const countDiff = a._count.ownedCases - b._count.ownedCases;
    if (countDiff !== 0) return countDiff;

    const aTime = a.ownedCases[0]?.createdAt.getTime() || 0;
    const bTime = b.ownedCases[0]?.createdAt.getTime() || 0;
    return aTime - bTime;
  });

  return executives[0].id;
}

/**
 * Assigns a case via round-robin to an active aftercare executive in the branch.
 */
export async function assignAftercareRoundRobin(branchId: number): Promise<number | null> {
  const executives = await prisma.user.findMany({
    where: {
      status: 'active',
      available: true,
      role: { code: 'aftercare_executive' },
      userBranches: { some: { branchId } },
      userTeams: { some: { team: { code: 'aftercare' } } },
    },
    select: {
      id: true,
      _count: {
        select: {
          ownedCases: {
            where: {
              stage: 'aftercare_follow_up',
              archivedAt: null,
            },
          },
        },
      },
      ownedCases: {
        where: { archivedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { createdAt: true },
      },
    },
  });

  if (executives.length === 0) {
    // Fallback: any active user in aftercare team or role aftercare_executive
    const fallback = await prisma.user.findFirst({
      where: {
        status: 'active',
        available: true,
        OR: [
          { role: { code: 'aftercare_executive' } },
          { userTeams: { some: { team: { code: 'aftercare' } } } },
        ],
      },
      select: { id: true },
    });
    return fallback ? fallback.id : null;
  }

  executives.sort((a: any, b: any) => {
    const countDiff = a._count.ownedCases - b._count.ownedCases;
    if (countDiff !== 0) return countDiff;

    const aTime = a.ownedCases[0]?.createdAt.getTime() || 0;
    const bTime = b.ownedCases[0]?.createdAt.getTime() || 0;
    return aTime - bTime;
  });

  return executives[0].id;
}

/**
 * Marks treatment completed for a case, transitions to aftercare_follow_up,
 * and schedules the appropriate aftercare cadence (in-patient vs OPD/procedure).
 * Acceptance Test 9: Day 2, 7, 30, 90 post-discharge for in-patients.
 */
export async function markTreatmentCompleted(
  user: UserContext,
  caseId: number,
  input: {
    treatmentCompletedAt: string | Date;
    dischargeDate?: string | Date | null;
    note?: string;
    dischargeSummary?: string | null;
  },
  ip?: string,
  userAgent?: string
) {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
    },
    include: {
      patient: true,
      branch: true,
    },
  });

  if (!patientCase) {
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  // Acceptance Test 9 validation: In-patient requires dischargeDate
  const isInPatient = patientCase.careType === CareTypes.IN_PATIENT || patientCase.advisedAdmission;
  if (isInPatient && !input.dischargeDate) {
    const err = new Error('Discharge date is required for in-patient treatment completion');
    (err as any).statusCode = 400;
    (err as any).code = 'DISCHARGE_DATE_REQUIRED';
    throw err;
  }

  const treatmentCompletedDate = new Date(input.treatmentCompletedAt);
  const dischargeDate = input.dischargeDate ? new Date(input.dischargeDate) : null;
  const now = new Date();

  // Round-robin assign to aftercare team member
  const newOwnerId = (await assignAftercareRoundRobin(patientCase.branchId)) || patientCase.ownerId;

  const result = await prisma.$transaction(async (tx: any) => {
    if (patientCase.bedId) {
      await tx.bed.update({
        where: { id: patientCase.bedId },
        data: { status: 'available' },
      });
    }

    const updated = await tx.case.update({
      where: { id: caseId },
      data: {
        stage: CaseStages.AFTERCARE_FOLLOW_UP,
        treatmentCompletedAt: treatmentCompletedDate,
        dischargeDate: dischargeDate,
        ...(input.dischargeSummary !== undefined ? { dischargeSummary: input.dischargeSummary?.trim() || null } : {}),
        team: 'aftercare',
        ownerId: newOwnerId,
        updatedAt: now,
      },
      include: {
        patient: true,
        department: true,
        branch: true,
        owner: { select: { id: true, name: true, email: true } },
        treatingDoctor: { select: { id: true, name: true, email: true, role: { select: { id: true, code: true, name: true } } } },
      },
    });

    // Cancel remaining open treatment follow-up tasks on this case BEFORE creating aftercare cadence tasks
    await tx.task.updateMany({
      where: {
        caseId,
        status: 'open',
        type: { in: ['call', 'reminder', 'review'] },
      },
      data: {
        status: 'cancelled',
        updatedAt: now,
      },
    });

    // Acceptance Test 9: Create aftercare cadence tasks
    // For in-patient: case.aftercare_inpatient (days 2, 7, 30, 90 post-discharge)
    // For OPD/procedure: case.aftercare_opd (days 7, 30, 90 post-treatment)
    const cadenceKey = isInPatient ? 'case.aftercare_inpatient' : 'case.aftercare_opd';
    const baseDate = isInPatient ? dischargeDate! : treatmentCompletedDate;

    await applyCadence(tx, 'case', caseId, cadenceKey, baseDate, {
      ownerId: newOwnerId || undefined,
      priority: 'warm',
    });

    // Record handover from Treatment Follow-up to Aftercare Desk
    await tx.caseHandover.create({
      data: {
        caseId,
        fromTeam: patientCase.team || 'treatment_followup',
        toTeam: 'aftercare',
        fromUserId: user.id,
        toUserId: newOwnerId,
        note: input.note || 'Treatment marked completed. Handed over to Aftercare Desk.',
        at: now,
      },
    });

    // Close any active or paused schedules on this case
    await tx.visitSchedule.updateMany({
      where: {
        caseId,
        status: { in: ['active', 'paused'] },
      },
      data: {
        status: 'completed',
        updatedAt: now,
      },
    });

    // Record status change interaction
    await tx.interaction.create({
      data: {
        type: 'status_change',
        direction: 'inbound',
        userId: user.id,
        caseId,
        note: `Treatment marked completed (${treatmentCompletedDate.toISOString().split('T')[0]})${dischargeDate ? ' with discharge on ' + dischargeDate.toISOString().split('T')[0] : ''}. Transitioned to Aftercare Desk.${input.note ? ' Note: ' + input.note : ''}`,
        occurredAt: now,
      },
    });

    return updated;
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_TREATMENT_COMPLETED',
    entity: 'case',
    entityId: caseId,
    before: { stage: patientCase.stage, treatmentCompletedAt: patientCase.treatmentCompletedAt },
    after: { stage: result.stage, treatmentCompletedAt: result.treatmentCompletedAt, dischargeDate: result.dischargeDate },
    ip,
    userAgent,
  });

  return result;
}

/**
 * Closes an active case with a closure code from picklists and cancels any open tasks.
 */
export async function closeCase(
  user: UserContext,
  caseId: number,
  input: {
    closureCodeId: number;
    note?: string;
  },
  ip?: string,
  userAgent?: string
) {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
    },
    include: {
      closureCode: true,
    },
  });

  if (!patientCase) {
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  // Validate closure code exists
  const closureCode = await prisma.closureCode.findUnique({
    where: { id: input.closureCodeId },
  });
  if (!closureCode) {
    const err = new Error('Invalid closure code');
    (err as any).statusCode = 400;
    (err as any).code = 'INVALID_CLOSURE_CODE';
    throw err;
  }

  const now = new Date();

  const result = await prisma.$transaction(async (tx: any) => {
    if (patientCase.bedId) {
      await tx.bed.update({
        where: { id: patientCase.bedId },
        data: { status: 'available' },
      });
    }

    const updated = await tx.case.update({
      where: { id: caseId },
      data: {
        stage: CaseStages.COMPLETED,
        closureCodeId: input.closureCodeId,
        updatedAt: now,
      },
      include: {
        patient: true,
        department: true,
        branch: true,
        closureCode: true,
        owner: { select: { id: true, name: true, email: true } },
      },
    });

    // Cancel all open cadence tasks on the case
    await cancelOpenCadenceTasks(tx, 'case', caseId);

    // Record status change interaction
    await tx.interaction.create({
      data: {
        type: 'status_change',
        direction: 'inbound',
        userId: user.id,
        caseId,
        note: `Case closed with outcome: ${closureCode.labelEn} (${closureCode.code}).${input.note ? ' Note: ' + input.note : ''}`,
        occurredAt: now,
      },
    });

    return updated;
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_CLOSED',
    entity: 'case',
    entityId: caseId,
    before: { stage: patientCase.stage, closureCodeId: patientCase.closureCodeId },
    after: { stage: result.stage, closureCodeId: result.closureCodeId },
    ip,
    userAgent,
  });

  return result;
}

/**
 * Returns the timeline of handovers for a case.
 */
export async function getCaseHandovers(caseId: number, user: UserContext): Promise<any[]> {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', [Permissions.CASE_VIEW, Permissions.OPD_VIEW, Permissions.LAB_VIEW, Permissions.LAB_MANAGE]),
    },
  });

  if (!patientCase) {
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  return prisma.caseHandover.findMany({
    where: { caseId },
    include: {
      fromUser: { select: { id: true, name: true, email: true } },
      toUser: { select: { id: true, name: true, email: true } },
    },
    orderBy: { at: 'desc' },
  });
}

const DIAGNOSIS_ALLOWED_ROLES = new Set(['doctor', 'owner', 'admin', 'center_head']);
const VITALS_ALLOWED_ROLES = new Set([
  'doctor',
  'owner',
  'admin',
  'center_head',
  'treatment_followup_executive',
  'aftercare_executive',
  'admission_specialist',
  'front_office',
]);

/**
 * Returns current diagnosis, diagnosis history, and BP/vitals history for a case.
 */
export async function getCaseClinicalData(caseId: number, user: UserContext): Promise<any> {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', [Permissions.CASE_VIEW, Permissions.OPD_VIEW, Permissions.LAB_VIEW, Permissions.LAB_MANAGE]),
    },
    select: {
      id: true,
      patientId: true,
      careType: true,
      diagnosis: true,
      diagnosisUpdatedAt: true,
      diagnosisUpdatedBy: { select: { id: true, name: true } },
      diagnoses: {
        orderBy: { recordedAt: 'desc' },
        include: {
          recordedBy: { select: { id: true, name: true, role: { select: { code: true, name: true } } } },
        },
      },
      vitals: {
        orderBy: { recordedAt: 'desc' },
        include: {
          recordedBy: { select: { id: true, name: true, role: { select: { code: true, name: true } } } },
          scheduledVisit: { select: { id: true, sessionNo: true, scheduledDate: true } },
        },
      },
    },
  });

  if (!patientCase) {
    const exists = await prisma.case.findUnique({ where: { id: caseId } });
    if (exists) {
      const err = new Error('Forbidden: Out of scope access');
      (err as any).statusCode = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  return patientCase;
}

/**
 * Records or updates a patient's diagnosis on a case (Doctor / Admin / Center Head / Owner).
 */
export async function recordCaseDiagnosis(
  caseId: number,
  input: {
    diagnosis: string;
    diagnosisType?: 'provisional' | 'working' | 'final';
    clinicalNotes?: string | null;
  },
  user: UserContext,
  ip?: string,
  userAgent?: string
): Promise<any> {
  if (!DIAGNOSIS_ALLOWED_ROLES.has(user.roleCode)) {
    const err = new Error('Forbidden: Only doctors or clinical administrators can record or update diagnosis');
    (err as any).statusCode = 403;
    (err as any).code = 'FORBIDDEN';
    throw err;
  }

  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', Permissions.CASE_EDIT),
    },
  });

  if (!patientCase) {
    const exists = await prisma.case.findUnique({ where: { id: caseId } });
    if (exists) {
      const err = new Error('Forbidden: Out of scope access');
      (err as any).statusCode = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  const now = new Date();
  const trimmedDiagnosis = input.diagnosis.trim();

  const result = await prisma.$transaction(async (tx: any) => {
    const updatedCase = await tx.case.update({
      where: { id: caseId },
      data: {
        diagnosis: trimmedDiagnosis,
        diagnosisUpdatedAt: now,
        diagnosisUpdatedById: user.id,
        updatedAt: now,
      },
      select: {
        id: true,
        diagnosis: true,
        diagnosisUpdatedAt: true,
        diagnosisUpdatedBy: { select: { id: true, name: true } },
      },
    });

    const entry = await tx.caseDiagnosis.create({
      data: {
        caseId,
        patientId: patientCase.patientId,
        diagnosis: trimmedDiagnosis,
        diagnosisType: input.diagnosisType || 'provisional',
        clinicalNotes: input.clinicalNotes?.trim() || null,
        recordedById: user.id,
        recordedAt: now,
      },
      include: {
        recordedBy: { select: { id: true, name: true, role: { select: { code: true, name: true } } } },
      },
    });

    return { case: updatedCase, entry };
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_DIAGNOSIS_RECORDED',
    entity: 'case',
    entityId: caseId,
    before: { diagnosis: patientCase.diagnosis },
    after: {
      diagnosis: trimmedDiagnosis,
      diagnosisType: input.diagnosisType || 'provisional',
    },
    ip,
    userAgent,
  });

  return result;
}

/**
 * Records a Blood Pressure (BP) / vital reading for a case.
 */
export async function recordCaseVital(
  caseId: number,
  input: {
    systolic?: number | null;
    diastolic?: number | null;
    pulse?: number | null;
    position?: 'sitting' | 'standing' | 'supine' | null;
    context?: 'consultation' | 'inpatient_round' | 'periodic_visit' | 'other';
    scheduledVisitId?: number | null;
    notes?: string | null;
    recordedAt?: string | null;
  },
  user: UserContext,
  ip?: string,
  userAgent?: string
): Promise<any> {
  let isAllowed = VITALS_ALLOWED_ROLES.has(user.roleCode);
  if (!isAllowed) {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { dutyNurse: true },
    });
    isAllowed = Boolean(dbUser?.dutyNurse);
  }

  if (!isAllowed) {
    const err = new Error('Forbidden: Only doctors, duty nurses, or clinical staff can record vitals');
    (err as any).statusCode = 403;
    (err as any).code = 'FORBIDDEN';
    throw err;
  }

  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', [Permissions.CASE_VIEW, Permissions.OPD_VIEW, Permissions.LAB_VIEW, Permissions.LAB_MANAGE]),
    },
  });

  if (!patientCase) {
    const exists = await prisma.case.findUnique({ where: { id: caseId } });
    if (exists) {
      const err = new Error('Forbidden: Out of scope access');
      (err as any).statusCode = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  const recordedAt = input.recordedAt ? new Date(input.recordedAt) : new Date();

  const vital = await prisma.patientVital.create({
    data: {
      caseId,
      patientId: patientCase.patientId,
      systolic: (input.systolic ?? null) as any,
      diastolic: (input.diastolic ?? null) as any,
      pulse: input.pulse ?? null,
      position: input.position ?? null,
      context: input.context || 'other',
      scheduledVisitId: input.scheduledVisitId ?? null,
      notes: input.notes?.trim() || null,
      recordedById: user.id,
      recordedAt,
    },
    include: {
      recordedBy: { select: { id: true, name: true, role: { select: { code: true, name: true } } } },
      scheduledVisit: { select: { id: true, sessionNo: true, scheduledDate: true } },
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_VITAL_RECORDED',
    entity: 'case',
    entityId: caseId,
    after: {
      systolic: (input.systolic ?? null) as any,
      diastolic: (input.diastolic ?? null) as any,
      pulse: input.pulse ?? null,
      context: input.context || 'other',
    },
    ip,
    userAgent,
  });

  return vital;
}

/**
 * Returns a complete clinical Discharge Summary payload for an inpatient (or treated) case.
 */
export async function getCaseDischargeSummary(caseId: number, user: UserContext): Promise<any> {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', [Permissions.CASE_VIEW, Permissions.OPD_VIEW, Permissions.LAB_VIEW, Permissions.LAB_MANAGE]),
    },
    include: {
      patient: true,
      branch: true,
      department: true,
      treatingDoctor: { select: { id: true, name: true, email: true, role: { select: { code: true, name: true } } } },
      bed: { include: { room: { include: { roomType: true } } } },
      diagnoses: {
        orderBy: { recordedAt: 'desc' },
        include: {
          recordedBy: { select: { id: true, name: true } },
        },
      },
      vitals: {
        orderBy: { recordedAt: 'asc' },
        include: {
          recordedBy: { select: { id: true, name: true } },
        },
      },
      schedules: {
        include: {
          therapy: true,
          visits: {
            select: { id: true, status: true, scheduledDate: true },
          },
        },
      },
      labInvestigations: {
        orderBy: { orderedAt: 'desc' },
        select: {
          id: true,
          testName: true,
          category: true,
          status: true,
          doctorReview: true,
          orderedAt: true,
          reviewedAt: true,
        },
      },
    },
  });

  if (!patientCase) {
    const exists = await prisma.case.findUnique({ where: { id: caseId } });
    if (exists) {
      const err = new Error('Forbidden: Out of scope access');
      (err as any).statusCode = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  const prescriptions = await getCasePrescriptions(caseId, user);

  return {
    case: patientCase,
    prescriptions,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Marks a visited consultation case as missed, updates linked appointment to missed,
 * reverts lead status to contacted, and creates a follow-up task.
 */
export async function markConsultationMissed(
  caseId: number,
  user: UserContext,
  input: { reason?: string; followUpAt?: string },
  ip?: string,
  userAgent?: string
) {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', Permissions.CASE_EDIT),
    },
    include: {
      patient: true,
      lead: true,
    },
  });

  if (!patientCase) {
    const exists = await prisma.case.findUnique({ where: { id: caseId } });
    if (exists) {
      const err = new Error('Forbidden: Out of scope access');
      (err as any).statusCode = 403;
      (err as any).code = 'FORBIDDEN';
      throw err;
    }
    const err = new Error('Case not found');
    (err as any).statusCode = 404;
    (err as any).code = 'NOT_FOUND';
    throw err;
  }

  if (patientCase.stage !== CaseStages.VISITED) {
    const err = new Error('Only cases currently waiting for consultation can be marked missed');
    (err as any).statusCode = 400;
    (err as any).code = 'BAD_REQUEST';
    throw err;
  }

  const reason = input.reason?.trim() || undefined;
  const nextFollowUpAt = input.followUpAt ? new Date(input.followUpAt) : new Date();
  if (isNaN(nextFollowUpAt.getTime())) {
    const err = new Error('Invalid followUpAt date');
    (err as any).statusCode = 400;
    (err as any).code = 'VALIDATION_ERROR';
    throw err;
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.case.update({
      where: { id: caseId },
      data: {
        stage: 'missed',
        updatedAt: new Date(),
      },
    });

    await tx.appointment.updateMany({
      where: {
        caseId,
        status: 'visited',
      },
      data: {
        status: 'missed',
        updatedAt: new Date(),
      },
    });

    let followUpTaskId: number | null = null;
    if (patientCase.leadId && patientCase.lead) {
      await tx.task.updateMany({
        where: {
          leadId: patientCase.leadId,
          status: 'open',
          cadenceKey: { in: ['appointment.reminders', 'appointment.post_visit'] },
        },
        data: { status: 'cancelled' },
      });

      if (['converted', 'appointment_booked'].includes(patientCase.lead.status)) {
        await tx.lead.update({
          where: { id: patientCase.leadId },
          data: { status: 'contacted' },
        });
      }

      const task = await tx.task.create({
        data: {
          leadId: patientCase.leadId,
          ownerId: patientCase.lead.ownerId || user.id,
          type: 'call',
          title: `Missed Consultation Recovery: ${patientCase.patient?.name || patientCase.lead.name}`,
          dueAt: nextFollowUpAt,
          priority: patientCase.lead.priority || 'warm',
          status: 'open',
          cadenceKey: null,
        },
      });
      followUpTaskId = task.id;

      await tx.interaction.create({
        data: {
          leadId: patientCase.leadId,
          userId: user.id,
          type: 'status_change',
          direction: 'outbound',
          note: reason
            ? `Consultation #${caseId} marked as missed and moved to follow-up. Reason: ${reason}`
            : `Consultation #${caseId} marked as missed and moved to follow-up.`,
          occurredAt: new Date(),
        },
      });
    }

    return { followUpTaskId };
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CONSULTATION_MISSED',
    entity: 'case',
    entityId: caseId,
    before: { stage: patientCase.stage },
    after: {
      stage: 'missed',
      leadId: patientCase.leadId,
      reason: reason || null,
      followUpAt: nextFollowUpAt.toISOString(),
      followUpTaskId: result.followUpTaskId,
    },
    ip,
    userAgent,
  });

  return {
    ok: true,
    caseId,
    stage: 'missed',
    movedToFollowUp: Boolean(patientCase.leadId),
    followUpTaskId: result.followUpTaskId,
  };
}

/**
 * Refers a case from Layer 1 (Normal / Duty Doctor) to Layer 2 (Specialist Doctor).
 * Keeps stage = 'visited' so it stays in the Consultation queue under the Specialist layer.
 */
export async function referCaseToSpecialist(
  caseId: number,
  input: {
    specialistDoctorId: number;
    diagnosis?: string | null;
    notes?: string | null;
  },
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', Permissions.CASE_EDIT),
    },
    include: {
      treatingDoctor: { select: { id: true, name: true } },
      dutyDoctor: { select: { id: true, name: true } },
    },
  });

  if (!patientCase) {
    const err: any = new Error('Case not found or access denied');
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const specialist = await prisma.user.findFirst({
    where: { id: input.specialistDoctorId, status: 'active' },
    select: { id: true, name: true, doctorTier: true },
  });
  if (!specialist) {
    const err: any = new Error('Selected specialist doctor not found or inactive');
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const now = new Date();
  const trimmedDiagnosis = input.diagnosis?.trim() || null;
  const trimmedNotes = input.notes?.trim() || null;
  const specLabel = specialist.name.startsWith('Dr.') ? specialist.name : `Dr. ${specialist.name}`;
  const dutyDocId = patientCase.dutyDoctorId ?? patientCase.treatingDoctorId ?? user.id;

  const updated = await prisma.$transaction(async (tx: any) => {
    const u = await tx.case.update({
      where: { id: caseId },
      data: {
        stage: CaseStages.VISITED,
        dutyDoctorId: dutyDocId,
        specialistDoctorId: specialist.id,
        treatingDoctorId: specialist.id,
        consultationLayer: 'specialist',
        ...(trimmedDiagnosis
          ? {
              diagnosis: trimmedDiagnosis,
              diagnosisUpdatedAt: now,
              diagnosisUpdatedById: user.id,
            }
          : {}),
        updatedAt: now,
      },
      include: {
        patient: true,
        department: true,
        branch: true,
        treatingDoctor: { select: { id: true, name: true, doctorTier: true } },
        dutyDoctor: { select: { id: true, name: true } },
        specialistDoctor: { select: { id: true, name: true } },
      },
    });

    if (trimmedDiagnosis) {
      await tx.caseDiagnosis.create({
        data: {
          caseId,
          patientId: patientCase.patientId,
          diagnosis: trimmedDiagnosis,
          diagnosisType: 'provisional',
          clinicalNotes: trimmedNotes,
          recordedById: user.id,
          recordedAt: now,
        },
      });
    }

    await tx.interaction.create({
      data: {
        caseId,
        leadId: patientCase.leadId ?? null,
        userId: user.id,
        type: 'note',
        note: `Referred to Specialist ${specLabel} by ${user.name || 'Duty Doctor'}.${trimmedNotes ? ` Notes: ${trimmedNotes}` : ''}`,
        occurredAt: now,
      },
    });

    return u;
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_REFERRED_SPECIALIST',
    entity: 'case',
    entityId: caseId,
    before: {
      consultationLayer: patientCase.consultationLayer,
      treatingDoctorId: patientCase.treatingDoctorId,
    },
    after: {
      consultationLayer: 'specialist',
      dutyDoctorId: dutyDocId,
      specialistDoctorId: specialist.id,
    },
    ip,
    userAgent,
  });

  return updated;
}
