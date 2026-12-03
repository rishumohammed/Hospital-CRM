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
          <span class="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center text-sm font-semibold shadow-md shadow-teal-500/20">
            <UIcon name="i-heroicons-phone" class="w-4 h-4" />
          </span>
          <span>Telecaller Calling &amp; Conversion Audit</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Staff productivity audit tracking calling volume, unique patient reach, follow-up compliance, and consultation bookings.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || telecallers.length === 0"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[40px] cursor-pointer disabled:opacity-50"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-teal-600" />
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
              ? 'bg-teal-600 text-white shadow-sm'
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
          <button @click="loadData" class="px-2.5 py-1 rounded-lg bg-teal-600 text-white text-[11px] font-semibold hover:bg-teal-700 ml-1">Apply</button>
        </div>

        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branch:</label>
          <select
            v-model="selectedBranchId"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 min-h-[36px] cursor-pointer"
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
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Calls Logged</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">{{ totals.totalCalls }}</div>
        <div class="text-[11px] text-slate-500">Across {{ telecallers.length }} active staff</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Unique Patients Contacted</div>
        <div class="text-3xl font-bold text-teal-600 dark:text-teal-400">{{ totals.uniqueLeadsContacted }}</div>
        <div class="text-[11px] text-slate-500">Distinct lead conversations</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Follow-up Completion Rate</div>
        <div class="text-3xl font-bold text-blue-600 dark:text-blue-400">{{ totals.callbackCompliance }}%</div>
        <div class="text-[11px] text-slate-500">{{ totals.callbacksDone }} completed of {{ totals.callbacksDue }} due</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Leads to Visited Conversion</div>
        <div class="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{{ totals.leadsToVisitRatio }}%</div>
        <div class="text-[11px] text-slate-500">{{ totals.patientsVisited }} visited of {{ totals.uniqueLeadsContacted }} leads</div>
      </div>
    </div>

    <!-- Telecaller Audit Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          Staff Calling Productivity &amp; Compliance Statement
        </h3>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Staff Member</th>
              <th class="py-3 px-3.5">Role</th>
              <th class="py-3 px-3.5 text-center">Calls Logged</th>
              <th class="py-3 px-3.5 text-center">Unique Leads</th>
              <th class="py-3 px-3.5 text-center">Follow-ups Due</th>
              <th class="py-3 px-3.5 text-center">Completed</th>
              <th class="py-3 px-3.5 text-center" title="Follow-ups completed on time / total due">Follow-up Done %</th>
              <th class="py-3 px-3.5 text-center font-bold text-emerald-600">Booked</th>
              <th class="py-3 px-3.5 text-center font-bold text-blue-600">Visited (Show)</th>
              <th class="py-3 px-3.5 text-center" title="Appointments booked / Unique leads contacted">Leads to Booking %</th>
              <th class="py-3 px-3.5 text-center font-bold text-indigo-600" title="Patients visited / Unique leads contacted">Leads to Visited %</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="11" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Auditing telecaller records...
              </td>
            </tr>
            <tr v-else-if="telecallers.length === 0">
              <td colspan="11" class="py-12 text-center text-slate-400">
                No telecaller records found.
              </td>
            </tr>
            <tr
              v-else
              v-for="tc in telecallers"
              :key="tc.user.id"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5 font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-600 dark:text-teal-300 flex items-center justify-center text-[10px] font-bold">
                  {{ tc.user.name.charAt(0) }}
                </span>
                <span>{{ tc.user.name }}</span>
              </td>
              <td class="py-3 px-3.5 text-slate-500 text-[11px]">{{ tc.user.role?.name || tc.user.role?.code }}</td>
              <td class="py-3 px-3.5 text-center font-bold text-slate-800 dark:text-slate-200">{{ tc.totalCalls }}</td>
              <td class="py-3 px-3.5 text-center font-medium">{{ tc.uniqueLeadsContacted }}</td>
              <td class="py-3 px-3.5 text-center font-medium text-slate-500">{{ tc.callbacksDue }}</td>
              <td class="py-3 px-3.5 text-center font-medium text-slate-700 dark:text-slate-300">{{ tc.callbacksDone }}</td>
              <td class="py-3 px-3.5 text-center font-bold">
                <span :class="tc.callbackCompliance >= 80 ? 'text-emerald-600' : tc.callbackCompliance >= 50 ? 'text-amber-600' : 'text-rose-500'">
                  {{ tc.callbackCompliance }}%
                </span>
              </td>
              <td class="py-3 px-3.5 text-center font-bold text-emerald-600">{{ tc.appointmentsBooked }}</td>
              <td class="py-3 px-3.5 text-center font-bold text-blue-600">{{ tc.patientsVisited }}</td>
              <td class="py-3 px-3.5 text-center font-bold text-slate-700 dark:text-slate-300">{{ tc.bookingRatio }}%</td>
              <td class="py-3 px-3.5 text-center font-bold text-indigo-600">{{ tc.leadsToVisitRatio }}%</td>
            </tr>
          </tbody>
          <tfoot v-if="telecallers.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-slate-100">
            <tr>
              <td colspan="2" class="py-3.5 px-3.5 uppercase tracking-wider">Hospital Calling Total</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.totalCalls }}</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.uniqueLeadsContacted }}</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.callbacksDue }}</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.callbacksDone }}</td>
              <td class="py-3.5 px-3.5 text-center text-blue-600">{{ totals.callbackCompliance }}%</td>
              <td class="py-3.5 px-3.5 text-center text-emerald-600">{{ totals.appointmentsBooked }}</td>
              <td class="py-3.5 px-3.5 text-center text-blue-600">{{ totals.patientsVisited }}</td>
              <td class="py-3.5 px-3.5 text-center text-slate-800 dark:text-slate-200">{{ totals.bookingRatio }}%</td>
              <td class="py-3.5 px-3.5 text-center text-indigo-600">{{ totals.leadsToVisitRatio }}%</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import { exportToCsv, printCurrentReport, getDateRangePresets } from '~/utils/export-helpers';

