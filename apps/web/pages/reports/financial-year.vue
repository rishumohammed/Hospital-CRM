<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-16">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
      <div>
        <NuxtLink to="/reports" class="text-xs font-semibold text-teal-600 hover:underline inline-flex items-center gap-1 mb-1">
          <span>←</span><span>Back to Reports</span>
        </NuxtLink>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Financial Year Report — {{ report.fyLabel }}
        </h1>
        <p class="text-xs text-slate-500">April {{ report.fyStartYear }} to March {{ report.fyStartYear + 1 }} (12-Month &amp; Q1–Q4 Accounts)</p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <select
          v-model="selectedFyStart"
          @change="loadReport"
          class="px-3 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 text-xs font-semibold"
        >
          <option v-for="fy in fyOptions" :key="fy.startYear" :value="fy.startYear">{{ fy.label }} (Apr–Mar)</option>
        </select>

        <select
          v-if="branches.length > 1"
          v-model="selectedBranchId"
          @change="loadReport"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
        >
          <option :value="null">All Branches</option>
          <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
        </select>

        <button
          type="button"
          @click="exportCsv"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
        >
          Export FY CSV
        </button>

        <button
          type="button"
          @click="printCurrentReport"
          class="px-3.5 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold cursor-pointer"
        >
          Print / PDF
        </button>
      </div>
    </div>

    <!-- FY KPI Cards -->
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">Collections (Inflows)</div>
        <div class="text-xl font-bold font-mono text-emerald-600 mt-1">₹{{ fmt(report.summary.totalInflows) }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">Expenses</div>
        <div class="text-xl font-bold font-mono text-rose-600 mt-1">₹{{ fmt(report.summary.totalExpenses) }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">Refunds</div>
        <div class="text-xl font-bold font-mono text-amber-600 mt-1">₹{{ fmt(report.summary.totalRefunds) }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">Net Cashflow</div>
        <div class="text-xl font-bold font-mono mt-1" :class="report.summary.netCashflow >= 0 ? 'text-teal-600' : 'text-rose-600'">
          ₹{{ fmt(report.summary.netCashflow) }}
        </div>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">GST Collected</div>
        <div class="text-xl font-bold font-mono text-indigo-600 mt-1">₹{{ fmt(report.summary.totalTax) }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">Pending Receivables</div>
        <div class="text-xl font-bold font-mono text-amber-600 mt-1">₹{{ fmt(report.summary.pendingReceivables) }}</div>
      </div>
    </div>

    <!-- Quarterly Breakdown (Q1 - Q4) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div
        v-for="q in report.quarters"
        :key="q.quarter"
        class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-slate-900 dark:text-white">{{ q.quarter }} ({{ q.rangeLabel }})</span>
          <span class="text-xs font-mono font-bold" :class="q.netCashflow >= 0 ? 'text-emerald-600' : 'text-rose-600'">
            ₹{{ fmt(q.netCashflow) }}
          </span>
        </div>
        <div class="grid grid-cols-2 gap-1 text-[11px] text-slate-500">
          <div>Inflows: <strong class="text-emerald-600 font-mono">₹{{ fmt(q.inflows) }}</strong></div>
          <div>Expenses: <strong class="text-rose-600 font-mono">₹{{ fmt(q.expenses) }}</strong></div>
        </div>
      </div>
    </div>

    <!-- 12-Month April -> March Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-x-auto">
      <div class="px-5 py-3.5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
        <h2 class="text-sm font-bold text-slate-900 dark:text-white">Monthly Breakdown (April → March)</h2>
        <span class="text-xs text-slate-400">{{ report.startDate }} to {{ report.endDate }}</span>
      </div>
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] uppercase tracking-wider text-slate-500">
            <th class="px-4 py-3">Month</th>
            <th class="px-4 py-3">Quarter</th>
            <th class="px-4 py-3 text-right">Invoices</th>
            <th class="px-4 py-3 text-right">Inflows (₹)</th>
            <th class="px-4 py-3 text-right">Expenses (₹)</th>
            <th class="px-4 py-3 text-right">Refunds (₹)</th>
            <th class="px-4 py-3 text-right">GST (₹)</th>
            <th class="px-4 py-3 text-right">Net Cashflow (₹)</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
          <tr v-for="m in report.months" :key="m.index" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/30">
            <td class="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">{{ m.monthName }}</td>
            <td class="px-4 py-2.5 text-slate-500">{{ m.quarter }}</td>
            <td class="px-4 py-2.5 text-right font-mono">{{ m.invoiceCount }}</td>
            <td class="px-4 py-2.5 text-right font-mono text-emerald-600 font-semibold">₹{{ fmt(m.inflows) }}</td>
            <td class="px-4 py-2.5 text-right font-mono text-rose-600">₹{{ fmt(m.expenses) }}</td>
            <td class="px-4 py-2.5 text-right font-mono text-amber-600">₹{{ fmt(m.refunds) }}</td>
            <td class="px-4 py-2.5 text-right font-mono text-indigo-600">₹{{ fmt(m.taxCollected) }}</td>
            <td class="px-4 py-2.5 text-right font-mono font-bold" :class="m.netCashflow >= 0 ? 'text-teal-700 dark:text-teal-300' : 'text-rose-600'">
              ₹{{ fmt(m.netCashflow) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import { useFinancialYear } from '~/composables/useFinancialYear';
import { printCurrentReport } from '~/utils/export-helpers';

const api = useApi();
const { fyOptions, defaultFyStartYear, loadFyConfig } = useFinancialYear();
const selectedFyStart = ref<number>(defaultFyStartYear.value);
const branches = ref<any[]>([]);
const selectedBranchId = ref<number | null>(null);

const report = ref<any>({
  fyStartYear: selectedFyStart.value,
  fyLabel: fyOptions.value[0]?.label || '',
  startDate: fyOptions.value[0]?.start || '',
  endDate: fyOptions.value[0]?.end || '',
  summary: {
    totalInflows: 0,
    totalExpenses: 0,
    totalRefunds: 0,
    netCashflow: 0,
    totalInvoiced: 0,
    totalTax: 0,
    pendingReceivables: 0,
  },
  quarters: [],
  months: [],
});

const fmt = (v: any) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function fetchBranches() {
  try {
    const res: any = await api.get('/branches');
    branches.value = res?.branches || res?.data || (Array.isArray(res) ? res : []);
  } catch {}
}

async function loadReport() {
  try {
    const res: any = await api.get('/reports/business/financial-year', {
      params: {
        fyStartYear: selectedFyStart.value,
        ...(selectedBranchId.value ? { branchId: selectedBranchId.value } : {}),
      },
    });
    if (res) report.value = res;
  } catch (err) {
    console.error('Failed to load FY report:', err);
  }
}

function exportCsv() {
  const headers = ['Month', 'Quarter', 'Invoices', 'Inflows', 'Expenses', 'Refunds', 'GST', 'Net Cashflow'];
  const rows = (report.value.months || []).map((m: any) => [
    `"${m.monthName}"`,
    m.quarter,
    m.invoiceCount,
    m.inflows,
    m.expenses,
    m.refunds,
    m.taxCollected,
    m.netCashflow,
  ]);
  const csv = [headers.join(','), ...rows.map((r: any[]) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `financial-year-${report.value.fyLabel || selectedFyStart.value}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

onMounted(async () => {
  await loadFyConfig();
  selectedFyStart.value = defaultFyStartYear.value;
  await fetchBranches();
  await loadReport();
});
</script>

