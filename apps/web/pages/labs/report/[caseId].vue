<template>
  <div class="max-w-5xl mx-auto pb-16 space-y-6">
    <!-- Screen-only Header & Actions -->
    <div class="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          :to="route.query.labId ? `/labs/${route.query.labId}` : '/labs'"
          class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xs"
        >
          <span>←</span>
          <span>{{ route.query.labId ? 'Back to Lab Details' : 'Back to Labs Register' }}</span>
        </NuxtLink>
        <div>
          <h1 class="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Diagnostic Lab Report Entry
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Enter test results for each prescribed investigation, save, and print.
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap">
        <button
          type="button"
          :disabled="isSavingAll || labs.length === 0"
          @click="saveAllReports(false)"
          class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm shadow-teal-600/20 cursor-pointer"
        >
          <UIcon name="i-heroicons-check-circle" class="w-4 h-4" />
          <span>{{ isSavingAll ? 'Saving...' : 'Save All Results' }}</span>
        </button>
        <button
          type="button"
          :disabled="isSavingAll || labs.length === 0"
          @click="saveAllReports(true)"
          class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          <span>Save & Print Report</span>
        </button>
      </div>
    </div>

    <!-- Loading / Error -->
    <div v-if="isLoading" class="print:hidden p-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-500 text-sm">
      Loading prescribed lab tests...
    </div>

    <div v-else-if="loadError" class="print:hidden p-6 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl text-rose-700 dark:text-rose-300 text-sm">
      {{ loadError }}
    </div>

    <template v-else>
      <!-- Status Toast -->
      <div
        v-if="saveBanner"
        class="print:hidden p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between"
      >
        <span>{{ saveBanner }}</span>
        <button type="button" @click="saveBanner = ''" class="text-emerald-600 hover:text-emerald-800">✕</button>
      </div>

      <!-- Patient & Case Summary Card (Screen) -->
      <div class="print:hidden bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-2xs">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Patient</p>
            <p class="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{{ caseInfo?.patient?.name || 'Patient' }}</p>
            <p class="font-mono text-[11px] text-teal-600 dark:text-teal-400">{{ caseInfo?.patient?.patientCode || '' }}</p>
          </div>
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Age / Phone</p>
            <p class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
              {{ patientAgeDisplay }}
            </p>
            <p class="text-slate-500">{{ caseInfo?.patient?.mobileNorm || '—' }}</p>
          </div>
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Prescribed By / Case</p>
            <p class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
              {{ doctorDisplayName }}
            </p>
            <p class="text-slate-500 font-mono">Case #{{ caseId }} • {{ caseInfo?.department?.labelEn || 'OPD' }}</p>
          </div>
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Prescribed Tests</p>
            <p class="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{{ labs.length }} Test(s)</p>
            <p class="text-slate-500">{{ caseInfo?.branch?.name || '' }}</p>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="labs.length === 0" class="print:hidden p-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-500 text-sm">
        No lab investigations prescribed for Case #{{ caseId }}.
      </div>

      <!-- Editable Cards for Each Prescribed Test (Screen) -->
      <div v-else class="print:hidden space-y-5">
        <div
          v-for="lab in labs"
          :key="lab.id"
          :class="[
            'bg-white dark:bg-slate-800 rounded-2xl border p-5 shadow-2xs space-y-4 transition-all',
            focusedLabId === lab.id
              ? 'border-teal-500 ring-2 ring-teal-500/20'
              : 'border-slate-200 dark:border-slate-700'
          ]"
        >
          <!-- Test Header -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700/80 pb-3.5">
            <div>
              <div class="flex items-center gap-2.5 flex-wrap">
                <h2 class="text-base font-bold text-slate-900 dark:text-white">{{ lab.testName }}</h2>
                <span
                  :class="[
                    'px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize',
                    lab.status === 'reviewed'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : lab.status === 'report_uploaded'
                      ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                      : lab.status === 'sample_collected'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  ]"
                >
                  {{ (lab.status || 'ordered').replace('_', ' ') }}
                </span>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {{ lab.category || 'Diagnostic Test' }}
                <span v-if="lab.sampleType">• Sample: {{ lab.sampleType }}</span>
                <span v-if="lab.orderedBy?.name">• Ordered by {{ lab.orderedBy.name }}</span>
              </p>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="addRow(lab.id)"
                class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                + Add Parameter
              </button>
              <button
                type="button"
                :disabled="savingLabId === lab.id"
                @click="saveSingleLab(lab.id)"
                class="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                {{ savingLabId === lab.id ? 'Saving...' : 'Save Test' }}
              </button>
            </div>
          </div>

          <!-- Panel Sub-Tests Selector (Select All / Deselect All / Pick Specific) -->
          <div
            v-if="getPanelSubTests(lab.testName).length > 0"
            class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-2"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Sub-Tests under {{ lab.testName }} ({{ selectedSubTestsCount(lab.id, lab.testName) }} / {{ getPanelSubTests(lab.testName).length }})
              </span>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  @click="selectAllPanelSubTests(lab.id, lab.testName)"
                  class="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 text-[11px] font-semibold cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  @click="deselectAllPanelSubTests(lab.id, lab.testName)"
                  class="px-2.5 py-1 rounded-lg bg-slate-200/70 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                >
                  Deselect All
                </button>
              </div>
            </div>

            <div class="flex flex-wrap gap-1.5">
              <label
                v-for="sub in getPanelSubTests(lab.testName)"
                :key="sub.name"
                :class="[
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors',
                  isSubTestSelected(lab.id, sub.name)
                    ? 'bg-teal-50 border-teal-300 text-teal-800 dark:bg-teal-950/40 dark:border-teal-700 dark:text-teal-200'
                    : 'bg-white border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400',
                ]"
              >
                <input
                  type="checkbox"
                  :checked="isSubTestSelected(lab.id, sub.name)"
                  @change="togglePanelSubTest(lab.id, sub)"
                  class="rounded text-teal-600"
                />
                <span>{{ sub.name }}</span>
              </label>
            </div>
          </div>

          <!-- Parameter Result Rows -->
          <div class="overflow-x-auto">
            <table class="w-full text-xs border-collapse">
              <thead>
                <tr class="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <th class="py-2 pr-2 w-[28%]">Parameter / Test Component</th>
                  <th class="py-2 px-2 w-[18%]">Result Value</th>
                  <th class="py-2 px-2 w-[14%]">Unit</th>
                  <th class="py-2 px-2 w-[22%]">Reference Range</th>
                  <th class="py-2 px-2 w-[14%]">Flag / Status</th>
                  <th class="py-2 pl-2 w-[4%]"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
                <tr v-for="(row, idx) in draftReports[lab.id]?.rows || []" :key="idx">
                  <td class="py-2 pr-2">
                    <input
                      v-model="row.parameter"
                      type="text"
                      placeholder="e.g. Hemoglobin"
                      class="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                    />
                  </td>
                  <td class="py-2 px-2">
                    <input
                      v-model="row.value"
                      type="text"
                      placeholder="e.g. 13.4"
                      class="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-semibold"
                    />
                  </td>
                  <td class="py-2 px-2">
                    <input
                      v-model="row.unit"
                      type="text"
                      placeholder="g/dL"
                      class="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                    />
                  </td>
                  <td class="py-2 px-2">
                    <input
                      v-model="row.referenceRange"
                      type="text"
                      placeholder="13.0 - 17.0"
                      class="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                    />
                  </td>
                  <td class="py-2 px-2">
                    <select
                      v-model="row.flag"
                      class="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Low">Low</option>
                      <option value="Abnormal">Abnormal</option>
                      <option value="">—</option>
                    </select>
                  </td>
                  <td class="py-2 pl-2 text-right">
                    <button
                      type="button"
                      @click="removeRow(lab.id, idx)"
                      class="text-slate-400 hover:text-rose-600 px-1.5 py-1 cursor-pointer"
                      title="Remove Row"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Impression / Findings -->
          <div>
            <label class="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Impression / Notes
            </label>
            <textarea
              v-model="draftReports[lab.id].impression"
              rows="2"
              placeholder="Clinical impression, remarks, or summary for this test..."
              class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            ></textarea>
          </div>
        </div>
      </div>

      <!-- Printable Diagnostic Laboratory Report (Visible when printing) -->
      <div class="hidden print:block text-slate-900 bg-white border border-slate-400 text-[11px] leading-snug">
        <!-- Top Full-Width Title Strip -->
        <div class="border-b border-slate-400 px-3 py-1.5 bg-slate-50 flex items-center justify-between">
          <div class="w-36"></div>
          <div class="text-center">
            <div class="text-sm font-extrabold uppercase tracking-wider text-slate-900">DIAGNOSTIC LABORATORY REPORT</div>
            <div class="text-[9px] text-slate-500">Clinical Pathology &amp; Diagnostic Services</div>
          </div>
          <div class="w-36 text-right text-[9px] font-bold uppercase text-slate-600">CONFIDENTIAL REPORT</div>
        </div>

        <!-- Full-Width Hospital Logo, Name, Address & Contact Header -->
        <div class="border-b border-slate-400 p-3 flex items-center gap-4 bg-white">
          <img src="/logo.webp" alt="Hospital Logo" class="h-12 w-auto max-w-[140px] object-contain shrink-0" />
          <div class="space-y-0.5 flex-1 min-w-0">
            <div class="text-sm font-extrabold uppercase tracking-wide text-slate-900">
              {{ caseInfo?.branch?.legalName || caseInfo?.branch?.name || "Samad's Elements Treatment And Research Center" }}
            </div>
            <div class="text-[10px] font-semibold text-slate-600">
              Traditional Treatment Centre{{ caseInfo?.branch?.name && caseInfo?.branch?.legalName && caseInfo?.branch?.name !== caseInfo?.branch?.legalName ? ` — ${caseInfo.branch.name}` : '' }}
            </div>
            <div class="text-[10px] text-slate-700">
              {{ caseInfo?.branch?.address || 'Hospital Address Line 1, City, State - PIN' }}
            </div>
            <div class="text-[10px] text-slate-600 font-mono">
              Tel: {{ caseInfo?.branch?.phone || '+91 00000 00000' }} &middot; Email: {{ caseInfo?.branch?.email || 'info@samadselements.com' }}
            </div>
            <div class="text-[10px] font-mono text-slate-700">
              <strong>GSTIN/UIN:</strong> {{ caseInfo?.branch?.gstin || 'Not Configured' }} &middot;
              <span class="font-sans"><strong>State:</strong> {{ caseInfo?.branch?.state || 'Kerala' }} (<strong>Code:</strong> {{ caseInfo?.branch?.stateCode || '32' }})</span>
            </div>
          </div>
        </div>

        <!-- Patient & Case Metadata Grid -->
        <div class="grid grid-cols-12 border-b border-slate-400">
          <div class="col-span-7 p-3 border-r border-slate-400 space-y-0.5">
            <div class="text-[9px] uppercase font-bold text-slate-500">Patient Details</div>
            <div class="font-bold text-xs text-slate-900">{{ caseInfo?.patient?.name || '—' }}</div>
            <div class="text-[10px] text-slate-700">
              <strong>UHID:</strong> {{ caseInfo?.patient?.patientCode || '—' }} &middot;
              <strong>Age:</strong> {{ patientAgeDisplay }}
            </div>
            <div class="text-[10px] font-mono text-slate-700">
              <strong>Mobile:</strong> {{ caseInfo?.patient?.mobileNorm || '—' }}
            </div>
          </div>
          <div class="col-span-5 grid grid-cols-2 text-[10px]">
            <div class="p-2 border-b border-r border-slate-300">
              <div class="text-[9px] text-slate-500 uppercase">Case ID</div>
              <div class="font-mono font-bold">#{{ caseId }}</div>
            </div>
            <div class="p-2 border-b border-slate-300">
              <div class="text-[9px] text-slate-500 uppercase">Report Date</div>
              <div class="font-semibold">{{ formatPrintDate(new Date()) }}</div>
            </div>
            <div class="p-2 col-span-2">
              <div class="text-[9px] text-slate-500 uppercase">Prescribed By</div>
              <div class="font-semibold">{{ doctorDisplayName }}</div>
            </div>
          </div>
        </div>

        <div class="p-4 space-y-5">

        <!-- Printable Test Sections -->
        <div v-for="lab in printableLabs" :key="`print-${lab.id}`" class="space-y-2 break-inside-avoid">
          <div class="flex items-center justify-between border-b border-slate-400 pb-1">
            <h3 class="text-sm font-bold uppercase tracking-wide">{{ lab.testName }}</h3>
            <span v-if="lab.sampleType" class="text-[11px] text-slate-600">Sample: {{ lab.sampleType }}</span>
          </div>

          <table v-if="lab.rows.length > 0" class="w-full text-xs border border-slate-300 border-collapse">
            <thead>
              <tr class="bg-slate-100 text-left">
                <th class="border border-slate-300 px-2.5 py-1.5 font-semibold">Test / Parameter</th>
                <th class="border border-slate-300 px-2.5 py-1.5 font-semibold">Result</th>
                <th class="border border-slate-300 px-2.5 py-1.5 font-semibold">Unit</th>
                <th class="border border-slate-300 px-2.5 py-1.5 font-semibold">Reference Range</th>
                <th class="border border-slate-300 px-2.5 py-1.5 font-semibold">Flag</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, rIdx) in lab.rows" :key="rIdx">
                <td class="border border-slate-300 px-2.5 py-1.5">{{ row.parameter || '—' }}</td>
                <td class="border border-slate-300 px-2.5 py-1.5 font-bold">{{ row.value || '—' }}</td>
                <td class="border border-slate-300 px-2.5 py-1.5">{{ row.unit || '—' }}</td>
                <td class="border border-slate-300 px-2.5 py-1.5">{{ row.referenceRange || '—' }}</td>
                <td class="border border-slate-300 px-2.5 py-1.5 font-semibold">{{ row.flag || '—' }}</td>
              </tr>
            </tbody>
          </table>

          <p v-if="lab.impression" class="text-xs text-slate-800 pt-1">
            <span class="font-semibold">Impression / Notes:</span> {{ lab.impression }}
          </p>
          <p v-if="lab.doctorReview" class="text-xs text-slate-800">
            <span class="font-semibold">Doctor Review:</span> {{ lab.doctorReview }}
          </p>
        </div>

        <!-- Signatures -->
        <div class="pt-12 flex items-end justify-between text-xs">
          <div class="border-t border-slate-400 pt-1.5 w-48 text-center">
            Lab Technician
          </div>
          <div class="border-t border-slate-400 pt-1.5 w-48 text-center">
            Authorized Signatory / Doctor
          </div>
        </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '~/stores/auth';

