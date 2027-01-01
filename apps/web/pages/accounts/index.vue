<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Accounts</h1>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap">
        <button
          @click="exportCsv"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-teal-600" />
          Export Ledger CSV
        </button>

        <button
          v-if="authStore.hasPermission('accounts.manage')"
          @click="openExpenseModal"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm shadow-teal-600/20 transition"
        >
          <UIcon name="i-heroicons-plus" class="w-4 h-4" />
          Record Expense
        </button>
      </div>
    </div>

    <!-- Top KPI Strip -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Collections (Inflows)</p>
        <p class="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">₹{{ formatMoney(summary.totalInflows) }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Expenses & Refunds</p>
        <p class="mt-1.5 text-2xl font-bold text-rose-600 dark:text-rose-400">₹{{ formatMoney(summary.totalOutflows) }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Net Cashflow</p>
        <p class="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">₹{{ formatMoney(summary.netBalance) }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Pending Receivables</p>
        <p class="mt-1.5 text-2xl font-bold text-amber-600 dark:text-amber-400">₹{{ formatMoney(summary.totalReceivable) }}</p>
      </div>
    </div>

    <!-- Payment Method Breakdown & Receivable Aging -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-3">
        <h2 class="text-sm font-bold text-slate-900 dark:text-white">Collections by Payment Method</h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div
            v-for="m in paymentMethodCards"
            :key="m.key"
            class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/60"
          >
            <p class="text-[11px] font-semibold uppercase text-slate-400">{{ m.label }}</p>
            <p class="mt-1 text-base font-bold text-slate-900 dark:text-white">₹{{ formatMoney(summary.methodBreakdown?.[m.key] || 0) }}</p>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-3">
        <h2 class="text-sm font-bold text-slate-900 dark:text-white">Accounts Receivable Aging</h2>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/60">
            <p class="text-[11px] font-semibold uppercase text-slate-400">Current</p>
            <p class="mt-1 text-base font-bold text-slate-900 dark:text-white">₹{{ formatMoney(summary.aging?.current || 0) }}</p>
          </div>
          <div class="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/40">
            <p class="text-[11px] font-semibold uppercase text-amber-600">1–30 Days</p>
            <p class="mt-1 text-base font-bold text-amber-700 dark:text-amber-300">₹{{ formatMoney(summary.aging?.days1to30 || 0) }}</p>
          </div>
          <div class="p-3 rounded-xl bg-orange-50/60 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800/40">
            <p class="text-[11px] font-semibold uppercase text-orange-600">31–60 Days</p>
            <p class="mt-1 text-base font-bold text-orange-700 dark:text-orange-300">₹{{ formatMoney(summary.aging?.days31to60 || 0) }}</p>
          </div>
          <div class="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800/40">
            <p class="text-[11px] font-semibold uppercase text-rose-600">60+ Days</p>
            <p class="mt-1 text-base font-bold text-rose-700 dark:text-rose-300">₹{{ formatMoney(summary.aging?.days60Plus || 0) }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Ledger Filters -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm space-y-3">
      <!-- Row 1: Search & Category Filters -->
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="flex-1 min-w-[220px] relative">
          <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            v-model="filters.search"
            type="text"
            placeholder="Search receipt #, expense #, party, vendor, UTR..."
            class="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            @keyup.enter="fetchAll"
          />
        </div>

        <select v-if="branches.length > 1" v-model="filters.branchId" @change="fetchAll" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 max-w-[180px]">
          <option value="">All Branches</option>
          <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
        </select>

        <select v-model="filters.direction" @change="fetchAll" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
          <option value="all">All Transactions</option>
          <option value="inflow">Inflows Only</option>
          <option value="outflow">Outflows Only</option>
        </select>

        <select v-model="filters.paymentMethod" @change="fetchAll" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
          <option value="all">All Methods</option>
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
          <option value="card">Card</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="cheque">Cheque</option>
          <option value="cod">COD</option>
        </select>

        <button
          type="button"
          @click="resetFilters"
          title="Reset all filters"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition cursor-pointer"
        >
          <UIcon name="i-heroicons-arrow-path" class="w-4 h-4" />
        </button>
      </div>

      <!-- Row 2: Date Range & Quick Presets -->
      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex flex-wrap items-center gap-2">
          <select v-model="selectedFyStart" @change="onFyChange" class="px-3 py-1.5 text-sm rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-semibold">
            <option v-for="fy in fyOptions" :key="fy.startYear" :value="fy.startYear">{{ fy.label }}</option>
            <option value="all">All Time</option>
          </select>

          <input v-model="filters.fromDate" type="date" @change="datePreset = 'custom'; fetchAll()" class="px-3 py-1.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          <input v-model="filters.toDate" type="date" @change="datePreset = 'custom'; fetchAll()" class="px-3 py-1.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
        </div>

        <div class="flex items-center gap-1.5 flex-wrap">
          <button
            v-for="p in datePresets"
            :key="p.value"
            type="button"
            @click="applyDatePreset(p.value)"
            :class="[
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer',
              datePreset === p.value
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            ]"
          >
            {{ p.label }}
          </button>
        </div>
      </div>
    </div>

    <!-- Unified Ledger Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div v-if="isLoading" class="p-10 text-center text-sm text-slate-500">Loading ledger...</div>
      <div v-else-if="ledger.length === 0" class="p-12 text-center space-y-2">
        <UIcon name="i-heroicons-banknotes" class="w-10 h-10 text-slate-300 mx-auto" />
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">No ledger transactions found</p>
        <p class="text-xs text-slate-500">Invoice payments and recorded expenses will appear here automatically.</p>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Ref #</th>
              <th class="px-4 py-3">Date</th>
              <th class="px-4 py-3">Party / Vendor</th>
              <th class="px-4 py-3">Category</th>
              <th class="px-4 py-3">Method</th>
              <th class="px-4 py-3 text-right">Amount</th>
              <th class="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-for="row in ledger" :key="row.id" class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition">
              <td class="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                <div>{{ row.refNumber }}</div>
                <NuxtLink v-if="row.invoiceId" :to="`/invoices/${row.invoiceId}`" class="text-[11px] text-teal-600 hover:underline">
                  {{ row.invoiceNumber }}
                </NuxtLink>
              </td>
              <td class="px-4 py-3 text-xs text-slate-500">{{ formatDate(row.date) }}</td>
              <td class="px-4 py-3">
                <div class="font-medium text-slate-900 dark:text-white">{{ row.partyName }}</div>
                <div v-if="row.notes" class="text-xs text-slate-400 truncate max-w-xs">{{ row.notes }}</div>
              </td>
              <td class="px-4 py-3 text-xs capitalize text-slate-600 dark:text-slate-300">
                {{ row.category.replace('_', ' ') }}
              </td>
              <td class="px-4 py-3 text-xs uppercase font-medium text-slate-500">
                {{ row.paymentMethod.replace('_', ' ') }}
              </td>
              <td class="px-4 py-3 text-right font-bold" :class="row.direction === 'inflow' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'">
                {{ row.direction === 'inflow' ? '+' : '-' }}₹{{ formatMoney(row.amount) }}
              </td>
              <td class="px-4 py-3 text-right">
                <button
                  v-if="row.entryType === 'expense' && authStore.hasPermission('accounts.manage')"
                  @click="deleteExpense(row.rawId)"
                  class="text-xs font-semibold text-rose-500 hover:underline"
                >
                  Delete
                </button>
                <span v-else class="text-xs text-slate-400">{{ row.recordedByName }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Record Expense Modal -->
    <UModal v-model="showExpenseModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Record Expense / Payout</h2>
          <button @click="showExpenseModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Expense Header</label>
            <select v-model="expenseForm.expenseHeaderId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option v-for="h in expenseHeaders" :key="h.id" :value="h.id">{{ h.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Vendor / Payee Name *</label>
            <input v-model="expenseForm.vendorName" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount (₹) *</label>
              <input v-model.number="expenseForm.amount" type="number" step="0.01" min="0.01" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Method</label>
              <select v-model="expenseForm.paymentMethod" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Reference / UTR #</label>
            <input v-model="expenseForm.referenceNumber" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="expenseForm.notes" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="expenseError" class="text-xs font-semibold text-rose-600">{{ expenseError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button @click="showExpenseModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
          <button :disabled="isSubmitting" @click="submitExpense" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ isSubmitting ? 'Saving...' : 'Save Expense' }}
          </button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { useFinancialYear } from '~/composables/useFinancialYear';


const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const isLoading = ref(false);
const isSubmitting = ref(false);
const summary = ref<any>({
  totalInflows: 0,
  totalOutflows: 0,
  netBalance: 0,
  totalReceivable: 0,
  methodBreakdown: {},
  aging: {},
});
const ledger = ref<any[]>([]);

const { fyOptions, defaultFyStartYear, loadFyConfig } = useFinancialYear();
const selectedFyStart = ref<number | 'all'>(defaultFyStartYear.value);
const datePreset = ref<'today' | 'week' | 'month' | 'year' | 'fy' | 'all' | 'custom'>('fy');

const datePresets = [
  { label: 'Today', value: 'today' as const },
  { label: 'This Week', value: 'week' as const },
  { label: 'This Month', value: 'month' as const },
  { label: 'This Year', value: 'year' as const },
];

function formatYMD(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function applyDatePreset(preset: 'today' | 'week' | 'month' | 'year') {
  const now = new Date();
  datePreset.value = preset;
  if (preset === 'today') {
    const today = formatYMD(now);
    filters.fromDate = today;
    filters.toDate = today;
  } else if (preset === 'week') {
    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    filters.fromDate = formatYMD(start);
    filters.toDate = formatYMD(end);
  } else if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    filters.fromDate = formatYMD(start);
    filters.toDate = formatYMD(end);
  } else if (preset === 'year') {
    const start = new Date(now.getFullYear(), 0, 1);
    const end = new Date(now.getFullYear(), 11, 31);
    filters.fromDate = formatYMD(start);
    filters.toDate = formatYMD(end);
  }
  fetchAll();
}

function resetFilters() {
  filters.search = '';
  filters.branchId = '';
  filters.direction = 'all';
  filters.paymentMethod = 'all';
  selectedFyStart.value = defaultFyStartYear.value;
  const activeFy = fyOptions.value.find((f) => f.startYear === selectedFyStart.value) || fyOptions.value[0];
  filters.fromDate = activeFy?.start || '';
  filters.toDate = activeFy?.end || '';
  datePreset.value = 'fy';
  fetchAll();
}

const filters = reactive({
  search: '',
  branchId: '' as string | number,
  direction: 'all',
  paymentMethod: 'all',
  fromDate: fyOptions.value[0]?.start || '',
  toDate: fyOptions.value[0]?.end || '',
});
const branches = ref<any[]>([]);

const onFyChange = () => {
  if (selectedFyStart.value === 'all') {
    filters.fromDate = '';
    filters.toDate = '';
    datePreset.value = 'all';
  } else {
    const found = fyOptions.value.find((f) => f.startYear === selectedFyStart.value);
    if (found) {
      filters.fromDate = found.start;
      filters.toDate = found.end;
    }
    datePreset.value = 'fy';
  }
  fetchAll();
};

const paymentMethodCards = [
  { key: 'cash', label: 'Cash' },
  { key: 'upi', label: 'UPI' },
  { key: 'card', label: 'Card' },
  { key: 'bank_transfer', label: 'Bank Transfer' },
  { key: 'cheque', label: 'Cheque' },
  { key: 'cod', label: 'COD' },
];

const showExpenseModal = ref(false);
const expenseError = ref('');
const expenseHeaders = ref<any[]>([]);
const expenseForm = reactive({
  expenseHeaderId: null as number | null,
  vendorName: '',
  amount: 0,
  paymentMethod: 'bank_transfer',
  referenceNumber: '',
  notes: '',
});

const authHeaders = (): Record<string, string> => {
  const token = authStore.token || authStore.accessToken;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const formatMoney = (val: any) => Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDate = (d: string) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

const fetchBranches = async () => {
  try {
    const res = await fetch(`${apiBase}/branches`, { headers: authHeaders(), credentials: 'include' });
    if (res.ok) {
      const json = await res.json();
      branches.value = json?.branches || json?.data || (Array.isArray(json) ? json : []);
    }
  } catch {}
};

const fetchAll = async () => {
  isLoading.value = true;
  try {
    const sumParams = new URLSearchParams();
    if (filters.branchId) sumParams.set('branchId', String(filters.branchId));
    if (filters.direction !== 'all') sumParams.set('direction', filters.direction);
    if (filters.paymentMethod !== 'all') sumParams.set('paymentMethod', filters.paymentMethod);
    if (filters.search.trim()) sumParams.set('search', filters.search.trim());
    if (filters.fromDate) sumParams.set('fromDate', filters.fromDate);
    if (filters.toDate) sumParams.set('toDate', filters.toDate);

    const ledParams = new URLSearchParams();
    if (filters.branchId) ledParams.set('branchId', String(filters.branchId));
    if (filters.direction !== 'all') ledParams.set('direction', filters.direction);
    if (filters.paymentMethod !== 'all') ledParams.set('paymentMethod', filters.paymentMethod);
    if (filters.search.trim()) ledParams.set('search', filters.search.trim());
    if (filters.fromDate) ledParams.set('fromDate', filters.fromDate);
    if (filters.toDate) ledParams.set('toDate', filters.toDate);

    const [sumRes, ledRes, hdrRes] = await Promise.all([
      fetch(`${apiBase}/accounts/summary?${sumParams.toString()}`, { headers: authHeaders(), credentials: 'include' }),
      fetch(`${apiBase}/accounts/ledger?${ledParams.toString()}`, { headers: authHeaders(), credentials: 'include' }),
      fetch(`${apiBase}/expense-headers`, { headers: authHeaders(), credentials: 'include' }),
    ]);

    if (sumRes.ok) summary.value = await sumRes.json();
    if (ledRes.ok) {
      const json = await ledRes.json();
      ledger.value = json.data || [];
    }
    if (hdrRes.ok) {
      const json = await hdrRes.json();
      expenseHeaders.value = json.data || [];
    }
  } finally {
    isLoading.value = false;
  }
};

const openExpenseModal = () => {
  expenseError.value = '';
  expenseForm.expenseHeaderId = expenseHeaders.value[0]?.id || null;
  expenseForm.vendorName = '';
  expenseForm.amount = 0;
  expenseForm.paymentMethod = 'bank_transfer';
  expenseForm.referenceNumber = '';
  expenseForm.notes = '';
  showExpenseModal.value = true;
};

const submitExpense = async () => {
  expenseError.value = '';
  isSubmitting.value = true;
  try {
    const res = await fetch(`${apiBase}/accounts/expenses`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(expenseForm),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      expenseError.value = err?.error?.message || 'Failed to record expense';
      return;
    }
    showExpenseModal.value = false;
    await fetchAll();
  } finally {
    isSubmitting.value = false;
  }
};

const deleteExpense = async (id: number) => {
  const res = await fetch(`${apiBase}/accounts/expenses/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
    credentials: 'include',
  });
  if (res.ok) {
    await fetchAll();
  }
};

const exportCsv = () => {
  const rows = [
    ['Ref #', 'Date', 'Direction', 'Party/Vendor', 'Category', 'Method', 'Amount', 'Invoice #', 'Notes'],
    ...ledger.value.map((r) => [
      r.refNumber,
      formatDate(r.date),
      r.direction,
      r.partyName,
      r.category,
      r.paymentMethod,
      String(r.amount),
      r.invoiceNumber || '',
      (r.notes || '').replace(/"/g, '""'),
    ]),
  ];
  const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `accounts-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

onMounted(async () => {
  await loadFyConfig();
  selectedFyStart.value = defaultFyStartYear.value;
  const activeFy = fyOptions.value.find((f) => f.startYear === selectedFyStart.value) || fyOptions.value[0];
  if (activeFy) {
    filters.fromDate = activeFy.start;
    filters.toDate = activeFy.end;
  }
  await fetchBranches();
  await fetchAll();
});
</script>
