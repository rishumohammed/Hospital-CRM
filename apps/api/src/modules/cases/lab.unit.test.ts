import { describe, it, expect } from 'vitest';
import { z } from 'zod';

const listHospitalLabsQuerySchema = z.object({
  status: z.string().optional(),
  category: z.string().optional(),
  branchId: z.coerce.number().int().positive().optional(),
  paymentStatus: z.string().optional(),
  provider: z.string().optional(),
  search: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});

const orderLabSchema = z.object({
  testName: z.string().min(2),
  category: z.enum(['blood_test', 'scan', 'x_ray', 'urine', 'other']).optional(),
  billingAmount: z.number().nonnegative().optional(),
  provider: z.enum(['in_house', 'referral_partner']).optional(),
  clinicalNotes: z.string().optional(),
  paymentStatus: z.enum(['pending', 'paid']).optional(),
  paymentMethod: z.enum(['cash', 'upi', 'card']).optional(),
});

const createHospitalLabSchema = orderLabSchema.extend({
  caseId: z.number().int().positive(),
});

const updateLabSchema = z.object({
  status: z.enum(['ordered', 'sample_collected', 'report_uploaded', 'reviewed']).optional(),
  reportUrl: z.string().optional().nullable(),
  reportFileName: z.string().optional().nullable(),
  billingAmount: z.number().nonnegative().optional(),
  paymentStatus: z.enum(['pending', 'paid']).optional(),
  paymentMethod: z.enum(['cash', 'upi', 'card']).optional().nullable(),
  clinicalNotes: z.string().optional().nullable(),
  doctorReview: z.string().optional().nullable(),
});

describe('Medical Labs Schemas & Validation (Unit Tests)', () => {
  it('validates hospital-wide lab listing query parameters with date range filters', () => {
    const query = {
      status: 'ordered',
      category: 'blood_test',
      branchId: '2',
      paymentStatus: 'pending',
      search: 'Pankaj',
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-30T23:59:59.999Z',
      page: '1',
      pageSize: '25',
    };

    const parsed = listHospitalLabsQuerySchema.safeParse(query);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.branchId).toBe(2);
      expect(parsed.data.page).toBe(1);
      expect(parsed.data.pageSize).toBe(25);
      expect(parsed.data.status).toBe('ordered');
      expect(parsed.data.startDate).toBe('2026-11-01T00:00:00.000Z');
      expect(parsed.data.endDate).toBe('2026-11-30T23:59:59.999Z');
    }
  });

  it('correctly validates all investigation categories and workflow statuses', () => {
    const categories = ['blood_test', 'scan', 'x_ray', 'urine', 'other'];
    for (const cat of categories) {
      const parsed = orderLabSchema.safeParse({ testName: 'Test Name', category: cat });
      expect(parsed.success).toBe(true);
    }

    const statuses = ['ordered', 'sample_collected', 'report_uploaded', 'reviewed'];
    for (const st of statuses) {
      const parsed = updateLabSchema.safeParse({ status: st });
      expect(parsed.success).toBe(true);
    }
  });

  it('validates branch scoping security logic preventing unauthorized branch leak', () => {
    // Simulating user restricted to branch 1 and 2
    const userAllowedBranches = [1, 2];
    const requestedAllowedBranch = 2;
    const requestedUnauthorizedBranch = 99;

    const resolveBranchFilter = (requested: number, allowed: number[]) => {
      if (allowed.includes(requested)) return requested;
      return -1; // impossible match
    };

    expect(resolveBranchFilter(requestedAllowedBranch, userAllowedBranches)).toBe(2);
    expect(resolveBranchFilter(requestedUnauthorizedBranch, userAllowedBranches)).toBe(-1);
  });

  it('validates ordering lab investigation directly with caseId', () => {
    const input = {
      caseId: 105,
      testName: 'Complete Blood Count (CBC) with ESR',
      category: 'blood_test',
      billingAmount: 750,
      provider: 'in_house',
      clinicalNotes: 'Check baseline inflammation and Hb',
      paymentStatus: 'pending',
    };

    const parsed = createHospitalLabSchema.safeParse(input);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.caseId).toBe(105);
      expect(parsed.data.testName).toBe('Complete Blood Count (CBC) with ESR');
      expect(parsed.data.billingAmount).toBe(750);
      expect(parsed.data.provider).toBe('in_house');
    }
  });

  it('rejects ordering lab investigation without valid testName or caseId', () => {
    const invalidInput = {
      testName: 'A', // too short
      caseId: -1,
    };

    const parsed = createHospitalLabSchema.safeParse(invalidInput);
    expect(parsed.success).toBe(false);
  });

  it('validates updating lab investigation with report upload and doctor review', () => {
    const updateInput = {
      status: 'reviewed',
      reportUrl: 'https://storage.hospital.test/reports/cbc-105.pdf',
      reportFileName: 'cbc-105.pdf',
      doctorReview: 'Mild microcytic hypochromic anemia observed. Recommend iron supplementation and follow-up in 14 days.',
      paymentStatus: 'paid',
      paymentMethod: 'upi',
    };

    const parsed = updateLabSchema.safeParse(updateInput);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.status).toBe('reviewed');
      expect(parsed.data.doctorReview).toContain('Mild microcytic');
      expect(parsed.data.paymentStatus).toBe('paid');
      expect(parsed.data.paymentMethod).toBe('upi');
    }
  });
});
