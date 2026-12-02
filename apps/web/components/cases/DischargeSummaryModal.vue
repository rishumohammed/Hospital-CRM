<template>
  <UModal :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)" :ui="{ width: 'sm:max-w-3xl' }">
    <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl max-h-[90vh] overflow-y-auto">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-4">
        <div>
          <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Inpatient Discharge Summary
          </h3>
          <p class="text-xs text-slate-500 mt-0.5">
            Clinical summary of admission, diagnosis, vitals (BP), therapies, and discharge advice.
          </p>
        </div>
        <div class="flex items-center gap-2">
          <UButton
            v-if="summaryData"
            @click="printSummary"
            color="teal"
            icon="i-heroicons-printer"
            size="sm"
          >
            Print / Save PDF
          </UButton>
          <button type="button" @click="$emit('update:modelValue', false)" class="text-slate-400 hover:text-slate-600 p-1">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="py-12 flex justify-center">
        <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
      </div>

      <!-- Error -->
      <div v-else-if="errorMessage" class="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-medium">
        {{ errorMessage }}
      </div>

      <!-- Summary Content -->
      <div v-else-if="summaryData" class="space-y-5 text-sm text-slate-800 dark:text-slate-200">
        <!-- Patient & Admission Info Grid -->
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700">
          <div>
            <p class="text-[11px] uppercase font-semibold text-slate-400">Patient Name</p>
            <p class="font-semibold">{{ c.patient?.name }}</p>
            <p class="text-xs font-mono text-slate-500">{{ c.patient?.patientCode }}</p>
          </div>
          <div>
            <p class="text-[11px] uppercase font-semibold text-slate-400">Department &amp; Doctor</p>
            <p class="font-semibold">{{ c.department?.labelEn || '—' }}</p>
            <p class="text-xs text-slate-500">{{ c.treatingDoctor ? `Dr. ${c.treatingDoctor.name}` : 'Unassigned' }}</p>
          </div>
          <div>
            <p class="text-[11px] uppercase font-semibold text-slate-400">Ward / Bed</p>
            <p class="font-semibold">{{ c.wardBed || (c.bed ? `${c.bed.room?.name || ''} - ${c.bed.bedNo}` : '—') }}</p>
            <p class="text-xs text-slate-500">{{ c.branch?.name }}</p>
          </div>
          <div>
            <p class="text-[11px] uppercase font-semibold text-slate-400">Admission Date</p>
            <p class="font-medium text-xs">{{ formatDateTime(c.admissionDate) }}</p>
          </div>
          <div>
            <p class="text-[11px] uppercase font-semibold text-slate-400">Discharge Date</p>
            <p class="font-medium text-xs">{{ formatDateTime(c.dischargeDate || c.treatmentCompletedAt) }}</p>
          </div>
          <div>
            <p class="text-[11px] uppercase font-semibold text-slate-400">Contact</p>
            <p class="font-mono text-xs">{{ c.patient?.mobileNorm }}</p>
          </div>
        </div>

        <!-- Diagnosis -->
        <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
          <h4 class="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Diagnosis</h4>
          <p v-if="c.diagnosis" class="font-semibold whitespace-pre-line">{{ c.diagnosis }}</p>
          <p v-else class="text-xs text-slate-400 italic">No diagnosis recorded.</p>
        </div>

        <!-- Blood Pressure / Vitals Summary -->
        <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
          <h4 class="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            Blood Pressure (BP) &amp; Vitals
          </h4>
          <div v-if="c.vitals && c.vitals.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900">
              <span class="text-slate-500 block">First Recorded BP (Admission / Intake)</span>
              <span class="font-mono font-bold text-base">
                {{ c.vitals[0].systolic }}/{{ c.vitals[0].diastolic }} mmHg
              </span>
              <span v-if="c.vitals[0].pulse" class="ml-2 font-mono text-slate-500">Pulse: {{ c.vitals[0].pulse }} bpm</span>
              <div class="text-[11px] text-slate-400 mt-0.5">{{ formatDateTime(c.vitals[0].recordedAt) }}</div>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900">
              <span class="text-slate-500 block">Latest / Discharge BP</span>
              <span class="font-mono font-bold text-base">
                {{ latestVital.systolic }}/{{ latestVital.diastolic }} mmHg
              </span>
              <span v-if="latestVital.pulse" class="ml-2 font-mono text-slate-500">Pulse: {{ latestVital.pulse }} bpm</span>
              <div class="text-[11px] text-slate-400 mt-0.5">{{ formatDateTime(latestVital.recordedAt) }}</div>
            </div>
          </div>
          <p v-else class="text-xs text-slate-400 italic">No blood pressure readings recorded.</p>
        </div>

        <!-- Therapies / Course in Hospital -->
        <div v-if="c.schedules && c.schedules.length > 0" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Course in Hospital / Therapies</h4>
          <ul class="space-y-1 text-xs">
            <li v-for="s in c.schedules" :key="s.id" class="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
              <span class="font-medium">{{ s.therapy?.name || 'Therapy' }}</span>
              <span class="text-slate-500">
                {{ (s.visits || []).filter((v: any) => v.status === 'attended').length }} / {{ (s.visits || []).length }} sessions attended
              </span>
            </li>
          </ul>
        </div>

        <!-- Lab Investigations -->
        <div v-if="c.labInvestigations && c.labInvestigations.length > 0" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Lab Investigations</h4>
          <ul class="space-y-1 text-xs">
            <li v-for="lab in c.labInvestigations" :key="lab.id" class="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
              <span class="font-medium">{{ lab.testName }} <span class="text-slate-400">({{ lab.status }})</span></span>
              <span v-if="lab.doctorReview" class="text-slate-600 dark:text-slate-300">{{ lab.doctorReview }}</span>
            </li>
          </ul>
        </div>

        <!-- Prescriptions -->
        <div v-if="prescriptions.length > 0" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Discharge Medications</h4>
          <ul class="space-y-1 text-xs">
            <li v-for="order in prescriptions" :key="order.id" class="py-1 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
              <div v-for="item in order.items" :key="item.id" class="flex justify-between">
                <span>{{ item.product?.name || 'Medicine' }} &times; {{ item.quantity }}</span>
                <span class="text-slate-500">{{ order.dosageInstructions || '' }}</span>
              </div>
            </li>
          </ul>
        </div>

        <!-- Discharge Summary & Advice -->
        <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Discharge Summary &amp; Advice</h4>
          <p v-if="c.dischargeSummary" class="text-xs whitespace-pre-line leading-relaxed">{{ c.dischargeSummary }}</p>
          <p v-else class="text-xs text-slate-400 italic">No additional discharge advice recorded.</p>
        </div>
      </div>

      <div class="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
        <UButton type="button" @click="$emit('update:modelValue', false)" color="gray" variant="soft">
          Close
        </UButton>
        <UButton v-if="summaryData" type="button" @click="printSummary" color="teal" icon="i-heroicons-printer">
          Print / Save PDF
        </UButton>
      </div>
    </div>
  </UModal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useAuthStore } from '~/stores/auth';

