import { describe, it, expect } from 'vitest';
import en from '../locales/en.json';

describe('Locales configuration (English-Only Indian Hospital Standard)', () => {
  it('English locale file is valid and contains core navigation keys', () => {
    expect(en.app_name).toBeDefined();
    expect(en.nav.my_work).toBe('Dashboard');
    expect(en.nav.support_desk).toBe('Support');
    expect(en.nav.doctor_view).toBe('OPD');
    expect(en.nav.admission_desk).toBe('IPD');
    expect(en.nav.aftercare_desk).toBe('After Care');
    expect(en.nav.cases).toBe('Cases');
    expect(en.nav.patients).toBe('Patients');
    expect(en.nav.labs).toBe('Labs');
    expect(en.nav.pharmacy).toBe('Pharmacy');
    expect(en.nav.products).toBe('Products & Stock');
    expect(en.nav.customers).toBe('Customers');
  });

  it('keeps desk, case, and report labels consistent with navigation', () => {
    expect(en.desks.support_title).toBe(en.nav.support_desk);
    expect(en.desks.doctor_title).toBe(en.nav.doctor_view);
    expect(en.desks.admission_title).toBe(en.nav.admission_desk);
    expect(en.desks.aftercare_title).toBe(en.nav.aftercare_desk);
    expect(en.admission.title).toBe(en.nav.admission_desk);
    expect(en.aftercare.title).toBe(en.nav.aftercare_desk);
    expect(en.cases.title).toBe(en.nav.cases);
    expect(en.cases.doctor_desk).toBe(en.nav.doctor_view);
    expect(en.reports.support_tab).toBe(en.nav.support_desk);
    expect(en.reports.admission_tab).toBe(en.nav.admission_desk);
    expect(en.reports.aftercare_tab).toBe(en.nav.aftercare_desk);
  });

  it('contains standard care types and pathway keys', () => {
    expect(en.cases.opd_course).toBe('OPD Therapy Course (Day Care)');
    expect(en.cases.in_patient).toBe('IPD Inpatient Admission');
    expect(en.cases.consultation_only).toBe('OPD Consultation');
    expect(en.cases.ipd_pathway).toBe('IPD Admissions (Inpatient)');
  });
});
