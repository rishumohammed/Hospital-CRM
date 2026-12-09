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
          <span class="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center text-sm font-semibold shadow-md shadow-blue-500/20">
            <UIcon name="i-heroicons-heart" class="w-4 h-4" />
          </span>
          <span>Clinical &amp; Doctor Consultations Report</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Doctor consultation audit evaluating scheduled OPD, patient show rates, no-shows, and treatment conversions.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || doctors.length === 0"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[40px] cursor-pointer disabled:opacity-50"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-blue-600" />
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
          v-for="p in presetButtons"
          :key="p.key"
          type="button"
          @click="selectPreset(p.key)"
          :class="[
            'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all min-h-[36px] cursor-pointer whitespace-nowrap',
            activePreset === p.key
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          ]"
        >
          {{ p.label }}
        </button>
      </div>

      <div class="flex items-center gap-3 flex-wrap">
        <div v-if="activePreset === 'custom'" class="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
          <span class="text-slate-400 font-medium">From:</span>
          <input type="date" v-model="customStart" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <span class="text-slate-400 font-medium ml-1">To:</span>
          <input type="date" v-model="customEnd" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <button @click="loadData" class="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700 ml-1">Apply</button>
        </div>

        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Status:</label>
          <select
            v-model="selectedStatus"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 min-h-[36px] cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="visited">Attended / Visited</option>
            <option value="booked">Booked / Pending</option>
            <option value="missed">Missed / No-Show</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branch:</label>
          <select
            v-model="selectedBranchId"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 min-h-[36px] cursor-pointer"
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
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Consultations Scheduled</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">{{ totals.totalScheduled }}</div>
        <div class="text-[11px] text-slate-500">Across all clinical departments</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Patient Show Rate</div>
        <div class="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{{ totals.showRate }}%</div>
        <div class="text-[11px] text-slate-500">{{ totals.attended }} attended • {{ totals.missed }} missed</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Treatment Conversion</div>
        <div class="text-3xl font-bold text-blue-600 dark:text-blue-400">{{ totals.conversionRate }}%</div>
        <div class="text-[11px] text-slate-500">{{ totals.treatmentsConverted }} accepted treatment plans</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Consultation Deposits</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">₹{{ totals.totalDeposits.toLocaleString('en-IN') }}</div>
        <div class="text-[11px] text-slate-500">Directly recorded on cases</div>
      </div>
    </div>

    <!-- Doctor-Wise Performance Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          Doctor &amp; Specialist Performance Summary
        </h3>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Doctor / Specialist</th>
              <th class="py-3 px-3.5 text-center">Scheduled</th>
              <th class="py-3 px-3.5 text-center">Attended (OP)</th>
              <th class="py-3 px-3.5 text-center">Missed / No-Show</th>
              <th class="py-3 px-3.5 text-center">Cancelled</th>
              <th class="py-3 px-3.5 text-center">Show Rate %</th>
              <th class="py-3 px-3.5 text-center">Treatments Started</th>
              <th class="py-3 px-3.5 text-center">Conversion %</th>
              <th class="py-3 px-3.5 text-right">Deposits Recorded</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="9" class="py-10 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Compiling doctor statistics...
              </td>
            </tr>
            <tr v-else-if="doctors.length === 0">
              <td colspan="9" class="py-10 text-center text-slate-400">
                No doctor consultations found for this period.
              </td>
            </tr>
            <tr
              v-else
              v-for="d in doctors"
              :key="d.doctorName"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5 font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 flex items-center justify-center text-[10px] font-bold">
                  {{ d.doctorName.charAt(0) }}
                </span>
                <span>{{ d.doctorName }}</span>
              </td>
              <td class="py-3 px-3.5 text-center font-medium">{{ d.totalScheduled }}</td>
              <td class="py-3 px-3.5 text-center font-semibold text-emerald-600">{{ d.attended }}</td>
              <td class="py-3 px-3.5 text-center font-medium text-rose-500">{{ d.missed }}</td>
              <td class="py-3 px-3.5 text-center font-medium text-slate-400">{{ d.cancelled }}</td>
              <td class="py-3 px-3.5 text-center font-bold text-blue-600">{{ d.showRate }}%</td>
              <td class="py-3 px-3.5 text-center font-semibold text-amber-600">{{ d.treatmentsConverted }}</td>
              <td class="py-3 px-3.5 text-center font-bold text-emerald-600">{{ d.conversionRate }}%</td>
              <td class="py-3 px-3.5 text-right font-mono font-bold">₹{{ d.totalDeposits.toLocaleString('en-IN') }}</td>
            </tr>
          </tbody>
          <tfoot v-if="doctors.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-slate-100">
            <tr>
              <td class="py-3.5 px-3.5 uppercase tracking-wider">Hospital Clinical Total</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.totalScheduled }}</td>
              <td class="py-3.5 px-3.5 text-center text-emerald-600">{{ totals.attended }}</td>
              <td class="py-3.5 px-3.5 text-center text-rose-500">{{ totals.missed }}</td>
              <td class="py-3.5 px-3.5 text-center text-slate-400">{{ totals.cancelled }}</td>
              <td class="py-3.5 px-3.5 text-center text-blue-600">{{ totals.showRate }}%</td>
              <td class="py-3.5 px-3.5 text-center text-amber-600">{{ totals.treatmentsConverted }}</td>
              <td class="py-3.5 px-3.5 text-center text-emerald-600">{{ totals.conversionRate }}%</td>
              <td class="py-3.5 px-3.5 text-right font-mono font-extrabold text-emerald-600">
                ₹{{ totals.totalDeposits.toLocaleString('en-IN') }}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- Detailed Appointment Audit Ledger -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          Individual Consultation Audit Records
        </h3>
        <div class="flex items-center gap-3">
          <div class="flex items-center gap-2">
            <label class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Status:</label>
            <select
              v-model="tableStatusFilter"
              class="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">All Statuses</option>
              <option value="visited">Visited</option>
              <option value="booked">Booked</option>
              <option value="missed">Missed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <span class="text-xs text-slate-400">
            {{ filteredAppointments.length }} records
          </span>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Date &amp; Time</th>
              <th class="py-3 px-3.5">Doctor</th>
              <th class="py-3 px-3.5">Patient Name</th>
              <th class="py-3 px-3.5">Phone</th>
              <th class="py-3 px-3.5">Lead Source</th>
              <th class="py-3 px-3.5">Status</th>
              <th class="py-3 px-3.5">Case Stage</th>
              <th class="py-3 px-3.5 text-right">Deposit</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="8" class="py-10 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Loading consultation audit logs...
              </td>
            </tr>
            <tr v-else-if="filteredAppointments.length === 0">
              <td colspan="8" class="py-10 text-center text-slate-400">
                No appointment logs in this selection.
              </td>
            </tr>
            <tr
              v-else
              v-for="a in filteredAppointments"
              :key="a.id"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5 font-medium whitespace-nowrap">{{ a.appointmentDate }}</td>
              <td class="py-3 px-3.5 font-semibold text-blue-600">{{ a.doctorName }}</td>
              <td class="py-3 px-3.5 font-bold text-slate-800 dark:text-slate-200">
                {{ a.patientName }}
                <span v-if="a.patientCode" class="text-[10px] block font-mono text-slate-400">MRN: {{ a.patientCode }}</span>
              </td>
              <td class="py-3 px-3.5 font-mono text-slate-500">{{ a.mobile || '-' }}</td>
              <td class="py-3 px-3.5">{{ a.source }}</td>
              <td class="py-3 px-3.5">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                    a.status === 'visited' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300' :
                    a.status === 'booked' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300' :
                    a.status === 'missed' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300' :
                    'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300'
                  ]"
                >
                  {{ a.status }}
                </span>
              </td>
              <td class="py-3 px-3.5 font-medium text-slate-600 dark:text-slate-300">{{ a.caseStage || 'Consultation Only' }}</td>
              <td class="py-3 px-3.5 text-right font-mono font-semibold">
                {{ a.depositAmount > 0 ? '₹' + a.depositAmount.toLocaleString('en-IN') : '-' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import { exportToCsv, printCurrentReport, getDateRangePresets } from '~/utils/export-helpers';

const api = useApi();

const loading = ref(false);
const activePreset = ref('today');
const customStart = ref('');
const customEnd = ref('');
const selectedBranchId = ref<number | null>(null);
const selectedStatus = ref('all');
const branches = ref<any[]>([]);

const presetButtons = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'custom', label: 'Custom' },
];