const api = useApi();

const loading = ref(false);
const activePreset = ref('this_month');
const customStart = ref('');
const customEnd = ref('');
const selectedBranchId = ref<number | null>(null);
const branches = ref<any[]>([]);

const presetButtons = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'custom', label: 'Custom' },
];

const telecallers = ref<any[]>([]);
const totals = ref({
  totalCalls: 0,
  uniqueLeadsContacted: 0,
  callbacksDue: 0,
  callbacksDone: 0,
  appointmentsBooked: 0,
  patientsVisited: 0,
  callbackCompliance: 0,
  bookingRatio: 0,
  visitRatio: 0,
  leadsToVisitRatio: 0,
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

    const res = await api.get('/reports/business/telecaller-audit', { params: query });
    telecallers.value = res.telecallers || [];
    totals.value = res.totals || totals.value;
  } catch (err) {
    console.error('Failed to load telecaller audit report:', err);
  } finally {
    loading.value = false;
  }
}

function downloadCsv() {
  const headers = [
    'Staff Name',
    'Role',
    'Total Calls Logged',
    'Unique Leads Contacted',
    'Follow-ups Due',
    'Follow-ups Completed',
    'Follow-up Done %',
    'Appointments Booked',
    'Patients Visited (Show)',
    'Leads to Booking %',
    'Leads to Visited %',
  ];

  const exportRows = telecallers.value.map((t) => [
    t.user.name,
    t.user.role?.name || t.user.role?.code,
    t.totalCalls,
    t.uniqueLeadsContacted,
    t.callbacksDue,
    t.callbacksDone,
    `${t.callbackCompliance}%`,
    t.appointmentsBooked,
    t.patientsVisited,
    `${t.bookingRatio}%`,
    `${t.leadsToVisitRatio || 0}%`,
  ]);

  exportRows.push([
    'HOSPITAL CALLING TOTAL',
    'All Roles',
    totals.value.totalCalls,
    totals.value.uniqueLeadsContacted,
    totals.value.callbacksDue,
    totals.value.callbacksDone,
    `${totals.value.callbackCompliance}%`,
    totals.value.appointmentsBooked,
    totals.value.patientsVisited,
    `${totals.value.bookingRatio}%`,
    `${totals.value.leadsToVisitRatio || 0}%`,
  ]);

  exportToCsv(`Samads_Elements_Telecaller_Audit_${activePreset.value}.csv`, headers, exportRows);
}

onMounted(() => {
  loadBranches();
  selectPreset('this_month');
});
</script>

