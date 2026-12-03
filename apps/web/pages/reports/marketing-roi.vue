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
          <span class="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center text-sm font-semibold shadow-md shadow-rose-500/20">
            <UIcon name="i-heroicons-megaphone" class="w-4 h-4" />
          </span>
          <span>Marketing Channels &amp; Source ROI Report</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Lead acquisition quality and conversion performance across advertising channels and direct referrals.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || sources.length === 0"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[40px] cursor-pointer disabled:opacity-50"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-rose-600" />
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
              ? 'bg-rose-600 text-white shadow-sm'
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
          <button @click="loadData" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700 ml-1">Apply</button>
        </div>

        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branch:</label>
          <select
            v-model="selectedBranchId"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-rose-500 min-h-[36px] cursor-pointer"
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
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Marketing Inquiries</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">{{ totals.totalLeads }}</div>
        <div class="text-[11px] text-slate-500">{{ totals.contactRate }}% contacted by team</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Overall Booking Rate</div>
        <div class="text-3xl font-bold text-blue-600 dark:text-blue-400">{{ totals.bookingRate }}%</div>
        <div class="text-[11px] text-slate-500">{{ totals.booked }} consultations scheduled</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Patient Visit / Footfall Rate</div>
        <div class="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{{ totals.visitRate }}%</div>
        <div class="text-[11px] text-slate-500">{{ totals.visited }} physical OP visits</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Estimated Generated Revenue</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">₹{{ totals.estimatedRevenue.toLocaleString('en-IN') }}</div>
        <div class="text-[11px] text-slate-500">₹{{ totals.depositsCollected.toLocaleString('en-IN') }} cash deposits</div>
      </div>
    </div>

    <!-- Marketing Sources Statement Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          Acquisition Channel Quality &amp; Conversion Comparison
        </h3>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Marketing Channel / Source</th>
              <th class="py-3 px-3.5 text-center">Inquiries</th>
              <th class="py-3 px-3.5 text-center">Contacted %</th>
              <th class="py-3 px-3.5 text-center">Booked</th>
              <th class="py-3 px-3.5 text-center">Booking Rate %</th>
              <th class="py-3 px-3.5 text-center font-bold text-blue-600">Visited (Show)</th>
              <th class="py-3 px-3.5 text-center">Show Rate %</th>
              <th class="py-3 px-3.5 text-center font-bold text-emerald-600">Converted</th>
              <th class="py-3 px-3.5 text-right font-mono">Deposits (INR)</th>
              <th class="py-3 px-3.5 text-right font-mono">Est. Revenue</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="10" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Compiling channel ROI analytics...
              </td>
            </tr>
            <tr v-else-if="sources.length === 0">
              <td colspan="10" class="py-12 text-center text-slate-400">
                No inquiries recorded for this period.
              </td>
            </tr>
            <tr
              v-else
              v-for="s in sources"
              :key="s.sourceName"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5 font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300 flex items-center justify-center text-[10px] font-bold">
                  {{ s.sourceName.charAt(0) }}
                </span>
                <span>{{ s.sourceName }}</span>
              </td>
              <td class="py-3 px-3.5 text-center font-bold text-slate-800 dark:text-slate-200">{{ s.totalLeads }}</td>
              <td class="py-3 px-3.5 text-center font-medium">{{ s.contactRate }}%</td>
              <td class="py-3 px-3.5 text-center font-semibold text-amber-600">{{ s.booked }}</td>
              <td class="py-3 px-3.5 text-center font-bold text-amber-600">{{ s.bookingRate }}%</td>
              <td class="py-3 px-3.5 text-center font-bold text-blue-600">{{ s.visited }}</td>
              <td class="py-3 px-3.5 text-center font-bold text-blue-600">{{ s.visitRate }}%</td>
              <td class="py-3 px-3.5 text-center font-bold text-emerald-600">{{ s.converted }}</td>
              <td class="py-3 px-3.5 text-right font-mono font-semibold">₹{{ s.depositsCollected.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-3.5 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                ₹{{ s.estimatedRevenue.toLocaleString('en-IN') }}
              </td>
            </tr>
          </tbody>
          <tfoot v-if="sources.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-slate-100">
            <tr>
              <td class="py-3.5 px-3.5 uppercase tracking-wider">All Marketing Sources Reconciled</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.totalLeads }}</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.contactRate }}%</td>
              <td class="py-3.5 px-3.5 text-center text-amber-600">{{ totals.booked }}</td>
              <td class="py-3.5 px-3.5 text-center text-amber-600">{{ totals.bookingRate }}%</td>
              <td class="py-3.5 px-3.5 text-center text-blue-600">{{ totals.visited }}</td>
              <td class="py-3.5 px-3.5 text-center text-blue-600">{{ totals.visitRate }}%</td>
              <td class="py-3.5 px-3.5 text-center text-emerald-600">{{ totals.converted }}</td>
              <td class="py-3.5 px-3.5 text-right font-mono">₹{{ totals.depositsCollected.toLocaleString('en-IN') }}</td>
              <td class="py-3.5 px-3.5 text-right font-mono font-extrabold text-slate-900 dark:text-slate-100">
                ₹{{ totals.estimatedRevenue.toLocaleString('en-IN') }}
              </td>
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

const sources = ref<any[]>([]);
const totals = ref({
  totalLeads: 0,
  contacted: 0,
  booked: 0,
  visited: 0,
  converted: 0,
  estimatedRevenue: 0,
  depositsCollected: 0,
  contactRate: 0,
  bookingRate: 0,
  visitRate: 0,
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

    const res = await api.get('/reports/business/marketing-roi', { params: query });
    sources.value = res.sources || [];
    totals.value = res.totals || totals.value;
  } catch (err) {
    console.error('Failed to load marketing roi report:', err);
  } finally {
    loading.value = false;
  }
}

function downloadCsv() {
  const headers = [
    'Marketing Source',
    'Total Inquiries',
    'Contact Rate %',
    'Booked Consultations',
    'Booking Rate %',
    'Attended (OP Visits)',
    'Show Rate %',
    'Converted Treatments',
    'Deposits Collected (INR)',
    'Estimated Revenue (INR)',
  ];

  const exportRows = sources.value.map((s) => [
    s.sourceName,
    s.totalLeads,
    `${s.contactRate}%`,
    s.booked,
    `${s.bookingRate}%`,
    s.visited,
    `${s.visitRate}%`,
    s.converted,
    s.depositsCollected,
    s.estimatedRevenue,
  ]);

  exportRows.push([
    'ALL MARKETING SOURCES RECONCILED',
    totals.value.totalLeads,
    `${totals.value.contactRate}%`,
    totals.value.booked,
    `${totals.value.bookingRate}%`,
    totals.value.visited,
    `${totals.value.visitRate}%`,
    totals.value.converted,
    totals.value.depositsCollected,
    totals.value.estimatedRevenue,
  ]);

  exportToCsv(`Samads_Elements_Marketing_ROI_${activePreset.value}.csv`, headers, exportRows);
}

onMounted(() => {
  loadBranches();
  selectPreset('this_month');
});
</script>

