export interface BpClassification {
  label: string;
  badgeClass: string;
}

export function classifyBloodPressure(systolic: number, diastolic: number): BpClassification {
  if (systolic >= 180 || diastolic >= 120) {
    return {
      label: 'Hypertensive Crisis',
      badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-300 dark:border-rose-800',
    };
  }
  if (systolic >= 140 || diastolic >= 90) {
    return {
      label: 'High (Stage 2)',
      badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    };
  }
  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    return {
      label: 'High (Stage 1)',
      badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    };
  }
  if (systolic >= 120 && systolic <= 129 && diastolic < 80) {
    return {
      label: 'Elevated',
      badgeClass: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/60 dark:text-yellow-300',
    };
  }
  if (systolic < 90 || diastolic < 60) {
    return {
      label: 'Low (Hypotension)',
      badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
    };
  }
  return {
    label: 'Normal',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  };
}

export function formatVitalContext(context?: string | null): string {
  switch (context) {
    case 'consultation':
      return 'Consultation';
    case 'inpatient_round':
      return 'IPD Ward Round';
    case 'periodic_visit':
      return 'Periodic Session';
    default:
      return 'General';
  }
}

export function formatDiagnosisType(type?: string | null): string {
  switch (type) {
    case 'final':
      return 'Final';
    case 'working':
      return 'Working';
    default:
      return 'Provisional';
  }
}

