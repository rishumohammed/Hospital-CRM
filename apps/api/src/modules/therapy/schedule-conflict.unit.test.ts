import { describe, it, expect } from 'vitest';
import {
  intervalsOverlap,
  parseHhMmToMinutes,
  formatMinutesToHhMm,
  resolveTimeWindowMinutes,
} from './schedule-conflict.service';

describe('schedule-conflict.service time window helpers', () => {
  it('parses and formats HH:mm strings accurately', () => {
    expect(parseHhMmToMinutes('09:30')).toBe(570);
    expect(formatMinutesToHhMm(570)).toBe('09:30');
    expect(formatMinutesToHhMm(615)).toBe('10:15');
  });

  it('detects overlapping intervals and allows adjacent back-to-back slots', () => {
    // 09:00-10:00 vs 09:30-10:30 -> overlap
    expect(intervalsOverlap(540, 600, 570, 630)).toBe(true);
    // 09:00-10:00 vs 10:00-11:00 -> back-to-back, no overlap
    expect(intervalsOverlap(540, 600, 600, 660)).toBe(false);
    // 09:00-10:00 vs 10:30-11:30 -> no overlap
    expect(intervalsOverlap(540, 600, 630, 690)).toBe(false);
  });

  it('resolves explicit windowStart/windowEnd and Date + durationMinutes', () => {
    const d = new Date('2026-12-05T09:00:00');
    const explicit = resolveTimeWindowMinutes(d, 60, '09:00', '10:30');
    expect(explicit).toEqual({
      startMin: 540,
      endMin: 630,
      startLabel: '09:00',
      endLabel: '10:30',
    });

    const fromDate = resolveTimeWindowMinutes(d, 45);
    expect(fromDate).toEqual({
      startMin: 540,
      endMin: 585,
      startLabel: '09:00',
      endLabel: '09:45',
    });
  });
});

