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
          <span class="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-sm font-semibold shadow-md shadow-emerald-500/20">
            <UIcon name="i-heroicons-chart-bar" class="w-4 h-4" />
          </span>
          <span>Executive Day-Book &amp; Monthly MIS</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Daily operational register recording patient intake, consultations, admissions, and financial collections.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || rows.length === 0"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[40px] cursor-pointer disabled:opacity-50"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-emerald-600" />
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
      <!-- Date Presets -->
      <div class="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
        <button
          v-for="p in presetButtons"
          :key="p.key"
          type="button"
          @click="selectPreset(p.key)"
          :class="[
            'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all min-h-[36px] cursor-pointer whitespace-nowrap',
            activePreset === p.key
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          ]"
        >
          {{ p.label }}
        </button>
      </div>

      <!-- Custom Date & Branch Filter -->
      <div class="flex items-center gap-3 flex-wrap">
        <div v-if="activePreset === 'custom'" class="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
          <span class="text-slate-400 font-medium">From:</span>
          <input type="date" v-model="customStart" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <span class="text-slate-400 font-medium ml-1">To:</span>
          <input type="date" v-model="customEnd" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <button @click="loadData" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 ml-1">Apply</button>
        </div>

        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branch:</label>
          <select
            v-model="selectedBranchId"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500 min-h-[36px] cursor-pointer"
          >
            <option :value="null">All Branches (Hospital Wide)</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Summary KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Inquiries Inflow</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">
          {{ totals.newLeads }}
        </div>
        <div class="text-[11px] text-slate-500">
          {{ totals.clinicalLeads }} Clinical • {{ totals.productLeads }} Product
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">OP Consultations Attended</div>
        <div class="text-3xl font-bold text-blue-600 dark:text-blue-400">
          {{ totals.consultationsAttended }}
        </div>
        <div class="text-[11px] text-slate-500">
          From {{ totals.consultationsBooked }} scheduled bookings
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Treatments &amp; Admissions</div>
        <div class="text-3xl font-bold text-amber-600 dark:text-amber-400">
          {{ totals.treatmentsStarted }}
        </div>
        <div class="text-[11px] text-slate-500">
          {{ totals.admissions }} IPD Admissions recorded
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Grand Total Collections</div>
        <div class="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
          ₹{{ totals.totalCollections.toLocaleString('en-IN') }}
        </div>
        <div class="text-[11px] text-slate-500">
          ₹{{ totals.depositsCollected.toLocaleString('en-IN') }} Clinical + ₹{{ totals.productRevenue.toLocaleString('en-IN') }} Pharmacy + ₹{{ (totals.labRevenue || 0).toLocaleString('en-IN') }} Labs
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          Day-by-Day Statement Ledger
        </h3>
        <span class="text-xs text-slate-400">
          {{ rows.length }} days recorded
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Date</th>
              <th class="py-3 px-3.5 text-center">New Leads</th>
              <th class="py-3 px-3.5 text-center">Calls Made</th>
              <th class="py-3 px-3.5 text-center">Booked</th>
              <th class="py-3 px-3.5 text-center">Attended (OP)</th>
              <th class="py-3 px-3.5 text-center">Admissions</th>
              <th class="py-3 px-3.5 text-center">Treatments</th>
              <th class="py-3 px-3.5 text-center">Orders</th>
              <th class="py-3 px-3.5 text-right">Clinical Deposits</th>
              <th class="py-3 px-3.5 text-right">Pharmacy Sales</th>
              <th class="py-3 px-3.5 text-right text-indigo-600 dark:text-indigo-400">Lab Collections</th>
              <th class="py-3 px-3.5 text-right font-bold text-emerald-600">Total Collections</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="12" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Compiling day-book records...
              </td>
            </tr>
            <tr v-else-if="rows.length === 0">
              <td colspan="12" class="py-12 text-center text-slate-400">
                No activity recorded in this date range.
              </td>
            </tr>
            <tr
              v-else
              v-for="r in rows"
              :key="r.date"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                {{ r.formattedDate }}
              </td>
              <td class="py-3 px-3.5 text-center font-medium">{{ r.newLeads }}</td>
              <td class="py-3 px-3.5 text-center font-medium">{{ r.callsMade }}</td>
              <td class="py-3 px-3.5 text-center font-medium text-amber-600">{{ r.consultationsBooked }}</td>
              <td class="py-3 px-3.5 text-center font-semibold text-blue-600">{{ r.consultationsAttended }}</td>
              <td class="py-3 px-3.5 text-center font-medium">{{ r.admissions }}</td>
              <td class="py-3 px-3.5 text-center font-medium">{{ r.treatmentsStarted }}</td>
              <td class="py-3 px-3.5 text-center font-medium">{{ r.productOrders }}</td>
              <td class="py-3 px-3.5 text-right font-mono">₹{{ r.depositsCollected.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-3.5 text-right font-mono">₹{{ r.productRevenue.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-3.5 text-right font-mono text-indigo-600 dark:text-indigo-400">₹{{ (r.labRevenue || 0).toLocaleString('en-IN') }}</td>
              <td class="py-3 px-3.5 text-right font-mono font-bold text-emerald-600">
                ₹{{ r.totalCollections.toLocaleString('en-IN') }}
              </td>
            </tr>
          </tbody>
          <!-- Reconciled Totals Footer Row -->
          <tfoot v-if="rows.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-slate-100">
            <tr>
              <td class="py-3.5 px-3.5 uppercase tracking-wider">Total Reconciled</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.newLeads }}</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.callsMade }}</td>
              <td class="py-3.5 px-3.5 text-center text-amber-600">{{ totals.consultationsBooked }}</td>
              <td class="py-3.5 px-3.5 text-center text-blue-600">{{ totals.consultationsAttended }}</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.admissions }}</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.treatmentsStarted }}</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.productOrders }}</td>
              <td class="py-3.5 px-3.5 text-right font-mono">₹{{ totals.depositsCollected.toLocaleString('en-IN') }}</td>
              <td class="py-3.5 px-3.5 text-right font-mono">₹{{ totals.productRevenue.toLocaleString('en-IN') }}</td>
              <td class="py-3.5 px-3.5 text-right font-mono text-indigo-600 dark:text-indigo-400">₹{{ (totals.labRevenue || 0).toLocaleString('en-IN') }}</td>
              <td class="py-3.5 px-3.5 text-right font-mono font-extrabold text-emerald-600">
                ₹{{ totals.totalCollections.toLocaleString('en-IN') }}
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
const activePreset = ref('today');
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
  { key: 'this_fy', label: 'This FY' },
  { key: 'last_fy', label: 'Last FY' },
  { key: 'custom', label: 'Custom' },
];

