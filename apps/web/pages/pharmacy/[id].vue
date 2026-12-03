<template>
  <div class="space-y-6 max-w-5xl mx-auto pb-16">
    <!-- Top Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <NuxtLink to="/pharmacy" class="text-xs font-semibold text-teal-600 hover:underline">
            ← Back to Pharmacy
          </NuxtLink>
          <span class="text-xs text-slate-400">• Counter Bill &amp; Dispensation</span>
        </div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
          <span class="font-mono">#{{ order?.orderNumber || id }}</span>
          <span
            v-if="order"
            :class="[
              'px-2.5 py-0.5 rounded-full text-xs font-bold capitalize',
              order.status === 'delivered'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
            ]"
          >
            {{ order.status === 'delivered' ? 'Dispensed' : order.status }}
          </span>
        </h1>
        <p v-if="order" class="text-xs text-slate-500 mt-0.5">
          Created on {{ new Date(order.createdAt).toLocaleString('en-IN') }}
        </p>
      </div>

      <div v-if="order" class="flex items-center gap-2 flex-wrap">
        <button
          v-if="order.status !== 'delivered' && order.status !== 'cancelled'"
          type="button"
          @click="markDispensed"
          class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
        >
          Mark Dispensed
        </button>
        <button
          type="button"
          @click="showInvoiceModal = true"
          class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          <span>Print GST Tax Invoice</span>
        </button>
      </div>
    </div>

    <div v-if="loading" class="p-12 text-center text-sm text-slate-400">
      Loading pharmacy bill...
    </div>

    <div v-else-if="!order" class="p-12 text-center text-sm text-rose-500">
      Pharmacy order not found.
    </div>

    <template v-else>
      <!-- Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Patient / Buyer</div>
          <div class="text-sm font-bold text-slate-900 dark:text-slate-100">{{ order.recipientName }}</div>
          <div class="text-xs font-mono text-slate-500">{{ order.phoneNumber }}</div>
          <div v-if="order.customerGstin" class="text-xs font-mono text-teal-700 dark:text-teal-300">
            GSTIN: {{ order.customerGstin }}
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Payment Details</div>
          <div class="text-sm font-bold uppercase text-slate-900 dark:text-slate-100">
            {{ order.paymentMethod }} ({{ order.paymentStatus }})
          </div>
          <div class="text-xs text-slate-500">{{ order.shippingAddress }}</div>
          <div v-if="order.customerNotes" class="text-xs text-emerald-600 dark:text-emerald-400 italic">
            {{ order.customerNotes }}
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1">
          <div class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Bill Summary</div>
          <div class="text-2xl font-bold font-mono text-emerald-800 dark:text-emerald-200">
            ₹{{ Number(order.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }) }}
          </div>
          <div class="text-[11px] text-emerald-700 dark:text-emerald-300 font-mono">
            Taxable: ₹{{ Number(order.taxableAmount || order.subtotal || 0).toFixed(2) }} · GST: ₹{{ Number(order.totalTax || 0).toFixed(2) }}
          </div>
        </div>
      </div>

      <!-- Itemized Medicines Table -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-100 dark:border-slate-700 font-semibold text-sm text-slate-900 dark:text-slate-100">
          Medicines &amp; Tax Breakdown
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase bg-slate-50/50 dark:bg-slate-900/50">
                <th class="py-3 px-4">#</th>
                <th class="py-3 px-4">Medicine / Product</th>
                <th class="py-3 px-4">HSN</th>
                <th class="py-3 px-4 text-center">Qty</th>
                <th class="py-3 px-4 text-right">Unit Price (₹)</th>
                <th class="py-3 px-4 text-right">Taxable (₹)</th>
                <th class="py-3 px-4 text-right">GST</th>
                <th class="py-3 px-4 text-right">Total (₹)</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
              <tr v-for="(item, idx) in (order.items || [])" :key="item.id">
                <td class="py-3 px-4 font-mono text-slate-400">{{ Number(idx) + 1 }}</td>
                <td class="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                  {{ item.product?.name || 'Medicine' }}
                </td>
                <td class="py-3 px-4 font-mono text-slate-500">{{ item.hsnCode || item.product?.hsnCode || '-' }}</td>
                <td class="py-3 px-4 text-center font-mono font-bold">{{ item.quantity }} {{ item.unit || item.product?.unit || 'pcs' }}</td>
                <td class="py-3 px-4 text-right font-mono">₹{{ Number(item.unitPrice || 0).toLocaleString('en-IN') }}</td>
                <td class="py-3 px-4 text-right font-mono">₹{{ Number(item.taxableAmount || item.totalPrice || 0).toFixed(2) }}</td>
                <td class="py-3 px-4 text-right font-mono">{{ Number(item.gstRate || 0) }}% (₹{{ Number(item.totalTax || 0).toFixed(2) }})</td>
                <td class="py-3 px-4 text-right font-mono font-bold">₹{{ Number(item.totalPrice || 0).toFixed(2) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <GstTaxInvoiceModal v-model="showInvoiceModal" :order="order" :branch="activeBranch" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useApi } from '~/composables/useApi';
import GstTaxInvoiceModal from '~/components/invoice/GstTaxInvoiceModal.vue';

const route = useRoute();
const api = useApi();

const id = computed(() => route.params.id);
const loading = ref(true);
const order = ref<any | null>(null);
const branches = ref<any[]>([]);
const showInvoiceModal = ref(false);

const activeBranch = computed(() => {
  if (!order.value) return branches.value[0] || null;
  return branches.value.find((b) => b.id === order.value.branchId) || branches.value[0] || null;
});

async function loadDetail() {
  loading.value = true;
  try {
    const [ordRes, brRes]: any[] = await Promise.all([
      api.get(`/orders/${id.value}`),
      api.get('/branches').catch(() => []),
    ]);
    order.value = ordRes?.order || ordRes || null;
    branches.value = Array.isArray(brRes) ? brRes : [];
  } catch (err) {
    console.error('Failed to load pharmacy order:', err);
  } finally {
    loading.value = false;
  }
}

async function markDispensed() {
  if (!order.value) return;
  if (!confirm(`Confirm dispensation for Order #${order.value.orderNumber}?`)) return;
  try {
    await api.post(`/orders/${order.value.id}/deliver`, {});
    await loadDetail();
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to mark dispensed');
  }
}

onMounted(() => {
  loadDetail();
});
</script>