interface ReportRow {
  parameter: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: string;
}

interface DraftReport {
  rows: ReportRow[];
  impression: string;
}

const route = useRoute();
const authStore = useAuthStore();
const config = useRuntimeConfig();
const rawApiBase = config.public.apiBase || 'http://localhost:4000/api/v1';
const apiBase = rawApiBase.endsWith('/api/v1') ? rawApiBase : `${rawApiBase}/api/v1`;

const caseId = computed(() => Number(route.params.caseId));
const focusedLabId = computed(() => (route.query.labId ? Number(route.query.labId) : null));

const isLoading = ref(true);
const loadError = ref('');
const labs = ref<any[]>([]);
const caseInfo = ref<any | null>(null);
const draftReports = reactive<Record<number, DraftReport>>({});
const savingLabId = ref<number | null>(null);
const isSavingAll = ref(false);
const saveBanner = ref('');

const doctorDisplayName = computed(() => {
  const docName = caseInfo.value?.treatingDoctor?.name || labs.value[0]?.orderedBy?.name || '';
  if (!docName) return 'Attending Doctor';
  return docName.startsWith('Dr.') ? docName : `Dr. ${docName}`;
});

const patientAgeDisplay = computed(() => {
  if (caseInfo.value?.lead?.age) return `${caseInfo.value.lead.age} yrs`;
  const dob = caseInfo.value?.patient?.dateOfBirth;
  if (!dob) return '—';
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return '—';
  const age = Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  return age >= 0 ? `${age} yrs` : '—';
});

