import { describe, it, expect } from 'vitest';
import {
  consultationOutcomeSchema,
  recordDiagnosisSchema,
  recordVitalSchema,
} from '@hospital-crm/shared';

describe('Clinical Diagnosis & Blood Pressure (BP) Schemas', () => {
  describe('recordDiagnosisSchema', () => {
    it('accepts valid diagnosis with type and clinical notes', () => {
      const parsed = recordDiagnosisSchema.safeParse({
        diagnosis: 'Lumbar Spondylosis',
        diagnosisType: 'working',
        clinicalNotes: 'L4-L5 disc bulge confirmed',
      });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.diagnosis).toBe('Lumbar Spondylosis');
        expect(parsed.data.diagnosisType).toBe('working');
      }
    });

    it('rejects empty or too short diagnosis', () => {
      const parsed = recordDiagnosisSchema.safeParse({
        diagnosis: 'A',
      });
      expect(parsed.success).toBe(false);
    });
  });

  describe('recordVitalSchema', () => {
    it('accepts valid BP reading with optional pulse and context', () => {
      const parsed = recordVitalSchema.safeParse({
        systolic: 120,
        diastolic: 80,
        pulse: 72,
        position: 'sitting',
        context: 'inpatient_round',
        notes: 'Morning round stable',
      });
      expect(parsed.success).toBe(true);
    });

    it('rejects systolic <= diastolic', () => {
      const parsed = recordVitalSchema.safeParse({
        systolic: 80,
        diastolic: 120,
        context: 'periodic_visit',
      });
      expect(parsed.success).toBe(false);
    });

    it('rejects out-of-range BP values', () => {
      expect(
        recordVitalSchema.safeParse({ systolic: 350, diastolic: 80 }).success
      ).toBe(false);
      expect(
        recordVitalSchema.safeParse({ systolic: 120, diastolic: 10 }).success
      ).toBe(false);
    });
  });

  describe('consultationOutcomeSchema with diagnosis & BP', () => {
    it('accepts consultation outcome with optional diagnosis and BP', () => {
      const parsed = consultationOutcomeSchema.safeParse({
        careType: 'consultation_only',
        diagnosis: 'Essential Hypertension',
        diagnosisType: 'provisional',
        systolic: 142,
        diastolic: 92,
        pulse: 78,
        planNote: 'Lifestyle modification and follow-up in 2 weeks',
      });
      expect(parsed.success).toBe(true);
    });

    it('rejects partial BP (systolic without diastolic)', () => {
      const parsed = consultationOutcomeSchema.safeParse({
        careType: 'opd_course',
        systolic: 120,
      });
      expect(parsed.success).toBe(false);
    });

    it('rejects invalid BP (systolic <= diastolic) in consultation outcome', () => {
      const parsed = consultationOutcomeSchema.safeParse({
        careType: 'in_patient',
        systolic: 70,
        diastolic: 110,
      });
      expect(parsed.success).toBe(false);
    });
  });
});

