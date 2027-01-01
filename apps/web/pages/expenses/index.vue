<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Expenses</h1>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap">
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

    <!-- KPI Strip (Balanced 3-column grid) -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Expenses</p>
        <p class="mt-1.5 text-2xl font-bold text-rose-600 dark:text-rose-400">₹{{ formatMoney(summary.totalAmount) }}</p>
        <p class="mt-0.5 text-xs text-slate-500">{{ summary.count }} recorded {{ summary.count === 1 ? 'entry' : 'entries' }}</p>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">This Month</p>
        <p class="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">₹{{ formatMoney(thisMonthTotal) }}</p>
        <p class="mt-0.5 text-xs text-slate-500">{{ thisMonthCount }} {{ thisMonthCount === 1 ? 'entry' : 'entries' }} this month</p>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Payment Split</p>
        <div class="mt-1.5 flex items-baseline justify-between gap-2">
          <div>
            <span class="text-lg font-bold text-slate-900 dark:text-white">₹{{ formatMoney(cashTotal) }}</span>
            <span class="ml-1 text-[11px] text-slate-400">Cash</span>
          </div>
          <div class="text-right">
            <span class="text-lg font-bold text-teal-600 dark:text-teal-400">₹{{ formatMoney(digitalTotal) }}</span>
            <span class="ml-1 text-[11px] text-slate-400">Bank/UPI</span>
          </div>
        </div>
        <p class="mt-0.5 text-xs text-slate-500">By payout mode</p>
      </div>
    </div>

    <!-- Filters & Quick Header Pills -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm space-y-3">
      <div class="flex flex-col md:flex-row gap-3">
        <div class="flex-1 relative">
          <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            v-model="filters.search"
            type="text"
            placeholder="Search expense #, vendor, header, UTR..."
            class="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            @keyup.enter="fetchExpenses"
          />
        </div>

        <select v-model="selectedFyStart" @change="onFyChange" class="px-3 py-2 text-sm rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-semibold">
          <option v-for="fy in fyOptions" :key="fy.startYear" :value="fy.startYear">{{ fy.label }}</option>
          <option value="all">All Time</option>
        </select>

        <select v-model="filters.paymentMethod" @change="fetchExpenses" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
          <option value="all">All Methods</option>
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
          <option value="card">Card</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="cheque">Cheque</option>
        </select>

        <input v-model="filters.fromDate" type="date" @change="fetchExpenses" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
        <input v-model="filters.toDate" type="date" @change="fetchExpenses" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
      </div>

      <div class="flex items-center gap-2 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-700/60">
        <button
          @click="filters.expenseHeaderId = ''; fetchExpenses()"
          :class="[
            'px-3 py-1 rounded-lg text-xs font-semibold transition',
            filters.expenseHeaderId === ''
              ? 'bg-teal-600 text-white'
              : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
          ]"
        >
          All Headers
        </button>
        <button
          v-for="h in headers"
          :key="h.id"
          @click="filters.expenseHeaderId = h.id; fetchExpenses()"
          :class="[
            'px-3 py-1 rounded-lg text-xs font-semibold transition',
            filters.expenseHeaderId === h.id
              ? 'bg-teal-600 text-white'
              : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
          ]"
        >
          {{ h.name }}
        </button>
      </div>
    </div>

    <!-- Expenses Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div v-if="isLoading" class="p-10 text-center text-sm text-slate-500">Loading expenses...</div>
      <div v-else-if="expenses.length === 0" class="p-12 text-center space-y-2">
        <UIcon name="i-heroicons-receipt-percent" class="w-10 h-10 text-slate-300 mx-auto" />
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">No expenses recorded yet</p>
        <p class="text-xs text-slate-500">Click Record Expense to log a payout or operational cost.</p>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Expense #</th>
              <th class="px-4 py-3">Date</th>
              <th class="px-4 py-3">Expense Header</th>
              <th class="px-4 py-3">Vendor / Payee</th>
              <th class="px-4 py-3">Method</th>
              <th class="px-4 py-3 text-right">Amount</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-for="exp in expenses" :key="exp.id" class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition">
              <td class="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                {{ exp.expenseNumber }}
              </td>
              <td class="px-4 py-3 text-xs text-slate-500">{{ formatDate(exp.expenseDate) }}</td>
              <td class="px-4 py-3">
                <span class="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ exp.expenseHeader?.name || exp.category }}
                </span>
              </td>
              <td class="px-4 py-3">
                <div class="font-medium text-slate-900 dark:text-white">{{ exp.vendorName }}</div>
                <div v-if="exp.notes" class="text-xs text-slate-400 truncate max-w-xs">{{ exp.notes }}</div>
              </td>
              <td class="px-4 py-3 text-xs uppercase font-medium text-slate-500">
                <div>{{ exp.paymentMethod.replace('_', ' ') }}</div>
                <div v-if="exp.referenceNumber" class="text-[11px] text-slate-400">{{ exp.referenceNumber }}</div>
              </td>
              <td class="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400">
                ₹{{ formatMoney(exp.amount) }}
              </td>
              <td class="px-4 py-3 text-right">
                <button
                  v-if="authStore.hasPermission('accounts.manage')"
                  @click="deleteExpense(exp.id)"
                  class="text-xs font-semibold text-rose-500 hover:underline"
                >
                  Delete
                </button>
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
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Record Expense</h2>
          <button @click="showExpenseModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Expense Header *</label>
            <select v-model="expenseForm.expenseHeaderId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null" disabled>Select expense header...</option>
              <option v-for="h in headers" :key="h.id" :value="h.id">{{ h.name }}</option>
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
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Expense Date</label>
              <input v-model="expenseForm.expenseDate" type="date" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Reference / UTR #</label>
              <input v-model="expenseForm.referenceNumber" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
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
import { ref, reactive, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { useFinancialYear } from '~/composables/useFinancialYear';

const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const isLoading = ref(false);
const isSubmitting = ref(false);
const expenses = ref<any[]>([]);
const headers = ref<any[]>([]);
const summary = ref<{ count: number; totalAmount: number; byHeader: Record<string, number> }>({
  count: 0,
  totalAmount: 0,
  byHeader: {},
});

const thisMonthEntries = computed(() => {
  const now = new Date();
  const ym = `${now.getFullYear()}-${now.getMonth()}`;
  return expenses.value.filter((e) => {
    const d = new Date(e.expenseDate);
    return `${d.getFullYear()}-${d.getMonth()}` === ym;
  });
});

const thisMonthCount = computed(() => thisMonthEntries.value.length);
const thisMonthTotal = computed(() =>
  thisMonthEntries.value.reduce((sum, e) => sum + Number(e.amount || 0), 0)
);

const cashTotal = computed(() =>
  expenses.value
    .filter((e) => e.paymentMethod === 'cash')
    .reduce((sum, e) => sum + Number(e.amount || 0), 0)
);

const digitalTotal = computed(() =>
  expenses.value
    .filter((e) => e.paymentMethod !== 'cash')
    .reduce((sum, e) => sum + Number(e.amount || 0), 0)
);

const { fyOptions, defaultFyStartYear, loadFyConfig } = useFinancialYear();
const selectedFyStart = ref<number | 'all'>(defaultFyStartYear.value);

const filters = reactive({
  search: '',
  expenseHeaderId: '' as string | number,
  paymentMethod: 'all',
  fromDate: fyOptions.value[0]?.start || '',
  toDate: fyOptions.value[0]?.end || '',
});

function onFyChange() {
  if (selectedFyStart.value === 'all') {
    filters.fromDate = '';
    filters.toDate = '';
  } else {
    const found = fyOptions.value.find((f) => f.startYear === selectedFyStart.value);
    if (found) {
      filters.fromDate = found.start;
      filters.toDate = found.end;
    }
  }
  fetchExpenses();
}

const showExpenseModal = ref(false);
const expenseError = ref('');
const expenseForm = reactive({
  expenseHeaderId: null as number | null,
  vendorName: '',
  amount: 0,
  paymentMethod: 'bank_transfer',
  expenseDate: formatLocalDateYMD(),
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

const fetchHeaders = async () => {
  const res = await fetch(`${apiBase}/expense-headers`, { headers: authHeaders(), credentials: 'include' });
  if (res.ok) {
    const json = await res.json();
    headers.value = json.data || [];
  }
};

const fetchExpenses = async () => {
  isLoading.value = true;
  try {
    const params = new URLSearchParams();
    if (filters.expenseHeaderId) params.set('expenseHeaderId', String(filters.expenseHeaderId));
    if (filters.paymentMethod !== 'all') params.set('paymentMethod', filters.paymentMethod);
    if (filters.search.trim()) params.set('search', filters.search.trim());
    if (filters.fromDate) params.set('fromDate', filters.fromDate);
    if (filters.toDate) params.set('toDate', filters.toDate);

    const res = await fetch(`${apiBase}/accounts/expenses?${params.toString()}`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      const json = await res.json();
      expenses.value = json.data || [];
      summary.value = json.summary || summary.value;
    }
  } finally {
    isLoading.value = false;
  }
};

const openExpenseModal = () => {
  expenseError.value = '';
  expenseForm.expenseHeaderId = headers.value[0]?.id || null;
  expenseForm.vendorName = '';
  expenseForm.amount = 0;
  expenseForm.paymentMethod = 'bank_transfer';
  expenseForm.expenseDate = formatLocalDateYMD();
  expenseForm.referenceNumber = '';
  expenseForm.notes = '';
  showExpenseModal.value = true;
};

const submitExpense = async () => {
  expenseError.value = '';
  if (!expenseForm.expenseHeaderId) {
    expenseError.value = 'Please select an expense header';
    return;
  }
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
    await fetchExpenses();
  } finally {
    isSubmitting.value = false;
  }
};

const deleteExpense = async (id: number) => {
  if (!confirm('Delete this expense record?')) return;
  const res = await fetch(`${apiBase}/accounts/expenses/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
    credentials: 'include',
  });
  if (res.ok) {
    await fetchExpenses();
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
  await fetchHeaders();
  await fetchExpenses();
});
</script>