function createBlankRow(defaultParam = '', defaultUnit = '', defaultRange = ''): ReportRow {
  return {
    parameter: defaultParam,
    value: '',
    unit: defaultUnit,
    referenceRange: defaultRange,
    flag: 'Normal',
  };
}

interface CatalogEntry {
  unit?: string;
  referenceRange?: string;
  subTests?: Array<{ name: string; unit?: string | null; referenceRange?: string | null }>;
}

const catalogLookup = ref<Map<string, CatalogEntry>>(new Map());

function getPanelSubTests(testName: string) {
  const entry = catalogLookup.value.get(String(testName || '').trim().toLowerCase());
  return entry?.subTests || [];
}

function buildRowsFromCatalog(testName: string, catalogDefaults?: CatalogEntry): ReportRow[] {
  if (catalogDefaults?.subTests && catalogDefaults.subTests.length > 0) {
    return catalogDefaults.subTests.map((sub) =>
      createBlankRow(sub.name, sub.unit || '', sub.referenceRange || '')
    );
  }
  return [createBlankRow(testName || '', catalogDefaults?.unit || '', catalogDefaults?.referenceRange || '')];
}

function isSubTestSelected(labId: number, subName: string): boolean {
  const rows = draftReports[labId]?.rows || [];
  const norm = subName.trim().toLowerCase();
  return rows.some((r) => r.parameter.trim().toLowerCase() === norm);
}

