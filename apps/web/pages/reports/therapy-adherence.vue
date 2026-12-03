<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-16">
    <!-- Top Nav & Actions -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <NuxtLink
            to="/reports"
            class="text-xs font-semibold text-slate-500 hover:text-teal-600 transition-colors flex items-center gap-1"
          >
            <UIcon name="i-heroicons-arrow-left" class="w-3.5 h-3.5" />
            <span>Reports Hub</span>
          </NuxtLink>
        </div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
          <span class="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center text-sm font-semibold shadow-md shadow-amber-500/20">
            <UIcon name="i-heroicons-building-office-2" class="w-4 h-4" />
          </span>
          <span>IPD &amp; Therapy Course Adherence Report</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Treatment course completion tracking for De-addiction, Reflexology, and Inpatient admissions.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || rows.length === 0"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[40px] cursor-pointer disabled:opacity-50"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-amber-600" />
          <span>Download CSV</span>
        </button>

        <button
          type="button"
          @click="printCurrentReport"
          class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-slate-900/10 transition-all min-h-[40px] cursor-pointer"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          <span>Print / PDF</span>
        </button>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
        <button
          v-for="r in riskFilters"
          :key="r.key"
          type="button"
          @click="selectedRisk = r.key; loadData()"
          :class="[
            'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all min-h-[36px] cursor-pointer whitespace-nowrap',
            selectedRisk === r.key
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          ]"
        >
          {{ r.label }}
        </button>
      </div>

      <div class="flex items-center gap-3">
        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branch:</label>
          <select
            v-model="selectedBranchId"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-amber-500 min-h-[36px] cursor-pointer"
          >
            <option :value="null">All Branches</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Summary KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Active Treatment Courses</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">{{ totals.totalCourses }}</div>
        <div class="text-[11px] text-slate-500">De-addiction &amp; Inpatient cases</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">High Risk of Dropout</div>
        <div class="text-3xl font-bold text-rose-600 dark:text-rose-400">{{ totals.highRiskCount }}</div>
        <div class="text-[11px] text-slate-500">2+ consecutive missed visits</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Medium Risk Cases</div>
        <div class="text-3xl font-bold text-amber-600 dark:text-amber-400">{{ totals.mediumRiskCount }}</div>
        <div class="text-[11px] text-slate-500">Intermittent attendance</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Average Attendance Rate</div>
        <div class="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{{ totals.avgAttendanceRate }}%</div>
        <div class="text-[11px] text-slate-500">{{ totals.lowRiskCount }} fully compliant patients</div>
      </div>
    </div>

    <!-- Adherence Statement Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          Patient Therapy Adherence &amp; Session Register
        </h3>
        <span class="text-xs text-slate-400">{{ rows.length }} active courses</span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Patient Name</th>
              <th class="py-3 px-3.5">Mobile</th>
              <th class="py-3 px-3.5">Branch</th>
              <th class="py-3 px-3.5">Therapy Course</th>
              <th class="py-3 px-3.5">Doctor</th>
              <th class="py-3 px-3.5 text-center">Sessions Attended</th>
              <th class="py-3 px-3.5 text-center">Missed</th>
              <th class="py-3 px-3.5 text-center">Attendance %</th>
              <th class="py-3 px-3.5 text-center">Risk Level</th>
              <th class="py-3 px-3.5">Next Visit Due</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="10" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Loading therapy course adherence records...
              </td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="10" class="py-12 text-center text-slate-400">
                No treatment adherence cases found matching criteria.
              </td>
            </tr>
            <tr
              v-else
              v-for="r in rows"
              :key="r.id"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                {{ r.patientName }}
                <span v-if="r.patientCode" class="text-[10px] block font-mono text-slate-400">MRN: {{ r.patientCode }}</span>
              </td>
              <td class="py-3 px-3.5 font-mono text-slate-500 whitespace-nowrap">{{ r.mobile || '-' }}</td>
              <td class="py-3 px-3.5 whitespace-nowrap">{{ r.branchName }}</td>
              <td class="py-3 px-3.5 font-semibold text-slate-700 dark:text-slate-200">{{ r.therapies }}</td>
              <td class="py-3 px-3.5 text-blue-600 font-medium">{{ r.doctorName }}</td>
              <td class="py-3 px-3.5 text-center font-bold text-emerald-600">
                {{ r.completedSessions }} <span class="text-slate-400 font-normal">/ {{ r.totalSessions }}</span>
              </td>
              <td class="py-3 px-3.5 text-center font-semibold text-rose-500">{{ r.missedSessions }}</td>
              <td class="py-3 px-3.5 text-center font-bold">
                <span :class="r.attendanceRate >= 80 ? 'text-emerald-600' : r.attendanceRate >= 50 ? 'text-amber-600' : 'text-rose-500'">
                  {{ r.attendanceRate }}%
                </span>
              </td>
              <td class="py-3 px-3.5 text-center">
                <span
                  :class="[
                    'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                    r.adherenceRisk === 'high' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300' :
                    r.adherenceRisk === 'medium' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300' :
                    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                  ]"
                >
                  {{ r.adherenceRisk }} Risk
                </span>
              </td>
              <td class="py-3 px-3.5 font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                {{ r.nextVisitAt || 'Completed' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import { exportToCsv, printCurrentReport } from '~/utils/export-helpers';

const api = useApi();

const loading = ref(false);
const selectedRisk = ref('all');
const selectedBranchId = ref<number | null>(null);
const branches = ref<any[]>([]);

const riskFilters = [
  { key: 'all', label: 'All Adherence Levels' },
  { key: 'high', label: '🚨 High Risk (2+ Missed)' },
  { key: 'medium', label: '⚠️ Medium Risk' },
  { key: 'low', label: '✅ Low Risk (On-Track)' },
];

const rows = ref<any[]>([]);
const totals = ref({
  totalCourses: 0,
  highRiskCount: 0,
  mediumRiskCount: 0,
  lowRiskCount: 0,
  avgAttendanceRate: 100,
});

async function loadBranches() {
  try {
    const res = await api.get('/branches');
    branches.value = Array.isArray(res) ? res : res?.data || [];
  } catch (err) {
    console.error('Failed to load branches:', err);
  }
}

async function loadData() {
  loading.value = true;
  try {
    const query: any = {};
    if (selectedRisk.value !== 'all') query.risk = selectedRisk.value;
    if (selectedBranchId.value) query.branchId = selectedBranchId.value;

    const res = await api.get('/reports/business/therapy-adherence', { params: query });
    rows.value = res.rows || [];
    totals.value = res.totals || totals.value;
  } catch (err) {
    console.error('Failed to load therapy adherence report:', err);
  } finally {
    loading.value = false;
  }
}

function downloadCsv() {
  const headers = [
    'Patient Name',
    'MRN',
    'Mobile',
    'Branch',
    'Therapy Course',
    'Doctor',
    'Sessions Attended',
    'Total Sessions',
    'Missed Sessions',
    'Attendance %',
    'Adherence Risk',
    'Next Visit Due',
  ];

  const exportRows = rows.value.map((r) => [
    r.patientName,
    r.patientCode,
    r.mobile,
    r.branchName,
    r.therapies,
    r.doctorName,
    r.completedSessions,
    r.totalSessions,
    r.missedSessions,
    `${r.attendanceRate}%`,
    r.adherenceRisk,
    r.nextVisitAt || 'Completed',
  ]);

  exportToCsv(`Samads_Elements_Therapy_Adherence_${selectedRisk.value}.csv`, headers, exportRows);
}

onMounted(() => {
  loadBranches();
  loadData();
});
</script>

