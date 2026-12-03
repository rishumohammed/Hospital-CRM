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
          <span class="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center text-sm font-semibold shadow-md shadow-purple-500/20">
            <UIcon name="i-heroicons-shopping-bag" class="w-4 h-4" />
          </span>
          <span>Product &amp; Pharmacy Sales Ledger</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Order fulfillment, customer shipments, payment settlements, and SKU sales revenue.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || orders.length === 0"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[40px] cursor-pointer disabled:opacity-50"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-purple-600" />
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
              ? 'bg-purple-600 text-white shadow-sm'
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
          <button @click="loadData" class="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-semibold hover:bg-purple-700 ml-1">Apply</button>
        </div>

        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Order Status:</label>
          <select
            v-model="selectedStatus"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-purple-500 min-h-[36px] cursor-pointer"
          >
            <option value="all">All Orders</option>
            <option value="delivered">Delivered</option>
            <option value="dispatched">Dispatched / In-Transit</option>
            <option value="order_received">Order Received</option>
            <option value="packed">Packed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Summary KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Product Orders</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">{{ totals.totalOrders }}</div>
        <div class="text-[11px] text-slate-500">{{ totals.deliveredOrders }} successfully delivered</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Gross Sales Revenue</div>
        <div class="text-3xl font-bold text-purple-600 dark:text-purple-400">₹{{ totals.grossRevenue.toLocaleString('en-IN') }}</div>
        <div class="text-[11px] text-slate-500">Across accepted order lines</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">In-Fulfillment / Dispatched</div>
        <div class="text-3xl font-bold text-blue-600 dark:text-blue-400">{{ totals.dispatchedOrders + totals.pendingOrders }}</div>
        <div class="text-[11px] text-slate-500">{{ totals.dispatchedOrders }} in transit • {{ totals.pendingOrders }} processing</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Cancelled / Returned</div>
        <div class="text-3xl font-bold text-rose-500">{{ totals.cancelledOrders }}</div>
        <div class="text-[11px] text-slate-500">Total non-fulfilled orders</div>
      </div>
    </div>

    <!-- Top SKUs Summary Table -->
    <div v-if="topProducts.length > 0" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden p-5 space-y-4">
      <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
        Top Performing Medicines &amp; Herbal Products
      </h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div
          v-for="p in topProducts"
          :key="p.sku"
          class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between"
        >
          <div>
            <div class="font-bold text-slate-900 dark:text-slate-100 text-xs">{{ p.name }}</div>
            <div class="text-[10px] text-slate-400 font-mono">SKU: {{ p.sku }} • {{ p.unitsSold }} units</div>
          </div>
          <div class="text-right">
            <div class="text-xs font-bold text-purple-600 dark:text-purple-400 font-mono">
              ₹{{ p.totalRevenue.toLocaleString('en-IN') }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Orders Statement Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          Order-Level Fulfillment Ledger
        </h3>
        <span class="text-xs text-slate-400">{{ orders.length }} orders recorded</span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Order #</th>
              <th class="py-3 px-3.5">Date</th>
              <th class="py-3 px-3.5">Customer Name</th>
              <th class="py-3 px-3.5">Mobile</th>
              <th class="py-3 px-3.5">City / Location</th>
              <th class="py-3 px-3.5">Products / Items</th>
              <th class="py-3 px-3.5 text-center">Payment</th>
              <th class="py-3 px-3.5 text-center">Status</th>
              <th class="py-3 px-3.5 text-right">Order Amount</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="9" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Loading sales records...
              </td>
            </tr>
            <tr v-else-if="orders.length === 0">
              <td colspan="9" class="py-12 text-center text-slate-400">
                No orders recorded in this date range.
              </td>
            </tr>
            <tr
              v-else
              v-for="o in orders"
              :key="o.id"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5 font-bold font-mono text-purple-600 whitespace-nowrap">{{ o.orderNumber }}</td>
              <td class="py-3 px-3.5 text-slate-500 whitespace-nowrap">{{ o.date }}</td>
              <td class="py-3 px-3.5 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">{{ o.customerName }}</td>
              <td class="py-3 px-3.5 font-mono text-slate-500 whitespace-nowrap">{{ o.mobile || '-' }}</td>
              <td class="py-3 px-3.5 text-slate-600 dark:text-slate-300">{{ o.city }}</td>
              <td class="py-3 px-3.5 text-slate-700 dark:text-slate-200 max-w-xs truncate" :title="o.itemsSummary">
                {{ o.itemsSummary || 'Standard Package' }}
              </td>
              <td class="py-3 px-3.5 text-center uppercase text-[10px] font-bold tracking-wider text-slate-500">
                {{ o.paymentMethod }}
              </td>
              <td class="py-3 px-3.5 text-center whitespace-nowrap">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                    o.status === 'delivered' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300' :
                    o.status === 'dispatched' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300' :
                    o.status === 'cancelled' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300' :
                    'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                  ]"
                >
                  {{ o.status }}
                </span>
              </td>
              <td class="py-3 px-3.5 text-right font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                ₹{{ o.totalAmount.toLocaleString('en-IN') }}
              </td>
            </tr>
          </tbody>
          <tfoot v-if="orders.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-slate-100">
            <tr>
              <td colspan="7" class="py-3.5 px-3.5 uppercase tracking-wider">Gross Total Sales</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.totalOrders }} Orders</td>
              <td class="py-3.5 px-3.5 text-right font-mono font-extrabold text-purple-600 whitespace-nowrap">
                ₹{{ totals.grossRevenue.toLocaleString('en-IN') }}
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
const selectedStatus = ref('all');

const presetButtons = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'custom', label: 'Custom' },
];

const orders = ref<any[]>([]);
const topProducts = ref<any[]>([]);
const totals = ref({
  totalOrders: 0,
  grossRevenue: 0,
  deliveredOrders: 0,
  dispatchedOrders: 0,
  cancelledOrders: 0,
  pendingOrders: 0,
});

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
    if (selectedStatus.value !== 'all') query.status = selectedStatus.value;

    const res = await api.get('/reports/business/product-sales', { params: query });
    orders.value = res.orders || [];
    topProducts.value = res.topProducts || [];
    totals.value = res.totals || totals.value;
  } catch (err) {
    console.error('Failed to load product sales report:', err);
  } finally {
    loading.value = false;
  }
}

function downloadCsv() {
  const headers = [
    'Order Number',
    'Date',
    'Customer Name',
    'Mobile',
    'City',
    'Items Summary',
    'Payment Method',
    'Status',
    'Order Amount (INR)',
  ];

  const exportRows = orders.value.map((o) => [
    o.orderNumber,
    o.date,
    o.customerName,
    o.mobile,
    o.city,
    o.itemsSummary,
    o.paymentMethod,
    o.status,
    o.totalAmount,
  ]);

  exportRows.push([
    'GROSS TOTAL SALES',
    '',
    '',
    '',
    '',
    '',
    '',
    `${totals.value.totalOrders} Orders`,
    totals.value.grossRevenue,
  ]);

  exportToCsv(`Samads_Elements_Product_Sales_${activePreset.value}.csv`, headers, exportRows);
}

onMounted(() => {
  selectPreset('this_month');
});
</script>