function selectedSubTestsCount(labId: number, testName: string): number {
  const subs = getPanelSubTests(testName);
  return subs.filter((s) => isSubTestSelected(labId, s.name)).length;
}

function togglePanelSubTest(
  labId: number,
  sub: { name: string; unit?: string | null; referenceRange?: string | null }
) {
  if (!draftReports[labId]) {
    draftReports[labId] = { rows: [], impression: '' };
  }
  const rows = draftReports[labId].rows;
  const norm = sub.name.trim().toLowerCase();
  const idx = rows.findIndex((r) => r.parameter.trim().toLowerCase() === norm);
  if (idx >= 0) {
    rows.splice(idx, 1);
  } else {
    rows.push(createBlankRow(sub.name, sub.unit || '', sub.referenceRange || ''));
  }
}

function selectAllPanelSubTests(labId: number, testName: string) {
  const subs = getPanelSubTests(testName);
  if (!subs.length) return;
  if (!draftReports[labId]) {
    draftReports[labId] = { rows: [], impression: '' };
  }
  const existingByName = new Map(
    draftReports[labId].rows.map((r) => [r.parameter.trim().toLowerCase(), r])
  );
  const nextRows: ReportRow[] = [];
  for (const sub of subs) {
    const existing = existingByName.get(sub.name.trim().toLowerCase());
    if (existing) {
      nextRows.push(existing);
    } else {
      nextRows.push(createBlankRow(sub.name, sub.unit || '', sub.referenceRange || ''));
    }
  }
  // Keep any custom-added parameters that are not part of the panel list
  const panelNames = new Set(subs.map((s) => s.name.trim().toLowerCase()));
  for (const r of draftReports[labId].rows) {
    if (r.parameter.trim() && !panelNames.has(r.parameter.trim().toLowerCase())) {
      nextRows.push(r);
    }
  }
  draftReports[labId].rows = nextRows;
}

