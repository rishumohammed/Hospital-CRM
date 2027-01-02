<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12">
    <!-- Top Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
          <span>{{ t('nav.pharmacy') }}</span>
          <span class="text-xs px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold font-mono">
            {{ totalOrders }} Prescriptions
          </span>
        </h1>
      </div>

      <!-- Actions Toolbar -->
      <div class="flex items-center flex-wrap gap-2.5">
        <NuxtLink
          to="/pharmacy/new?channel=counter_otc"
          class="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-semibold text-xs transition-all shadow-md shadow-teal-500/20 flex items-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <UIcon name="i-heroicons-shopping-bag" class="w-4 h-4" />
          <span>+ Walk-in / OTC Sale</span>
        </NuxtLink>

        <NuxtLink
          to="/pharmacy/new?channel=counter_rx"
          class="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold text-xs transition-all shadow-md shadow-emerald-500/20 flex items-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <UIcon name="i-heroicons-plus" class="w-4 h-4 stroke-[2.5]" />
          <span>Dispense Prescription</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Status KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div
        @click="selectStatus('order_received')"
        :class="[
          'p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          filterStatus === 'order_received'
            ? 'bg-amber-500/10 border-amber-500/40 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <div class="text-[11px] font-semibold text-amber-600 uppercase tracking-wider flex items-center justify-between">
          <span>In Queue</span>
          <span>⏳</span>
        </div>
        <div class="text-2xl font-bold font-mono mt-1 text-slate-900 dark:text-white">
          {{ counts.order_received || 0 }}
        </div>
        <div class="text-[11px] text-slate-400 mt-0.5">Awaiting counter collection</div>
      </div>

      <div
        @click="selectStatus('delivered')"
        :class="[
          'p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          filterStatus === 'delivered'
            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <div class="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider flex items-center justify-between">
          <span>Dispensed</span>
          <UIcon name="i-heroicons-check-circle" class="w-4 h-4" />
        </div>
        <div class="text-2xl font-bold font-mono mt-1 text-slate-900 dark:text-white">
          {{ counts.delivered || 0 }}
        </div>
        <div class="text-[11px] text-slate-400 mt-0.5">Handed over to patient</div>
      </div>

      <div
        @click="selectStatus('all')"
        :class="[
          'p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          filterStatus === 'all'
            ? 'bg-teal-500/10 border-teal-500/40 text-teal-900 dark:text-teal-200 ring-2 ring-teal-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <div class="text-[11px] font-semibold text-teal-600 uppercase tracking-wider flex items-center justify-between">
          <span>Total Recorded</span>
          <UIcon name="i-heroicons-clipboard-document-list" class="w-4 h-4" />
        </div>
        <div class="text-2xl font-bold font-mono mt-1 text-slate-900 dark:text-white">
          {{ totalOrders }}
        </div>
        <div class="text-[11px] text-slate-400 mt-0.5">All pharmacy transactions</div>
      </div>
    </div>

    <!-- Filters Toolbar -->
    <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-3">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <!-- Search Input -->
        <div class="relative flex-1">
          <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            v-model="searchQuery"
            @keyup.enter="loadOrders"
            type="text"
            placeholder="Search by patient name, mobile, order #, or medicine..."
            class="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <!-- Filter Controls -->
        <div class="flex items-center gap-2 flex-wrap">
          <select
            v-model="filterStatus"
            @change="loadOrders"
            class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[38px]"
          >
            <option value="all">All Statuses</option>
            <option value="order_received">In Queue (Received)</option>
            <option value="delivered">Dispensed &amp; Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            type="button"
            @click="loadOrders"
            class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all min-h-[38px]"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>

    <!-- Prescriptions / Dispensary Register Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Order / Token</th>
              <th class="py-3 px-3.5">Patient Details</th>
              <th class="py-3 px-3.5 text-center">Items</th>
              <th class="py-3 px-3.5 text-right">Total (₹)</th>
              <th class="py-3 px-3.5 text-center">Payment</th>
              <th class="py-3 px-3.5 text-center">Status</th>
              <th class="py-3 px-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="7" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Loading dispensary queue...
              </td>
            </tr>
            <tr v-else-if="orders.length === 0">
              <td colspan="7" class="py-12 text-center text-slate-400 space-y-2">
                <UIcon name="i-heroicons-building-storefront" class="w-10 h-10 text-slate-300 mx-auto" />
                <div>No pharmacy dispensation orders found.</div>
              </td>
            </tr>
            <tr
              v-else
              v-for="ord in orders"
              :key="ord.id"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3.5 px-3.5 font-mono font-bold text-slate-800 dark:text-slate-200">
                <NuxtLink :to="`/pharmacy/${ord.id}`" class="text-teal-700 dark:text-teal-400 hover:underline">
                  #{{ ord.orderNumber }}
                </NuxtLink>
                <div class="text-[10px] text-slate-400 font-normal">
                  {{ new Date(ord.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) }}
                </div>
              </td>

              <td class="py-3.5 px-3.5">
                <div class="font-bold text-slate-900 dark:text-slate-100">{{ ord.recipientName }}</div>
                <div class="text-[11px] text-slate-500 font-mono">{{ ord.phoneNumber }}</div>
                <div v-if="ord.customerNotes" class="text-[10px] text-emerald-600 dark:text-emerald-400 italic truncate max-w-[200px]" :title="ord.customerNotes">
                  {{ ord.customerNotes }}
                </div>
              </td>

              <td class="py-3.5 px-3.5 text-center">
                <NuxtLink
                  :to="`/pharmacy/${ord.id}`"
                  class="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-semibold text-[11px]"
                >
                  {{ (ord.items || []).length }} item(s) →
                </NuxtLink>
              </td>

              <td class="py-3.5 px-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                ₹{{ Number(ord.totalAmount || 0).toLocaleString('en-IN') }}
              </td>

              <td class="py-3.5 px-3.5 text-center">
                <span
                  :class="[
                    'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider',
                    ord.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  ]"
                >
                  {{ ord.paymentStatus }} ({{ ord.paymentMethod }})
                </span>
              </td>

              <td class="py-3.5 px-3.5 text-center">
                <span
                  :class="[
                    'px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize',
                    ord.status === 'delivered' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                    ord.status === 'packed' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' :
                    ord.status === 'order_received' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                    'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                  ]"
                >
                  {{ ord.status === 'order_received' ? 'In Queue' : (ord.status === 'delivered' ? 'Dispensed' : ord.status) }}
                </span>
              </td>

              <td class="py-3.5 px-3.5 text-right">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    v-if="ord.paymentStatus !== 'paid' && ord.status !== 'cancelled'"
                    type="button"
                    @click="openCollectPayment(ord)"
                    class="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] shadow-sm transition-all cursor-pointer"
                    title="Collect Payment or Mark Covered by Package"
                  >
                    💳 Collect Payment
                  </button>
                  <button
                    v-if="ord.status !== 'delivered' && ord.status !== 'cancelled'"
                    type="button"
                    @click="markDispensed(ord)"
                    class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-sm transition-all"
                    title="Mark Dispensed"
                  >
                    Dispense
                  </button>
                  <NuxtLink
                    :to="`/pharmacy/${ord.id}`"
                    class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px]"
                    title="View Bill & Items"
                  >
                    View
                  </NuxtLink>
                  <button
                    type="button"
                    @click="printSlip(ord)"
                    class="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-slate-500"
                    title="Print Receipt"
                  >
                    <UIcon name="i-heroicons-printer" class="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="p-3.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
        <span class="text-slate-500">Page {{ page }} of {{ totalPages }}</span>
        <div class="flex items-center gap-1">
          <button
            :disabled="page <= 1"
            @click="page--; loadOrders()"
            class="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            :disabled="page >= totalPages"
            @click="page++; loadOrders()"
            class="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Government-Approved Rule 46 GST Tax Invoice / Bill of Supply Modal -->
    <GstTaxInvoiceModal v-model="showInvoiceModal" :order="invoiceOrder" :branch="invoiceBranch" />

    <!-- Collect Pharmacy Payment Modal -->
    <UModal v-model="showPaymentModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-lg font-bold text-slate-900 dark:text-white">Collect Pharmacy Payment</h2>
            <p class="text-xs text-slate-500">
              Order #{{ paymentTarget?.orderNumber }} • {{ paymentTarget?.recipientName }} •
              <strong class="text-slate-900 dark:text-white">₹{{ Number(paymentTarget?.totalAmount || 0).toLocaleString('en-IN') }}</strong>
            </p>
          </div>
          <button type="button" @click="showPaymentModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Payment Mode *</label>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              v-for="m in [
                { value: 'upi', label: 'UPI / QR' },
                { value: 'cash', label: 'Cash' },
                { value: 'card', label: 'Card / POS' },
                { value: 'bank_transfer', label: 'Bank Transfer' },
                { value: 'package', label: '📦 Covered by Package' },
              ]"
              :key="m.value"
              type="button"
              @click="paymentForm.paymentMethod = m.value as any"
              :class="[
                'px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer',
                paymentForm.paymentMethod === m.value
                  ? m.value === 'package'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-teal-600 bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              ]"
            >
              {{ m.label }}
            </button>
          </div>
        </div>

        <div
          v-if="paymentForm.paymentMethod === 'package'"
          class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2"
        >
          <p class="text-xs text-emerald-800 dark:text-emerald-200 font-medium">
            ✓ Bill will be marked <strong>Paid (Covered by Package)</strong> with ₹0 extra cash collected.
          </p>
          <input
            v-model="paymentForm.coveredPackageName"
            type="text"
            placeholder="Package name (optional, e.g. 7-Day Panchakarma Package)"
            class="w-full px-3 py-2 text-xs rounded-xl border border-emerald-300 bg-white dark:bg-slate-900"
          />
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Reference / UTR #</label>
            <input v-model="paymentForm.referenceNumber" type="text" placeholder="Optional..." class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="paymentForm.notes" type="text" placeholder="Optional..." class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="paymentError" class="text-xs font-semibold text-rose-600">{{ paymentError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showPaymentModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer">
            Cancel
          </button>
          <button type="button" :disabled="submittingPayment" @click="submitCollectPayment" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer">
            {{ submittingPayment ? 'Saving...' : paymentForm.paymentMethod === 'package' ? 'Confirm Package Coverage' : 'Confirm Payment' }}
          </button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import GstTaxInvoiceModal from '~/components/invoice/GstTaxInvoiceModal.vue';

const { t } = useI18n();
const api = useApi();

const loading = ref(false);
const orders = ref<any[]>([]);
const counts = ref<Record<string, number>>({});
const totalOrders = ref(0);
const page = ref(1);
const totalPages = ref(1);

const searchQuery = ref('');
const filterStatus = ref('all');

const branches = ref<any[]>([]);
const showInvoiceModal = ref(false);
const invoiceOrder = ref<any | null>(null);
const invoiceBranch = computed(() => {
  if (!invoiceOrder.value) return branches.value[0] || null;
  return branches.value.find((b) => b.id === invoiceOrder.value.branchId) || branches.value[0] || null;
});

function selectStatus(status: string) {
  filterStatus.value = status;
  page.value = 1;
  loadOrders();
}

async function loadOrders() {
  loading.value = true;
  try {
    const query: any = {
      page: page.value,
      pageSize: 20,
      channel: 'counter',
    };
    if (filterStatus.value !== 'all') {
      query.status = filterStatus.value;
    }
    if (searchQuery.value.trim()) {
      query.search = searchQuery.value.trim();
    }

    const res: any = await api.get('/orders', { params: query });
    if (res) {
      orders.value = res.orders || [];
      counts.value = res.counters || res.statusCounts || res.counts || {};
      totalOrders.value = res.pagination?.total ?? res.total ?? orders.value.length;
      totalPages.value = res.pagination?.totalPages || res.totalPages || Math.ceil(totalOrders.value / 20) || 1;
    }
  } catch (err) {
    console.error('Failed to load pharmacy orders:', err);
  } finally {
    loading.value = false;
  }
}

async function markDispensed(order: any) {
  if (!confirm(`Confirm dispensation of medication for Order #${order.orderNumber}?`)) return;
  try {
    await api.post(`/orders/${order.id}/deliver`, {});
    await loadOrders();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to mark dispensed');
  }
}

function printSlip(order: any) {
  invoiceOrder.value = order;
  showInvoiceModal.value = true;
}

const showPaymentModal = ref(false);
const paymentTarget = ref<any | null>(null);
const paymentError = ref('');
const submittingPayment = ref(false);
const paymentForm = ref({
  paymentMethod: 'upi' as 'upi' | 'cash' | 'card' | 'bank_transfer' | 'package',
  coveredPackageName: '',
  referenceNumber: '',
  notes: '',
});

function openCollectPayment(order: any) {
  paymentTarget.value = order;
  paymentError.value = '';
  paymentForm.value = {
    paymentMethod: 'upi',
    coveredPackageName: '',
    referenceNumber: '',
    notes: '',
  };
  showPaymentModal.value = true;
}

async function submitCollectPayment() {
  if (!paymentTarget.value) return;
  paymentError.value = '';
  submittingPayment.value = true;
  try {
    await api.post(`/orders/${paymentTarget.value.id}/collect-payment`, {
      paymentMethod: paymentForm.value.paymentMethod,
      coveredByPackage: paymentForm.value.paymentMethod === 'package',
      coveredPackageName: paymentForm.value.coveredPackageName || undefined,
      referenceNumber: paymentForm.value.referenceNumber || undefined,
      notes: paymentForm.value.notes || undefined,
    });
    showPaymentModal.value = false;
    await loadOrders();
  } catch (err: any) {
    paymentError.value = err?.data?.error?.message || err?.message || 'Failed to collect payment';
  } finally {
    submittingPayment.value = false;
  }
}

async function loadBranches() {
  try {
    const res: any = await api.get('/branches');
    branches.value = Array.isArray(res) ? res : [];
  } catch {
    branches.value = [];
  }
}

onMounted(() => {
  loadOrders();
  loadBranches();
});
</script>

