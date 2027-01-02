<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Invoices</h1>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap">
        <NuxtLink
          v-if="authStore.hasPermission('invoice.create')"
          to="/invoices/new"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm shadow-teal-600/20 transition"
        >
          <UIcon name="i-heroicons-plus" class="w-4 h-4" />
          New Invoice
        </NuxtLink>
      </div>
    </div>

    <!-- KPI Strip -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Billed</p>
        <p class="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">₹{{ formatMoney(summary.totalBilled) }}</p>
        <p class="mt-0.5 text-xs text-slate-500">{{ summary.invoiceCount }} active invoices</p>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Collected</p>
        <p class="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">₹{{ formatMoney(summary.totalCollected) }}</p>
        <p class="mt-0.5 text-xs text-slate-500">Payments received</p>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Outstanding</p>
        <p class="mt-1.5 text-2xl font-bold text-amber-600 dark:text-amber-400">₹{{ formatMoney(summary.totalOutstanding) }}</p>
        <p class="mt-0.5 text-xs text-slate-500">Balance receivable</p>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Overdue</p>
        <p class="mt-1.5 text-2xl font-bold text-rose-600 dark:text-rose-400">₹{{ formatMoney(summary.overdueAmount) }}</p>
        <p class="mt-0.5 text-xs text-slate-500">{{ summary.overdueCount }} overdue invoices</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm space-y-3">
      <div class="flex flex-col md:flex-row gap-3">
        <div class="flex-1 relative">
          <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            v-model="filters.search"
            type="text"
            placeholder="Search invoice #, patient/customer name, phone, GSTIN..."
            class="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            @keyup.enter="applyFilters"
          />
        </div>

        <select
          v-model="filters.invoiceType"
          @change="applyFilters"
          class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200"
        >
          <option value="all">All Sources</option>
          <option value="case_billing">Clinical / Case</option>
          <option value="order">Order / Pharmacy</option>
          <option value="lab">Lab Investigation</option>
          <option value="manual">Manual Invoice</option>
        </select>

        <select
          v-model="selectedFyStart"
          @change="onFyChange"
          class="px-3 py-2 text-sm rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-semibold"
        >
          <option v-for="fy in fyOptions" :key="fy.startYear" :value="fy.startYear">{{ fy.label }}</option>
          <option value="all">All Time</option>
        </select>

        <input
          v-model="filters.fromDate"
          type="date"
          @change="datePreset = 'custom'; applyFilters()"
          class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200"
        />

        <input
          v-model="filters.toDate"
          type="date"
          @change="datePreset = 'custom'; applyFilters()"
          class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200"
        />

        <button
          @click="applyFilters"
          class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition"
        >
          Filter
        </button>

        <button
          type="button"
          @click="resetFilters"
          title="Reset all filters"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition cursor-pointer"
        >
          <UIcon name="i-heroicons-arrow-path" class="w-4 h-4" />
        </button>
      </div>

      <div class="flex items-center justify-between gap-3 flex-wrap">
        <div class="flex items-center gap-2 flex-wrap">
          <button
            v-for="st in statusTabs"
            :key="st.value"
            @click="filters.status = st.value; applyFilters()"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-semibold transition',
              filters.status === st.value
                ? 'bg-teal-600 text-white'
                : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            ]"
          >
            {{ st.label }}
          </button>
        </div>

        <div class="flex items-center gap-1.5 flex-wrap">
          <button
            v-for="p in datePresets"
            :key="p.value"
            type="button"
            @click="applyDatePreset(p.value)"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer',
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

    <!-- Invoices Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div v-if="isLoading" class="p-10 text-center text-sm text-slate-500">Loading invoices...</div>
      <div v-else-if="invoices.length === 0" class="p-12 text-center space-y-2">
        <UIcon name="i-heroicons-document-text" class="w-10 h-10 text-slate-300 mx-auto" />
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">No invoices found</p>
        <p class="text-xs text-slate-500">Create a manual invoice or generate one from an Order, Case, or Lab Investigation.</p>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Invoice #</th>
              <th class="px-4 py-3">Date</th>
              <th class="px-4 py-3">Party</th>
              <th class="px-4 py-3">Source</th>
              <th class="px-4 py-3 text-right">Total</th>
              <th class="px-4 py-3 text-right">Paid</th>
              <th class="px-4 py-3 text-right">Balance</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr
              v-for="inv in invoices"
              :key="inv.id"
              class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition"
            >
              <td class="px-4 py-3 font-semibold">
                <NuxtLink :to="`/invoices/${inv.id}`" class="text-teal-600 dark:text-teal-400 hover:underline">
                  {{ inv.invoiceNumber }}
                </NuxtLink>
              </td>
              <td class="px-4 py-3 text-xs text-slate-500">
                <div>{{ formatDate(inv.issueDate) }}</div>
                <div v-if="inv.dueDate" class="text-[11px] text-slate-400">Due {{ formatDate(inv.dueDate) }}</div>
              </td>
              <td class="px-4 py-3">
                <div class="font-medium text-slate-900 dark:text-white">{{ inv.partyName }}</div>
                <div class="text-xs text-slate-500">{{ inv.partyPhone || inv.partyGstin || '—' }}</div>
              </td>
              <td class="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                <span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 font-medium">
                  {{ formatType(inv.invoiceType) }}
                </span>
              </td>
              <td class="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">
                ₹{{ formatMoney(inv.totalAmount) }}
              </td>
              <td class="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                ₹{{ formatMoney(inv.paidAmount) }}
              </td>
              <td class="px-4 py-3 text-right font-semibold" :class="Number(inv.balanceDue) > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'">
                ₹{{ formatMoney(inv.balanceDue) }}
              </td>
              <td class="px-4 py-3">
                <span :class="statusBadgeClass(inv.displayStatus || inv.status)" class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize">
                  {{ (inv.displayStatus || inv.status).replace('_', ' ') }}
                </span>
                <div v-if="inv.coveredByPackage" class="mt-1">
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800">
                    📦 Package Covered
                  </span>
                </div>
              </td>
              <td class="px-4 py-3 text-right">
                <div class="inline-flex items-center gap-1.5">
                  <NuxtLink
                    :to="`/invoices/${inv.id}`"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition"
                  >
                    View
                  </NuxtLink>
                  <button
                    v-if="authStore.hasPermission('payment.record') && inv.status !== 'void' && Number(inv.balanceDue) > 0"
                    @click="openPaymentModal(inv)"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 hover:bg-teal-100 transition"
                  >
                    Pay
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="pagination.totalPages > 1" class="px-4 py-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
        <span>Page {{ pagination.page }} of {{ pagination.totalPages }} ({{ pagination.total }} invoices)</span>
        <div class="flex items-center gap-2">
          <button
            :disabled="pagination.page <= 1"
            @click="changePage(pagination.page - 1)"
            class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            :disabled="pagination.page >= pagination.totalPages"
            @click="changePage(pagination.page + 1)"
            class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Record Payment Modal -->
    <UModal v-model="showPaymentModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Record Payment — {{ activeInvoice?.invoiceNumber }}</h2>
          <button @click="showPaymentModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs flex justify-between">
          <span class="text-slate-500">Balance Due:</span>
          <span class="font-bold text-amber-600">₹{{ formatMoney(activeInvoice?.balanceDue) }}</span>
        </div>
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount (₹)</label>
            <input v-model.number="paymentForm.amount" type="number" step="0.01" min="0.01" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Method</label>
            <select v-model="paymentForm.paymentMethod" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cheque">Cheque</option>
              <option value="cod">COD (Cash on Delivery)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Reference / UTR #</label>
            <input v-model="paymentForm.referenceNumber" type="text" placeholder="Optional transaction reference" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="paymentForm.notes" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>
        <p v-if="paymentError" class="text-xs font-semibold text-rose-600">{{ paymentError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button @click="showPaymentModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
          <button :disabled="isSubmitting" @click="submitPayment" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ isSubmitting ? 'Saving...' : 'Save Payment' }}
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
const invoices = ref<any[]>([]);
const pagination = ref({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
const summary = ref({
  invoiceCount: 0,
  totalBilled: 0,
  totalCollected: 0,
  totalOutstanding: 0,
  overdueCount: 0,
  overdueAmount: 0,
});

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
  filters.page = 1;
  fetchInvoices();
}

function resetFilters() {
  filters.search = '';
  filters.status = 'all';
  filters.invoiceType = 'all';
  selectedFyStart.value = defaultFyStartYear.value;
  const activeFy = fyOptions.value.find((f) => f.startYear === selectedFyStart.value) || fyOptions.value[0];
  filters.fromDate = activeFy?.start || '';
  filters.toDate = activeFy?.end || '';
  datePreset.value = 'fy';
  filters.page = 1;
  fetchInvoices();
}

const filters = reactive({
  search: '',
  status: 'all',
  invoiceType: 'all',
  fromDate: fyOptions.value[0]?.start || '',
  toDate: fyOptions.value[0]?.end || '',
  page: 1,
});

function onFyChange() {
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
  filters.page = 1;
  fetchInvoices();
}

const statusTabs = [
  { label: 'All', value: 'all' },
  { label: 'Issued', value: 'issued' },
  { label: 'Partially Paid', value: 'partially_paid' },
  { label: 'Paid', value: 'paid' },
  { label: 'Overdue', value: 'overdue' },
  { label: 'Void', value: 'void' },
];

const showPaymentModal = ref(false);
const activeInvoice = ref<any>(null);
const paymentError = ref('');
const paymentForm = reactive({
  amount: 0,
  paymentMethod: 'upi',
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
const formatType = (t: string) => {
  const map: Record<string, string> = {
    case_billing: 'Clinical Case',
    order: 'Order / Pharmacy',
    lab: 'Lab Test',
    pharmacy: 'Pharmacy',
    manual: 'Manual',
  };
  return map[t] || t;
};

const statusBadgeClass = (st: string) => {
  const map: Record<string, string> = {
    paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    partially_paid: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    issued: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    overdue: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
    draft: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
    void: 'bg-slate-200 text-slate-500 line-through dark:bg-slate-800 dark:text-slate-500',
  };
  return map[st] || 'bg-slate-100 text-slate-600';
};

const fetchInvoices = async () => {
  isLoading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('page', String(filters.page));
    params.set('pageSize', '20');
    if (filters.status !== 'all') params.set('status', filters.status);
    if (filters.invoiceType !== 'all') params.set('invoiceType', filters.invoiceType);
    if (filters.search.trim()) params.set('search', filters.search.trim());
    if (filters.fromDate) params.set('fromDate', filters.fromDate);
    if (filters.toDate) params.set('toDate', filters.toDate);

    const res = await fetch(`${apiBase}/invoices?${params.toString()}`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      const json = await res.json();
      invoices.value = json.data || [];
      pagination.value = json.pagination || pagination.value;
      summary.value = json.summary || summary.value;
    }
  } finally {
    isLoading.value = false;
  }
};

const applyFilters = () => {
  filters.page = 1;
  fetchInvoices();
};

const changePage = (p: number) => {
  filters.page = p;
  fetchInvoices();
};

const openPaymentModal = (inv: any) => {
  activeInvoice.value = inv;
  paymentError.value = '';
  paymentForm.amount = Number(inv.balanceDue || 0);
  paymentForm.paymentMethod = 'upi';
  paymentForm.referenceNumber = '';
  paymentForm.notes = '';
  showPaymentModal.value = true;
};

const submitPayment = async () => {
  if (!activeInvoice.value) return;
  paymentError.value = '';
  isSubmitting.value = true;
  try {
    const res = await fetch(`${apiBase}/invoices/${activeInvoice.value.id}/payments`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(paymentForm),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      paymentError.value = err?.error?.message || 'Failed to record payment';
      return;
    }
    showPaymentModal.value = false;
    await fetchInvoices();
  } finally {
    isSubmitting.value = false;
  }
};

onMounted(async () => {
  await loadFyConfig();
  selectedFyStart.value = defaultFyStartYear.value;
  const activeFy = fyOptions.value.find((f) => f.startYear === selectedFyStart.value) || fyOptions.value[0];
  if (activeFy) {
    filters.fromDate = activeFy.start;
    filters.toDate = activeFy.end;
  }
  await fetchInvoices();
});
</script>