const rows = ref<any[]>([]);
const totals = ref({
  newLeads: 0,
  clinicalLeads: 0,
  productLeads: 0,
  callsMade: 0,
  consultationsBooked: 0,
  consultationsAttended: 0,
  admissions: 0,
  treatmentsStarted: 0,
  productOrders: 0,
  productRevenue: 0,
  labOrders: 0,
  labRevenue: 0,
  depositsCollected: 0,
  totalCollections: 0,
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

    const res = await api.get('/reports/business/executive-mis', { params: query });
    rows.value = res.rows || [];
    totals.value = res.totals || totals.value;
  } catch (err) {
    console.error('Failed to load executive mis report:', err);
  } finally {
    loading.value = false;
  }
}

function downloadCsv() {
  const headers = [
    'Date',
    'New Leads Inflow',
    'Calls Made',
    'Consultations Booked',
    'Attended (OP)',
    'Admissions',
    'Treatments Started',
    'Product Orders',
    'Clinical Deposits (INR)',
    'Pharmacy Sales (INR)',
    'Lab Collections (INR)',
    'Total Collections (INR)',
  ];

  const exportRows = rows.value.map((r: any) => [
    r.formattedDate,
    r.newLeads,
    r.callsMade,
    r.consultationsBooked,
    r.consultationsAttended,
    r.admissions,
    r.treatmentsStarted,
    r.productOrders,
    r.depositsCollected,
    r.productRevenue,
    r.labRevenue || 0,
    r.totalCollections,
  ]);

  // Append Totals row
  exportRows.push([
    'TOTAL RECONCILED',
    totals.value.newLeads,
    totals.value.callsMade,
    totals.value.consultationsBooked,
    totals.value.consultationsAttended,
    totals.value.admissions,
    totals.value.treatmentsStarted,
    totals.value.productOrders,
    totals.value.depositsCollected,
    totals.value.productRevenue,
    totals.value.labRevenue || 0,
    totals.value.totalCollections,
  ]);

  exportToCsv(`Samads_Elements_Executive_MIS_${activePreset.value}.csv`, headers, exportRows);
}

onMounted(() => {
  loadBranches();
  selectPreset('this_month');
});
</script>