function deselectAllPanelSubTests(labId: number, testName: string) {
  const subs = getPanelSubTests(testName);
  if (!draftReports[labId]) return;
  const panelNames = new Set(subs.map((s) => s.name.trim().toLowerCase()));
  draftReports[labId].rows = draftReports[labId].rows.filter(
    (r) => !panelNames.has(r.parameter.trim().toLowerCase())
  );
}

function parseClinicalNotesToDraft(
  lab: any,
  catalogDefaults?: CatalogEntry
): DraftReport {
  const raw = (lab.clinicalNotes || '').trim();
  if (!raw) {
    return {
      rows: buildRowsFromCatalog(lab.testName || '', catalogDefaults),
      impression: '',
    };
  }

  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.format === 'lab_report_v1' && Array.isArray(parsed.rows)) {
      return {
        rows: parsed.rows.length > 0
          ? parsed.rows.map((r: any) => ({
              parameter: String(r.parameter || ''),
              value: String(r.value || ''),
              unit: String(r.unit || ''),
              referenceRange: String(r.referenceRange || ''),
              flag: String(r.flag ?? 'Normal'),
            }))
          : buildRowsFromCatalog(lab.testName || '', catalogDefaults),
        impression: String(parsed.impression || ''),
      };
    }
  } catch {
    // Fallback for plain text clinicalNotes
  }

  return {
    rows: buildRowsFromCatalog(lab.testName || '', catalogDefaults),
    impression: raw,
  };
}

function serializeDraft(draft: DraftReport): string {
  const cleanRows = draft.rows.filter(
    (r) => r.parameter.trim() || r.value.trim() || r.unit.trim() || r.referenceRange.trim()
  );
  return JSON.stringify({
    format: 'lab_report_v1',
    rows: cleanRows,
    impression: draft.impression.trim(),
  });
}

