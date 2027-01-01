<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-16">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
          <span>Online Consultation</span>
          <span class="text-xs px-2.5 py-1 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold font-mono">
            {{ totalItems }} Confirmed Orders
          </span>
        </h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          View confirmed online product orders, convert interested patients to treatment leads, or cancel orders with a reason.
        </p>
      </div>
    </div>

    <!-- Search & Status Filter Bar -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
      <div class="flex-1 relative">
        <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          v-model="searchQuery"
          @keyup.enter="fetchOrders"
          type="text"
          placeholder="Search by Order #, Customer Name, or Mobile..."
          class="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
        />
      </div>

      <select
        v-model="filterStatus"
        @change="fetchOrders"
        class="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold"
      >
        <option value="all">All Statuses</option>
        <option value="order_received">Order Received</option>
        <option value="packed">Packed</option>
        <option value="dispatched">Dispatched</option>
        <option value="delivered">Delivered</option>
        <option value="out_of_stock">Out of Stock</option>
        <option value="cancelled">Cancelled</option>
      </select>

      <button
        type="button"
        @click="fetchOrders"
        class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
      >
        Refresh
      </button>
    </div>

    <!-- Orders Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <th class="px-4 py-3">Order # &amp; Date</th>
            <th class="px-4 py-3">Customer Name</th>
            <th class="px-4 py-3">Product Details</th>
            <th class="px-4 py-3">Order Status</th>
            <th class="px-4 py-3 text-right">Options</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
          <tr v-if="loading">
            <td colspan="5" class="px-4 py-10 text-center text-slate-400">Loading confirmed online orders...</td>
          </tr>
          <tr v-else-if="orders.length === 0">
            <td colspan="5" class="px-4 py-10 text-center text-slate-400">No online orders found.</td>
          </tr>
          <tr v-for="order in orders" :key="order.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/30">
            <td class="px-4 py-3.5 whitespace-nowrap">
              <NuxtLink :to="`/online-orders/${order.id}`" class="font-bold font-mono text-teal-700 dark:text-teal-300 hover:underline">
                {{ order.orderNumber }}
              </NuxtLink>
              <div class="text-[11px] text-slate-400 mt-0.5">{{ formatDate(order.createdAt) }}</div>
            </td>

            <td class="px-4 py-3.5">
              <div class="font-bold text-slate-900 dark:text-white text-sm">{{ order.recipientName || order.customer?.name }}</div>
              <div class="text-[11px] text-slate-500 font-mono mt-0.5">{{ order.phoneNumber }}</div>
              <div v-if="order.city || order.pincode" class="text-[11px] text-slate-400 truncate max-w-[220px]">
                {{ [order.city, order.state, order.pincode ? `PIN ${order.pincode}` : ''].filter(Boolean).join(', ') }}
              </div>
            </td>

            <td class="px-4 py-3.5">
              <div class="space-y-1">
                <div v-for="item in (order.items || [])" :key="item.id" class="flex items-center gap-2">
                  <span class="font-semibold text-slate-800 dark:text-slate-200">{{ item.product?.name || 'Product' }}</span>
                  <span class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 font-mono text-[10px] font-semibold">
                    × {{ item.quantity }}
                  </span>
                  <span class="text-slate-400 font-mono">₹{{ Number(item.totalPrice || item.unitPrice * item.quantity).toLocaleString('en-IN') }}</span>
                </div>
                <div class="pt-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 font-mono">
                  Total: ₹{{ Number(order.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }) }}
                  <span class="ml-1.5 uppercase text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700">{{ order.paymentMethod }}</span>
                </div>
              </div>
            </td>

            <td class="px-4 py-3.5">
              <span :class="statusBadgeClass(order.status)" class="px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize inline-block">
                {{ formatStatus(order.status) }}
              </span>
              <div v-if="order.trackingNumber" class="text-[11px] text-indigo-600 font-mono mt-1">
                AWB: {{ order.trackingNumber }}
              </div>
              <div v-if="order.cancelReason" class="text-[11px] text-rose-600 mt-1 max-w-[200px]">
                Reason: {{ order.cancelReason }}
              </div>
            </td>

            <td class="px-4 py-3.5 text-right whitespace-nowrap">
              <div class="inline-flex items-center justify-end gap-2">
                <NuxtLink
                  :to="`/online-orders/${order.id}`"
                  class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                >
                  View Details →
                </NuxtLink>
                <button
                  type="button"
                  @click="openConvertModal(order)"
                  class="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-semibold cursor-pointer"
                >
                  Convert to Treatment Lead
                </button>
                <button
                  v-if="['order_received', 'packed', 'out_of_stock'].includes(order.status)"
                  type="button"
                  @click="openCancelModal(order)"
                  class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-semibold cursor-pointer"
                >
                  Cancel Order
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Convert to Treatment Lead Modal -->
    <div
      v-if="convertTarget"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="convertTarget = null"
    >
      <div class="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">Convert to Treatment Lead</h3>
            <p class="text-[11px] text-slate-500">For {{ convertTarget.recipientName }} (Order {{ convertTarget.orderNumber }})</p>
          </div>
          <button @click="convertTarget = null" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Department *</label>
            <select v-model="convertForm.departmentId" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.labelEn || d.name }}</option>
            </select>
          </div>
          <div v-if="branches.length > 1">
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Hospital Branch</label>
            <select v-model="convertForm.branchId" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes / Hospital Visit Interest</label>
            <textarea v-model="convertForm.notes" rows="2" placeholder="Patient interested in visiting hospital..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"></textarea>
          </div>
        </div>

        <p v-if="modalError" class="text-xs text-rose-600 font-semibold">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button @click="convertTarget = null" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">Cancel</button>
          <button @click="submitConvertToLead" :disabled="submitting" class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer">
            {{ submitting ? 'Creating Lead...' : 'Create Treatment Lead' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Cancel Order Modal -->
    <div
      v-if="cancelTarget"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="cancelTarget = null"
    >
      <div class="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">Cancel Order — {{ cancelTarget.orderNumber }}</h3>
            <p class="text-[11px] text-slate-500">Customer: {{ cancelTarget.recipientName }}</p>
          </div>
          <button @click="cancelTarget = null" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Cancellation Reason *</label>
            <textarea
              v-model="cancelReason"
              rows="3"
              placeholder="Enter reason for cancelling this order..."
              class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            ></textarea>
          </div>
        </div>

        <p v-if="modalError" class="text-xs text-rose-600 font-semibold">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button @click="cancelTarget = null" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">Close</button>
          <button @click="submitCancelOrder" :disabled="submitting" class="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer">
            {{ submitting ? 'Cancelling...' : 'Confirm Cancel' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';

const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const loading = ref(false);
const submitting = ref(false);
const orders = ref<any[]>([]);
const totalItems = ref(0);
const searchQuery = ref('');
const filterStatus = ref('all');

const branches = ref<any[]>([]);
const departments = ref<any[]>([]);
const sources = ref<any[]>([]);

const convertTarget = ref<any | null>(null);
const convertForm = ref({
  departmentId: null as number | null,
  branchId: null as number | null,
  notes: '',
});

const cancelTarget = ref<any | null>(null);
const cancelReason = ref('');
const modalError = ref('');

function authHeaders(): Record<string, string> {
  return authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {};
}

async function fetchOrders() {
  loading.value = true;
  try {
    const params: Record<string, any> = { channel: 'courier', pageSize: 50 };
    if (filterStatus.value !== 'all') params.status = filterStatus.value;
    if (searchQuery.value.trim()) params.search = searchQuery.value.trim();

    const res: any = await $fetch(`${apiBase}/orders`, {
      params,
      headers: authHeaders(),
      credentials: 'include',
    });
    orders.value = res?.orders || res?.data || [];
    totalItems.value = res?.total ?? orders.value.length;
  } catch (err) {
    console.error('Failed to load online orders:', err);
  } finally {
    loading.value = false;
  }
}

async function fetchMeta() {
  try {
    const [bRes, pRes]: any[] = await Promise.all([
      $fetch(`${apiBase}/branches`, { headers: authHeaders(), credentials: 'include' }).catch(() => ({})),
      $fetch(`${apiBase}/picklists`, { headers: authHeaders(), credentials: 'include' }).catch(() => ({})),
    ]);
    branches.value = bRes?.branches || bRes?.data || (Array.isArray(bRes) ? bRes : []);
    departments.value = pRes?.departments || [];
    sources.value = pRes?.sources || [];
  } catch {}
}

function openConvertModal(order: any) {
  modalError.value = '';
  convertTarget.value = order;
  convertForm.value = {
    departmentId: departments.value[0]?.id || null,
    branchId: order.branchId || branches.value[0]?.id || null,
    notes: `Interested in hospital visit (from Online Order ${order.orderNumber})`,
  };
}

async function submitConvertToLead() {
  if (!convertTarget.value) return;
  if (!convertForm.value.departmentId) {
    modalError.value = 'Please select a department.';
    return;
  }
  submitting.value = true;
  modalError.value = '';
  try {
    const created: any = await $fetch(`${apiBase}/leads`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: {
        leadType: 'treatment',
        name: convertTarget.value.recipientName || convertTarget.value.customer?.name || 'Patient',
        mobile: convertTarget.value.phoneNumber,
        branchId: convertForm.value.branchId || undefined,
        departmentId: convertForm.value.departmentId,
        sourceId: sources.value[0]?.id || undefined,
        notes: convertForm.value.notes.trim() || undefined,
        overrideDuplicate: true,
        overrideReason: `Converted from Online Order ${convertTarget.value.orderNumber}`,
      },
    });
    convertTarget.value = null;
    alert(`Treatment Lead #${created?.id || ''} created successfully!`);
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Failed to create treatment lead';
  } finally {
    submitting.value = false;
  }
}

function openCancelModal(order: any) {
  modalError.value = '';
  cancelReason.value = '';
  cancelTarget.value = order;
}

async function submitCancelOrder() {
  if (!cancelTarget.value) return;
  if (!cancelReason.value.trim()) {
    modalError.value = 'Cancellation reason is required.';
    return;
  }
  submitting.value = true;
  modalError.value = '';
  try {
    await $fetch(`${apiBase}/orders/${cancelTarget.value.id}/cancel`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: { reason: cancelReason.value.trim() },
    });
    cancelTarget.value = null;
    await fetchOrders();
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Failed to cancel order';
  } finally {
    submitting.value = false;
  }
}

function formatDate(d: string) {
  return d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
}

function formatStatus(s: string) {
  return String(s || '').replace(/_/g, ' ');
}

function statusBadgeClass(s: string) {
  if (s === 'delivered') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
  if (s === 'dispatched') return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300';
  if (s === 'packed') return 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300';
  if (s === 'cancelled' || s === 'out_of_stock') return 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300';
  return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
}

onMounted(async () => {
  await Promise.all([fetchMeta(), fetchOrders()]);
});
</script>