const props = defineProps<{
  modelValue: boolean;
  caseId: number | null;
}>();

defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

const authStore = useAuthStore();
const config = useRuntimeConfig();

const loading = ref(false);
const errorMessage = ref('');
const summaryData = ref<any>(null);

const c = computed(() => summaryData.value?.case || {});
const prescriptions = computed(() => summaryData.value?.prescriptions || []);
const latestVital = computed(() => {
  const vitals = c.value?.vitals || [];
  return vitals.length > 0 ? vitals[vitals.length - 1] : null;
});

watch(
  () => [props.modelValue, props.caseId],
  async ([open, id]) => {
    if (open && id) {
      await fetchSummary(Number(id));
    }
  },
  { immediate: true }
);

async function fetchSummary(id: number) {
  loading.value = true;
  errorMessage.value = '';
  try {
    summaryData.value = await $fetch<any>(`${config.public.apiBase}/cases/${id}/discharge-summary`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || 'Failed to load discharge summary';
  } finally {
    loading.value = false;
  }
}

function formatDateTime(val?: string | null): string {
  if (!val) return '—';
  return new Date(val).toLocaleString();
}

function escapeHtml(str: any): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function printSummary() {
  if (!summaryData.value) return;
  const caseObj = c.value;
  const vitals = caseObj.vitals || [];
  const firstBp = vitals[0];
  const lastBp = vitals[vitals.length - 1];

  const therapiesHtml = (caseObj.schedules || [])
    .map((s: any) => {
      const attended = (s.visits || []).filter((v: any) => v.status === 'attended').length;
      return `<li><strong>${escapeHtml(s.therapy?.name || 'Therapy')}</strong>: ${attended} / ${(s.visits || []).length} sessions attended</li>`;
    })
    .join('');

  const labsHtml = (caseObj.labInvestigations || [])
    .map((l: any) => `<li><strong>${escapeHtml(l.testName)}</strong> (${escapeHtml(l.status)})${l.doctorReview ? ` — ${escapeHtml(l.doctorReview)}` : ''}</li>`)
    .join('');

  const medsHtml = (prescriptions.value || [])
    .flatMap((o: any) =>
      (o.items || []).map(
        (i: any) => `<li><strong>${escapeHtml(i.product?.name || 'Medicine')}</strong> &times; ${escapeHtml(i.quantity)}${o.dosageInstructions ? ` — ${escapeHtml(o.dosageInstructions)}` : ''}</li>`
      )
    )
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Discharge Summary - ${escapeHtml(caseObj.patient?.name || '')}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 32px; font-size: 13px; line-height: 1.5; }
    h1 { font-size: 20px; margin: 0 0 4px; color: #0f766e; }
    .sub { color: #64748b; font-size: 12px; margin-bottom: 18px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 18px; }
    .label { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .section { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; margin-bottom: 14px; }
    .section h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; margin: 0 0 6px; }
    ul { margin: 4px 0 0; padding-left: 18px; }
    .footer { margin-top: 36px; display: flex; justify-content: space-between; font-size: 12px; color: #475569; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <h1>INPATIENT DISCHARGE SUMMARY</h1>
  <div class="sub">${escapeHtml(caseObj.branch?.name || 'Hospital CRM')} &bull; Generated ${escapeHtml(new Date().toLocaleString())}</div>

  <div class="grid">
    <div><div class="label">Patient</div><strong>${escapeHtml(caseObj.patient?.name)}</strong><br/>UHID: ${escapeHtml(caseObj.patient?.patientCode)}</div>
    <div><div class="label">Department &amp; Doctor</div><strong>${escapeHtml(caseObj.department?.labelEn || '—')}</strong><br/>${caseObj.treatingDoctor ? 'Dr. ' + escapeHtml(caseObj.treatingDoctor.name) : 'Unassigned'}</div>
    <div><div class="label">Ward / Bed</div><strong>${escapeHtml(caseObj.wardBed || (caseObj.bed ? `${caseObj.bed.room?.name || ''} - ${caseObj.bed.bedNo}` : '—'))}</strong></div>
    <div><div class="label">Admission Date</div>${escapeHtml(formatDateTime(caseObj.admissionDate))}</div>
    <div><div class="label">Discharge Date</div>${escapeHtml(formatDateTime(caseObj.dischargeDate || caseObj.treatmentCompletedAt))}</div>
    <div><div class="label">Phone</div>${escapeHtml(caseObj.patient?.mobileNorm || '—')}</div>
  </div>

  <div class="section">
    <h2>Diagnosis</h2>
    <div>${caseObj.diagnosis ? escapeHtml(caseObj.diagnosis).replace(/\n/g, '<br/>') : '<em>Not recorded</em>'}</div>
  </div>

  <div class="section">
    <h2>Blood Pressure (BP) &amp; Vitals</h2>
    ${
      vitals.length > 0
        ? `<div><strong>Admission / First BP:</strong> ${firstBp.systolic}/${firstBp.diastolic} mmHg${firstBp.pulse ? ` (Pulse ${firstBp.pulse} bpm)` : ''} &bull; ${escapeHtml(formatDateTime(firstBp.recordedAt))}</div>
           <div><strong>Discharge / Latest BP:</strong> ${lastBp.systolic}/${lastBp.diastolic} mmHg${lastBp.pulse ? ` (Pulse ${lastBp.pulse} bpm)` : ''} &bull; ${escapeHtml(formatDateTime(lastBp.recordedAt))}</div>`
        : '<em>No blood pressure readings recorded</em>'
    }
  </div>

  ${therapiesHtml ? `<div class="section"><h2>Course in Hospital / Therapies</h2><ul>${therapiesHtml}</ul></div>` : ''}
  ${labsHtml ? `<div class="section"><h2>Lab Investigations</h2><ul>${labsHtml}</ul></div>` : ''}
  ${medsHtml ? `<div class="section"><h2>Discharge Medications</h2><ul>${medsHtml}</ul></div>` : ''}

  <div class="section">
    <h2>Discharge Summary &amp; Advice</h2>
    <div>${caseObj.dischargeSummary ? escapeHtml(caseObj.dischargeSummary).replace(/\n/g, '<br/>') : '<em>No additional discharge advice recorded</em>'}</div>
  </div>

  <div class="footer">
    <div>Patient / Attendant Signature</div>
    <div>Treating Doctor Signature (${caseObj.treatingDoctor ? 'Dr. ' + escapeHtml(caseObj.treatingDoctor.name) : 'Doctor'})</div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) {
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
}
</script>