const doctors = ref<any[]>([]);
const appointments = ref<any[]>([]);
const tableStatusFilter = ref('all');
const filteredAppointments = computed(() => {
  if (tableStatusFilter.value === 'all') return appointments.value;
  return appointments.value.filter((a: any) => a.status === tableStatusFilter.value);
});
const totals = ref({
  totalScheduled: 0,
  attended: 0,
  missed: 0,
  cancelled: 0,
  treatmentsConverted: 0,
  totalDeposits: 0,
  showRate: 0,
  conversionRate: 0,
});

async function loadBranches() {
  try {
    const res = await api.get('/branches');
    branches.value = Array.isArray(res) ? res : res?.data || [];
  } catch (err) {
    console.error('Failed to load branches:', err);
  }
}

function selectPreset(key: string) {
  activePreset.value = key;
  if (key !== 'custom') {
    const presets = getDateRangePresets() as any;
    if (presets[key]) {
      customStart.value = presets[key].start;
      customEnd.value = presets[key].end;
    }
    loadData();
  }
}

async function loadData() {
  loading.value = true;
  try {
    const query: any = {};
    if (activePreset.value === 'custom') {
      if (customStart.value) query.startDate = customStart.value;
      if (customEnd.value) query.endDate = customEnd.value;
    } else {
      const presets = getDateRangePresets() as any;
      if (presets[activePreset.value]) {
        query.startDate = presets[activePreset.value].start;
        query.endDate = presets[activePreset.value].end;
      }
    }
    if (selectedBranchId.value) query.branchId = selectedBranchId.value;
    if (selectedStatus.value !== 'all') query.status = selectedStatus.value;

    const res = await api.get('/reports/business/doctor-consultations', { params: query });
    doctors.value = res.doctors || [];
    appointments.value = res.appointments || [];
    totals.value = res.totals || totals.value;
  } catch (err) {
    console.error('Failed to load doctor consultations report:', err);
  } finally {
    loading.value = false;
  }
}

function downloadCsv() {
  const headers = [
    'Doctor Name',
    'Scheduled Consultations',
    'Attended (OP)',
    'Missed / No-Show',
    'Cancelled',
    'Show Rate %',
    'Treatments Started',
    'Conversion Rate %',
    'Deposits Recorded (INR)',
  ];

  const exportRows = doctors.value.map((d) => [
    d.doctorName,
    d.totalScheduled,
    d.attended,
    d.missed,
    d.cancelled,
    `${d.showRate}%`,
    d.treatmentsConverted,
    `${d.conversionRate}%`,
    d.totalDeposits,
  ]);

  exportRows.push([
    'HOSPITAL CLINICAL TOTAL',
    totals.value.totalScheduled,
    totals.value.attended,
    totals.value.missed,
    totals.value.cancelled,
    `${totals.value.showRate}%`,
    totals.value.treatmentsConverted,
    `${totals.value.conversionRate}%`,
    totals.value.totalDeposits,
  ]);

  exportToCsv(`Samads_Elements_Doctor_Consultations_${activePreset.value}.csv`, headers, exportRows);
}

onMounted(() => {
  loadBranches();
  selectPreset('this_month');
});
</script>

