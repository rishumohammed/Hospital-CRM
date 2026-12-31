import { prisma } from '../../database/client';
import { dayRangeInTz } from '../../utils/date';

export interface TimeOverlapCheckInput {
  patientId: number;
  therapistId?: number | null;
  roomId?: number | null;
  scheduledDate: Date;
  durationMinutes?: number;
  windowStart?: string;
  windowEnd?: string;
  excludeSessionId?: number;
  excludeVisitId?: number;
}

/**
 * Parses "HH:mm" into minutes since midnight.
 */
export function parseHhMmToMinutes(hhmm: string): number {
  const [hStr, mStr] = (hhmm || '09:00').split(':');
  const h = Math.max(0, Math.min(23, Number(hStr) || 0));
  const m = Math.max(0, Math.min(59, Number(mStr) || 0));
  return h * 60 + m;
}

/**
 * Formats minutes since midnight as "HH:mm".
 */
export function formatMinutesToHhMm(totalMins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Extracts [startMin, endMin] from either explicit windowStart/windowEnd or a Date + durationMinutes.
 */
export function resolveTimeWindowMinutes(
  scheduledDate: Date,
  durationMinutes = 60,
  windowStart?: string,
  windowEnd?: string
): { startMin: number; endMin: number; startLabel: string; endLabel: string } {
  const dur = Math.max(15, Number(durationMinutes) || 60);
  if (windowStart) {
    const startMin = parseHhMmToMinutes(windowStart);
    const endMin = windowEnd ? Math.max(startMin + 15, parseHhMmToMinutes(windowEnd)) : startMin + dur;
    return {
      startMin,
      endMin,
      startLabel: formatMinutesToHhMm(startMin),
      endLabel: formatMinutesToHhMm(endMin),
    };
  }

  const startMin = scheduledDate.getHours() * 60 + scheduledDate.getMinutes();
  const endMin = startMin + dur;
  return {
    startMin,
    endMin,
    startLabel: formatMinutesToHhMm(startMin),
    endLabel: formatMinutesToHhMm(endMin),
  };
}

/**
 * Returns true when two half-open intervals [aStart, aEnd) and [bStart, bEnd) overlap.
 */
export function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Enforces strict non-overlap across TherapySession and ScheduledVisit for:
 * 1) Same Patient (prevents Therapy & Physiotherapy overlapping)
 * 2) Same Therapist / Physiotherapist (prevents double-booking staff)
 * 3) Same Room (when roomId is provided)
 */
export async function assertNoTimeOverlap(
  txOrPrisma: any,
  input: TimeOverlapCheckInput
): Promise<void> {
  if (input.windowStart === 'TBD' || input.windowEnd === 'TBD') {
    return;
  }
  const { start: dayStart, end: dayEnd } = dayRangeInTz(input.scheduledDate);

  const target = resolveTimeWindowMinutes(
    input.scheduledDate,
    input.durationMinutes,
    input.windowStart,
    input.windowEnd
  );

  const entityOr: any[] = [{ patientId: input.patientId }];
  if (input.therapistId) entityOr.push({ therapistId: input.therapistId });
  if (input.roomId) entityOr.push({ roomId: input.roomId });

  const visitOr: any[] = [{ case: { patientId: input.patientId } }];
  if (input.therapistId) visitOr.push({ therapistId: input.therapistId });
  if (input.roomId) visitOr.push({ roomId: input.roomId });

  const [sessions, visits] = await Promise.all([
    txOrPrisma.therapySession.findMany({
      where: {
        ...(input.excludeSessionId ? { id: { not: input.excludeSessionId } } : {}),
        scheduledDate: { gte: dayStart, lte: dayEnd },
        executionStatus: { in: ['queued', 'in_progress'] },
        OR: entityOr,
      },
      include: {
        patient: { select: { id: true, name: true } },
        therapy: { select: { labelEn: true, category: true } },
        therapist: { select: { id: true, name: true } },
      },
    }),
    txOrPrisma.scheduledVisit.findMany({
      where: {
        ...(input.excludeVisitId ? { id: { not: input.excludeVisitId } } : {}),
        scheduledDate: { gte: dayStart, lte: dayEnd },
        status: { in: ['planned', 'reminded', 'attended'] },
        OR: visitOr,
      },
      include: {
        case: { include: { patient: { select: { id: true, name: true } } } },
        therapy: { select: { labelEn: true, category: true } },
        schedule: { include: { therapy: { select: { labelEn: true, category: true } } } },
        therapist: { select: { id: true, name: true } },
      },
    }),
  ]);

  const throwConflict = (who: string, label: string, existingStart: string, existingEnd: string) => {
    const err: any = new Error(
      `Time conflict: ${who} already has "${label}" scheduled from ${existingStart} to ${existingEnd} on this date.`
    );
    err.statusCode = 409;
    err.code = 'TIME_CONFLICT';
    throw err;
  };

  for (const s of sessions) {
    const existing = resolveTimeWindowMinutes(new Date(s.scheduledDate), s.durationMinutes);
    if (!intervalsOverlap(target.startMin, target.endMin, existing.startMin, existing.endMin)) continue;

    const svcName = s.therapy?.labelEn || 'Session';
    if (s.patientId === input.patientId) {
      throwConflict(`Patient ${s.patient?.name || ''}`.trim(), svcName, existing.startLabel, existing.endLabel);
    }
    if (input.therapistId && s.therapistId === input.therapistId) {
      throwConflict(`Therapist ${s.therapist?.name || ''}`.trim(), svcName, existing.startLabel, existing.endLabel);
    }
    if (input.roomId && s.roomId === input.roomId) {
      throwConflict(`Room #${input.roomId}`, svcName, existing.startLabel, existing.endLabel);
    }
  }

  for (const v of visits) {
    if (v.windowStart === 'TBD' || v.windowEnd === 'TBD') continue;
    const existing = resolveTimeWindowMinutes(
      new Date(v.scheduledDate),
      v.schedule?.durationMinutes || 60,
      v.windowStart,
      v.windowEnd
    );
    if (!intervalsOverlap(target.startMin, target.endMin, existing.startMin, existing.endMin)) continue;

    const svcName = v.therapy?.labelEn || v.schedule?.therapy?.labelEn || 'Scheduled Visit';
    if (v.case?.patientId === input.patientId) {
      throwConflict(`Patient ${v.case?.patient?.name || ''}`.trim(), svcName, existing.startLabel, existing.endLabel);
    }
    if (input.therapistId && v.therapistId === input.therapistId) {
      throwConflict(`Therapist ${v.therapist?.name || ''}`.trim(), svcName, existing.startLabel, existing.endLabel);
    }
    if (input.roomId && v.roomId === input.roomId) {
      throwConflict(`Room #${input.roomId}`, svcName, existing.startLabel, existing.endLabel);
    }
  }
}

export const dbPrisma = prisma;