function hasReportContent(draft: DraftReport | undefined): boolean {
  if (!draft) return false;
  const hasRowValue = draft.rows.some((r) => r.parameter.trim() && r.value.trim());
  return hasRowValue || Boolean(draft.impression.trim());
}

const printableLabs = computed(() => {
  return labs.value
    .map((lab) => {
      const draft = draftReports[lab.id];
      const rows = (draft?.rows || []).filter((r) => r.parameter.trim() || r.value.trim());
      return {
        ...lab,
        rows,
        impression: draft?.impression?.trim() || '',
      };
    })
    .filter((l) => l.rows.length > 0 || l.impression || l.doctorReview);
});

function addRow(labId: number) {
  if (!draftReports[labId]) {
    draftReports[labId] = { rows: [], impression: '' };
  }
  draftReports[labId].rows.push(createBlankRow());
}

function removeRow(labId: number, idx: number) {
  const list = draftReports[labId]?.rows;
  if (!list) return;
  list.splice(idx, 1);
  if (list.length === 0) {
    list.push(createBlankRow());
  }
}

async function fetchCaseLabs() {
  isLoading.value = true;
  loadError.value = '';
  try {
    const headers: Record<string, string> = {};
    if (authStore.token) headers['authorization'] = `Bearer ${authStore.token}`;

    const [res, catalogRes] = await Promise.all([
      $fetch<any>(`${apiBase}/cases/${caseId.value}/labs`, { headers }),
      $fetch<any>(`${apiBase}/lab-tests?includeInactive=true`, { headers }).catch(() => ({ data: [] })),
    ]);
    labs.value = Array.isArray(res?.labs) ? res.labs : [];
    caseInfo.value = res?.caseInfo || null;

    const map = new Map<string, CatalogEntry>();
    for (const item of catalogRes?.data || []) {
      if (item?.name) {
        map.set(String(item.name).trim().toLowerCase(), {
          unit: item.unit || '',
          referenceRange: item.referenceRange || '',
          subTests: Array.isArray(item.subTests) ? item.subTests : [],
        });
      }
    }
    catalogLookup.value = map;

    for (const lab of labs.value) {
      const defaults = map.get(String(lab.testName || '').trim().toLowerCase());
      draftReports[lab.id] = parseClinicalNotesToDraft(lab, defaults);
    }
  } catch (err: any) {
    loadError.value = err?.data?.error?.message || err?.message || 'Failed to load prescribed lab tests.';
  } finally {
    isLoading.value = false;
  }
}

async function persistLab(lab: any) {
  const draft = draftReports[lab.id];
  if (!draft) return;

  const headers: Record<string, string> = {};
  if (authStore.token) headers['authorization'] = `Bearer ${authStore.token}`;

  const nextStatus =
    lab.status === 'reviewed'
      ? 'reviewed'
      : hasReportContent(draft)
      ? 'report_uploaded'
      : lab.status;

  const updated = await $fetch<any>(`${apiBase}/labs/${lab.id}`, {
    method: 'PATCH',
    headers,
    body: {
      status: nextStatus,
      clinicalNotes: serializeDraft(draft),
    },
  });

  if (updated) {
    lab.status = updated.status;
    lab.clinicalNotes = updated.clinicalNotes;
  }
}

async function saveSingleLab(labId: number) {
  const lab = labs.value.find((l) => l.id === labId);
  if (!lab) return;
  savingLabId.value = labId;
  saveBanner.value = '';
  try {
    await persistLab(lab);
    await navigateTo(`/labs/${lab.id}`);
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to save lab report.');
  } finally {
    savingLabId.value = null;
  }
}

async function saveAllReports(andPrint: boolean) {
  isSavingAll.value = true;
  saveBanner.value = '';
  try {
    for (const lab of labs.value) {
      if (hasReportContent(draftReports[lab.id])) {
        await persistLab(lab);
      }
    }
    if (andPrint) {
      saveBanner.value = 'All entered lab test results saved.';
      await nextTick();
      window.print();
    } else {
      const target = route.query.labId ? `/labs/${route.query.labId}` : '/labs';
      await navigateTo(target);
    }
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to save lab reports.');
  } finally {
    isSavingAll.value = false;
  }
}

function formatPrintDate(d: Date) {
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

onMounted(() => {
  fetchCaseLabs();
});
</script>
