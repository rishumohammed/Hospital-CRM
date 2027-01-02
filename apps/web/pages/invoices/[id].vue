<template>
  <div class="space-y-6">
    <!-- Top Action Bar (hidden when printing) -->
    <div class="flex flex-wrap items-center justify-between gap-3 print:hidden">
      <NuxtLink
        to="/invoices"
        class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
      >
        <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
        Back to Invoices
      </NuxtLink>

      <div v-if="invoice" class="flex items-center gap-2.5 flex-wrap">
        <button
          @click="printInvoice"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          Print Tax Invoice
        </button>

        <button
          v-if="authStore.hasPermission('payment.record') && invoice.status !== 'void' && Number(invoice.balanceDue) > 0"
          @click="openPaymentModal"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition"
        >
          <UIcon name="i-heroicons-banknotes" class="w-4 h-4" />
          Record Payment
        </button>

        <button
          v-if="authStore.hasPermission('invoice.void') && invoice.status !== 'void'"
          @click="showVoidModal = true"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 transition"
        >
          Void Invoice
        </button>
      </div>
    </div>

    <div v-if="isLoading" class="p-12 text-center text-sm text-slate-500">Loading invoice...</div>
    <div v-else-if="loadError" class="p-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-rose-200 text-rose-600 text-sm">
      {{ loadError }}
    </div>

    <!-- Printable Tax Invoice Card -->
    <div v-else-if="invoice" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm space-y-6 print:border-none print:shadow-none print:p-0">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row print:flex-row sm:justify-between print:justify-between sm:items-start print:items-start gap-4 border-b border-slate-200 dark:border-slate-700 pb-6">
        <div class="space-y-1">
          <p class="text-[11px] font-bold uppercase tracking-widest text-teal-600">Tax Invoice</p>
          <div class="text-xl font-bold text-slate-900 dark:text-white">{{ invoice.invoiceNumber }}</div>
          <div class="text-xs text-slate-500">Issue Date: {{ formatDate(invoice.issueDate) }}</div>
          <div v-if="invoice.dueDate" class="text-xs text-slate-500">Due Date: {{ formatDate(invoice.dueDate) }}</div>
          <div class="pt-1 print:hidden flex items-center flex-wrap gap-2">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase" :class="statusBadgeClass(invoice.status)">
              {{ invoice.status.replace('_', ' ') }}
            </span>
            <span
              v-if="invoice.coveredByPackage"
              class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800"
            >
              📦 Package Covered{{ invoice.coveredPackageName ? `: ${invoice.coveredPackageName}` : '' }}
            </span>
          </div>
        </div>

        <div class="sm:text-right print:text-right flex flex-col sm:items-end print:items-end">
          <img
            src="/logo.webp"
            alt="Samad's Elements"
            class="h-11 w-auto object-contain mb-2"
          />
          <h1 class="text-base font-bold text-slate-900 dark:text-white">
            {{ invoice.branch?.legalName || invoice.branch?.name || "Samad's Elements" }}
          </h1>
          <p v-if="invoice.branch?.address" class="text-xs text-slate-500 mt-1 max-w-xs whitespace-pre-line">
            {{ invoice.branch.address }}
          </p>
          <p v-if="invoice.branch?.state" class="text-xs text-slate-500">
            {{ invoice.branch.state }}
          </p>
          <p v-if="invoice.branch?.gstin" class="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">
            GSTIN: {{ invoice.branch.gstin }}
          </p>
        </div>
      </div>

      <!-- Bill To & Supply Info -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Bill To</p>
          <p class="font-bold text-slate-900 dark:text-white">{{ invoice.partyName }}</p>
          <p v-if="invoice.partyPhone" class="text-xs text-slate-500 mt-0.5">{{ invoice.partyPhone }}</p>
          <p v-if="invoice.partyAddress" class="text-xs text-slate-500 mt-0.5">{{ invoice.partyAddress }}</p>
          <p v-if="invoice.partyGstin" class="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">GSTIN: {{ invoice.partyGstin }}</p>
        </div>
        <div class="sm:text-right">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Place of Supply</p>
          <p class="text-sm font-medium text-slate-800 dark:text-slate-200">{{ invoice.placeOfSupply || 'Intra-State' }}</p>
          <p class="text-xs text-slate-500 mt-1">Source: {{ invoice.invoiceType.replace('_', ' ') }}</p>
          <p v-if="invoice.order" class="text-xs text-slate-500">Order: {{ invoice.order.orderNumber }}</p>
          <p v-if="invoice.case" class="text-xs text-slate-500">Case #{{ invoice.case.id }}</p>
        </div>
      </div>

      <!-- Line Items Table -->
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold uppercase text-slate-500">
              <th class="px-4 py-2.5">#</th>
              <th class="px-4 py-2.5">Description</th>
              <th class="px-4 py-2.5">HSN/SAC</th>
              <th class="px-4 py-2.5 text-right">Qty</th>
              <th class="px-4 py-2.5 text-right">Rate</th>
              <th class="px-4 py-2.5 text-right">GST</th>
              <th class="px-4 py-2.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
            <tr v-for="(item, idx) in invoice.items" :key="item.id">
              <td class="px-4 py-3 text-xs text-slate-400">{{ idx + 1 }}</td>
              <td class="px-4 py-3 font-medium text-slate-900 dark:text-white">{{ item.description }}</td>
              <td class="px-4 py-3 text-xs text-slate-500">{{ item.hsnSac || '—' }}</td>
              <td class="px-4 py-3 text-right">{{ item.quantity }}</td>
              <td class="px-4 py-3 text-right whitespace-nowrap">₹{{ formatMoney(getBaseUnitRate(item)) }}</td>
              <td class="px-4 py-3 text-right text-xs text-slate-500 whitespace-nowrap">
                ₹{{ formatMoney(item.totalTax) }} ({{ Number(item.gstRate) }}%)
              </td>
              <td class="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white whitespace-nowrap">₹{{ formatMoney(item.lineTotal) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Totals Summary -->
      <div class="flex flex-col sm:flex-row sm:justify-between gap-6 pt-2">
        <div class="text-xs text-slate-500 space-y-1 max-w-md">
          <p v-if="invoice.notes"><span class="font-semibold text-slate-700 dark:text-slate-300">Notes:</span> {{ invoice.notes }}</p>
          <p v-if="invoice.voidReason" class="text-rose-600"><span class="font-semibold">Void Reason:</span> {{ invoice.voidReason }}</p>
        </div>

        <div class="w-full sm:w-72 space-y-2 text-sm">
          <div class="flex justify-between text-slate-600 dark:text-slate-300">
            <span>Taxable Amount</span>
            <span>₹{{ formatMoney(invoice.taxableAmount) }}</span>
          </div>
          <div v-if="Number(invoice.cgstAmount) > 0" class="flex justify-between text-xs text-slate-500">
            <span>CGST</span>
            <span>₹{{ formatMoney(invoice.cgstAmount) }}</span>
          </div>
          <div v-if="Number(invoice.sgstAmount) > 0" class="flex justify-between text-xs text-slate-500">
            <span>SGST</span>
            <span>₹{{ formatMoney(invoice.sgstAmount) }}</span>
          </div>
          <div v-if="Number(invoice.igstAmount) > 0" class="flex justify-between text-xs text-slate-500">
            <span>IGST</span>
            <span>₹{{ formatMoney(invoice.igstAmount) }}</span>
          </div>
          <div v-if="Number(invoice.discountAmount) > 0" class="flex justify-between text-xs text-emerald-600">
            <span>Discount</span>
            <span>-₹{{ formatMoney(invoice.discountAmount) }}</span>
          </div>
          <div class="flex justify-between font-bold text-base text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700 pt-2">
            <span>Grand Total</span>
            <span>₹{{ formatMoney(invoice.totalAmount) }}</span>
          </div>
          <div class="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
            <span>Paid</span>
            <span>₹{{ formatMoney(invoice.paidAmount) }}</span>
          </div>
          <div class="flex justify-between font-bold" :class="Number(invoice.balanceDue) > 0 ? 'text-amber-600' : 'text-slate-500'">
            <span>Balance Due</span>
            <span>₹{{ formatMoney(invoice.balanceDue) }}</span>
          </div>
        </div>
      </div>

      <!-- Payment History (hidden in print if empty) -->
      <div class="border-t border-slate-200 dark:border-slate-700 pt-5 space-y-3 print:hidden">
        <h3 class="text-sm font-bold text-slate-900 dark:text-white">Payment Receipts</h3>
        <div v-if="!invoice.payments || invoice.payments.length === 0" class="text-xs text-slate-500">
          No payments recorded yet.
        </div>
        <div v-else class="divide-y divide-slate-100 dark:divide-slate-700/60 border border-slate-200 dark:border-slate-700 rounded-xl">
          <div v-for="p in invoice.payments" :key="p.id" class="px-4 py-2.5 flex items-center justify-between text-xs">
            <div>
              <span class="font-semibold text-slate-900 dark:text-white">{{ p.receiptNumber }}</span>
              <span class="mx-2 text-slate-300">•</span>
              <span class="uppercase font-medium text-slate-600 dark:text-slate-300">{{ p.paymentMethod.replace('_', ' ') }}</span>
              <span v-if="p.referenceNumber" class="ml-2 text-slate-400">(Ref: {{ p.referenceNumber }})</span>
            </div>
            <div class="text-right">
              <span class="font-bold" :class="p.paymentType === 'refund' ? 'text-rose-600' : 'text-emerald-600'">
                {{ p.paymentType === 'refund' ? '-' : '+' }}₹{{ formatMoney(p.amount) }}
              </span>
              <span class="ml-3 text-slate-400">{{ formatDate(p.paymentDate) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Payment Modal -->
    <UModal v-model="showPaymentModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <h2 class="text-lg font-bold text-slate-900 dark:text-white">Record Payment</h2>
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount (₹)</label>
            <input v-model.number="paymentForm.amount" type="number" step="0.01" min="0.01" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Method</label>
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
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Reference #</label>
            <input v-model="paymentForm.referenceNumber" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>
        <p v-if="actionError" class="text-xs font-semibold text-rose-600">{{ actionError }}</p>
        <div class="flex justify-end gap-2">
          <button @click="showPaymentModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
          <button @click="submitPayment" class="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold">Save Payment</button>
        </div>
      </div>
    </UModal>

    <!-- Void Modal -->
    <UModal v-model="showVoidModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <h2 class="text-lg font-bold text-slate-900 dark:text-white">Void Invoice</h2>
        <textarea v-model="voidReason" rows="3" placeholder="Enter reason for voiding this invoice..." class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"></textarea>
        <p v-if="actionError" class="text-xs font-semibold text-rose-600">{{ actionError }}</p>
        <div class="flex justify-end gap-2">
          <button @click="showVoidModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
          <button @click="submitVoid" class="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold">Confirm Void</button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '~/stores/auth';


const route = useRoute();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const invoiceId = computed(() => route.params.id as string);
const invoice = ref<any>(null);
const isLoading = ref(true);
const loadError = ref('');
const actionError = ref('');

const showPaymentModal = ref(false);
const showVoidModal = ref(false);
const voidReason = ref('');
const paymentForm = reactive({
  amount: 0,
  paymentMethod: 'upi',
  referenceNumber: '',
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

const statusBadgeClass = (st: string) => {
  const map: Record<string, string> = {
    paid: 'bg-emerald-100 text-emerald-700',
    partially_paid: 'bg-amber-100 text-amber-700',
    issued: 'bg-sky-100 text-sky-700',
    overdue: 'bg-rose-100 text-rose-700',
    void: 'bg-slate-200 text-slate-500',
  };
  return map[st] || 'bg-slate-100 text-slate-600';
};

const fetchInvoice = async () => {
  isLoading.value = true;
  loadError.value = '';
  try {
    const res = await fetch(`${apiBase}/invoices/${invoiceId.value}`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      loadError.value = err?.error?.message || 'Failed to load invoice';
      return;
    }
    invoice.value = await res.json();
  } finally {
    isLoading.value = false;
  }
};

const openPaymentModal = () => {
  actionError.value = '';
  paymentForm.amount = Number(invoice.value?.balanceDue || 0);
  paymentForm.paymentMethod = 'upi';
  paymentForm.referenceNumber = '';
  showPaymentModal.value = true;
};

const submitPayment = async () => {
  actionError.value = '';
  const res = await fetch(`${apiBase}/invoices/${invoiceId.value}/payments`, {
    method: 'POST',
    headers: authHeaders(),
    credentials: 'include',
    body: JSON.stringify(paymentForm),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    actionError.value = err?.error?.message || 'Failed to record payment';
    return;
  }
  showPaymentModal.value = false;
  await fetchInvoice();
};

const submitVoid = async () => {
  actionError.value = '';
  const res = await fetch(`${apiBase}/invoices/${invoiceId.value}/void`, {
    method: 'POST',
    headers: authHeaders(),
    credentials: 'include',
    body: JSON.stringify({ reason: voidReason.value }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    actionError.value = err?.error?.message || 'Failed to void invoice';
    return;
  }
  showVoidModal.value = false;
  await fetchInvoice();
};

const printInvoice = () => {
  window.print();
};

const getBaseUnitRate = (item: any) => {
  const qty = Number(item.quantity || 1);
  if (qty > 0 && Number(item.taxableAmount) > 0) {
    return Number(item.taxableAmount) / qty;
  }
  const unitPrice = Number(item.unitPrice || 0);
  const gstRate = Number(item.gstRate || 0);
  if (item.taxInclusive && gstRate > 0) {
    return unitPrice / (1 + gstRate / 100);
  }
  return unitPrice;
};

onMounted(async () => {
  await fetchInvoice();
  if (route.query.print === '1' && invoice.value) {
    setTimeout(() => {
      window.print();
    }, 250);
  }
});
</script>
