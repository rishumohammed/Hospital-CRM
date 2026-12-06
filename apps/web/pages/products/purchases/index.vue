<template>
  <div class="p-6 max-w-7xl mx-auto space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 text-xs text-slate-500 mb-1">
          <NuxtLink to="/products" class="hover:text-teal-600">Products</NuxtLink>
          <span>/</span>
          <span class="text-slate-800 dark:text-slate-200 font-semibold">Purchase Entry</span>
        </div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Purchase Entry &amp; Supplier Bills</h1>
        <p class="text-xs text-slate-500 mt-0.5">Record incoming stock bills by supplier, batch, expiry date, and payment status.</p>
      </div>

      <div class="flex items-center gap-2">
        <NuxtLink
          to="/products/suppliers"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
        >
          Suppliers
        </NuxtLink>
        <NuxtLink
          to="/products/purchases/new"
          class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm"
        >
          + New Purchase Entry
        </NuxtLink>
      </div>
    </div>

    <!-- KPI Strip -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Purchase Bills</p>
        <p class="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{{ summary.count }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Billed</p>
        <p class="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">₹{{ summary.totalBilled.toLocaleString('en-IN') }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Paid</p>
        <p class="text-2xl font-semibold text-emerald-600 mt-1">₹{{ summary.totalPaid.toLocaleString('en-IN') }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Pending Payable</p>
        <p class="text-2xl font-semibold text-rose-600 mt-1">₹{{ summary.totalPending.toLocaleString('en-IN') }}</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center gap-3">
      <input
        v-model="filters.search"
        @keyup.enter="fetchPurchases"
        type="text"
        placeholder="Search bill no, purchase no, or supplier..."
        class="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
      />
      <select
        v-model="filters.supplierId"
        @change="fetchPurchases"
        class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
      >
        <option value="">All Suppliers</option>
        <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
      </select>
      <select
        v-model="filters.paymentStatus"
        @change="fetchPurchases"
        class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
      >
        <option value="all">All Payment Statuses</option>
        <option value="unpaid">Unpaid</option>
        <option value="partial">Partial</option>
        <option value="paid">Paid</option>
      </select>
      <button
        type="button"
        @click="fetchPurchases"
        class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-semibold cursor-pointer"
      >
        Filter
      </button>
    </div>

    <!-- Purchases Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-4">Purchase / Bill No</th>
              <th class="py-3 px-3">Supplier</th>
              <th class="py-3 px-3">Bill Date</th>
              <th class="py-3 px-3 text-center">Items</th>
              <th class="py-3 px-3 text-right">Total</th>
              <th class="py-3 px-3 text-right">Paid</th>
              <th class="py-3 px-3">Payment Status</th>
              <th class="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="8" class="py-8 text-center text-slate-400">Loading purchase entries...</td>
            </tr>
            <tr v-else-if="purchases.length === 0">
              <td colspan="8" class="py-8 text-center text-slate-400">No purchase entries recorded yet.</td>
            </tr>
            <tr v-else v-for="p in purchases" :key="p.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-750/40">
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-900 dark:text-slate-100">Bill: {{ p.billNumber }}</div>
                <div class="text-[11px] font-mono text-slate-400">{{ p.purchaseNumber }}</div>
              </td>
              <td class="py-3 px-3 font-medium text-slate-700 dark:text-slate-200">{{ p.supplier?.name || '—' }}</td>
              <td class="py-3 px-3 text-slate-600 dark:text-slate-300">{{ formatDate(p.billDate) }}</td>
              <td class="py-3 px-3 text-center font-semibold">{{ p._count?.items || 0 }}</td>
              <td class="py-3 px-3 text-right font-semibold text-slate-900 dark:text-slate-100">₹{{ Number(p.totalAmount).toLocaleString('en-IN') }}</td>
              <td class="py-3 px-3 text-right font-semibold text-emerald-600">₹{{ Number(p.paidAmount).toLocaleString('en-IN') }}</td>
              <td class="py-3 px-3">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase',
                    p.paymentStatus === 'paid'
                      ? 'bg-emerald-100 text-emerald-700'
                      : p.paymentStatus === 'partial'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-rose-100 text-rose-700',
                  ]"
                >
                  {{ p.paymentStatus }}
                </span>
              </td>
              <td class="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                <button
                  type="button"
                  @click="viewPurchase(p.id)"
                  class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer"
                >
                  View
                </button>
                <button
                  v-if="p.paymentStatus !== 'paid'"
                  type="button"
                  @click="openPaymentModal(p)"
                  class="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 text-[11px] font-semibold cursor-pointer"
                >
                  Pay
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- View Purchase Modal -->
    <div v-if="viewingPurchase" class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4 text-xs">
        <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Bill {{ viewingPurchase.billNumber }} ({{ viewingPurchase.purchaseNumber }})</h3>
            <p class="text-slate-500">Supplier: <strong>{{ viewingPurchase.supplier?.name }}</strong> • Date: {{ formatDate(viewingPurchase.billDate) }}</p>
          </div>
          <button type="button" @click="viewingPurchase = null" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>

        <table class="w-full text-left border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
          <thead class="bg-slate-50 dark:bg-slate-900/60 text-[10px] uppercase text-slate-400">
            <tr>
              <th class="p-2.5">Product</th>
              <th class="p-2.5">Batch</th>
              <th class="p-2.5">Expiry</th>
              <th class="p-2.5 text-right">Qty (+Free)</th>
              <th class="p-2.5 text-right">Buy Price</th>
              <th class="p-2.5 text-right">Line Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-for="it in viewingPurchase.items" :key="it.id">
              <td class="p-2.5 font-semibold">{{ it.product?.name }}</td>
              <td class="p-2.5 font-mono">{{ it.batchNo || '—' }}</td>
              <td class="p-2.5">{{ it.expiryDate ? formatDate(it.expiryDate) : '—' }}</td>
              <td class="p-2.5 text-right">{{ it.quantity }}<span v-if="it.freeQuantity"> +{{ it.freeQuantity }}</span></td>
              <td class="p-2.5 text-right">₹{{ Number(it.purchasePrice).toFixed(2) }}</td>
              <td class="p-2.5 text-right font-semibold">₹{{ Number(it.lineTotal).toFixed(2) }}</td>
            </tr>
          </tbody>
        </table>

        <div class="flex justify-between items-center pt-2">
          <div>Status: <strong class="uppercase">{{ viewingPurchase.paymentStatus }}</strong> • Paid: <strong>₹{{ Number(viewingPurchase.paidAmount).toFixed(2) }}</strong> / ₹{{ Number(viewingPurchase.totalAmount).toFixed(2) }}</div>
          <button type="button" @click="viewingPurchase = null" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 font-semibold cursor-pointer">Close</button>
        </div>
      </div>
    </div>

    <!-- Record Payment Modal -->
    <div v-if="paymentTarget" class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4 text-xs">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold">Record Payment — Bill {{ paymentTarget.billNumber }}</h3>
          <button type="button" @click="paymentTarget = null" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>
        <form @submit.prevent="submitPayment" class="space-y-3">
          <div>
            <label class="block font-semibold mb-1">Total Paid Amount (₹) — Total Bill: ₹{{ Number(paymentTarget.totalAmount).toFixed(2) }}</label>
            <input v-model.number="paymentForm.paidAmount" type="number" min="0" :max="Number(paymentTarget.totalAmount)" step="0.01" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block font-semibold mb-1">Payment Method</label>
            <select v-model="paymentForm.paymentMethod" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cheque">Cheque</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold mb-1">Reference / UTR / Cheque No</label>
            <input v-model="paymentForm.paymentReference" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" @click="paymentTarget = null" class="px-4 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-teal-600 text-white font-semibold cursor-pointer">Save Payment</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuthStore } from '../../../stores/auth';

const authStore = useAuthStore();
const config = useRuntimeConfig();
const rawApi = config.public.apiBase || '/api/v1';
const apiBase = rawApi.endsWith('/api/v1') ? rawApi : `${rawApi.replace(/\/+$/, '')}/api/v1`;

const purchases = ref<any[]>([]);
const summary = ref({ count: 0, totalBilled: 0, totalPaid: 0, totalPending: 0 });
const suppliers = ref<any[]>([]);
const loading = ref(false);
const filters = ref({ search: '', supplierId: '', paymentStatus: 'all' });

const viewingPurchase = ref<any>(null);
const paymentTarget = ref<any>(null);
const paymentForm = ref({ paidAmount: 0, paymentMethod: 'bank_transfer', paymentReference: '' });

function authHeaders() {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = authStore.token || authStore.accessToken;
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

function formatDate(d: string) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

async function fetchPurchases() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (filters.value.search.trim()) params.append('search', filters.value.search.trim());
    if (filters.value.supplierId) params.append('supplierId', String(filters.value.supplierId));
    if (filters.value.paymentStatus !== 'all') params.append('paymentStatus', filters.value.paymentStatus);

    const res = await fetch(`${apiBase}/purchases?${params.toString()}`, { headers: authHeaders(), credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      purchases.value = data.items || [];
      if (data.summary) summary.value = data.summary;
    }
  } finally {
    loading.value = false;
  }
}

async function fetchSuppliers() {
  const res = await fetch(`${apiBase}/suppliers`, { headers: authHeaders(), credentials: 'include' });
  if (res.ok) suppliers.value = await res.json();
}

async function viewPurchase(id: number) {
  const res = await fetch(`${apiBase}/purchases/${id}`, { headers: authHeaders(), credentials: 'include' });
  if (res.ok) viewingPurchase.value = await res.json();
}

function openPaymentModal(p: any) {
  paymentTarget.value = p;
  paymentForm.value = {
    paidAmount: Number(p.totalAmount),
    paymentMethod: p.paymentMethod || 'bank_transfer',
    paymentReference: p.paymentReference || '',
  };
}

async function submitPayment() {
  if (!paymentTarget.value) return;
  const res = await fetch(`${apiBase}/purchases/${paymentTarget.value.id}/payment`, {
    method: 'PATCH',
    headers: authHeaders(),
    credentials: 'include',
    body: JSON.stringify(paymentForm.value),
  });
  if (res.ok) {
    paymentTarget.value = null;
    await fetchPurchases();
  }
}

onMounted(async () => {
  await Promise.all([fetchSuppliers(), fetchPurchases()]);
});
</script>

