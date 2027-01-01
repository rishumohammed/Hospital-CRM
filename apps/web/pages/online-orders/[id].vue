<template>
  <div class="space-y-6 max-w-6xl mx-auto pb-16">
    <!-- Top Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/online-orders"
          class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 flex items-center gap-1"
        >
          <span>←</span><span>Online Consultation</span>
        </NuxtLink>
        <div>
          <h1 class="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <span class="font-mono text-teal-700 dark:text-teal-300">{{ order?.orderNumber || 'Loading...' }}</span>
            <span v-if="order" :class="statusBadgeClass(order.status)" class="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize">
              {{ formatStatus(order.status) }}
            </span>
          </h1>
          <p v-if="order" class="text-xs text-slate-500 mt-0.5">
            Ordered on {{ formatDate(order.createdAt) }}
            <span v-if="order.leadId"> • Linked Lead #{{ order.leadId }}</span>
          </p>
        </div>
      </div>

      <div v-if="order" class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="openPlaceOrderModal"
          class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
        >
          + Place Another Order
        </button>
        <button
          type="button"
          @click="showBookModal = true"
          class="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
        >
          Book Appointment
        </button>
        <button
          type="button"
          @click="openConvertModal"
          class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
        >
          Convert to Treatment Lead
        </button>
        <button
          v-if="['order_received', 'packed', 'out_of_stock'].includes(order.status)"
          type="button"
          @click="openCancelModal"
          class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
        >
          Cancel Order
        </button>
      </div>
    </div>

    <div v-if="loading" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center text-xs text-slate-400">
      Loading order details...
    </div>

    <div v-else-if="order" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left 2 Columns: Product Details + Log Entry & Timeline -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Product Details -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
            <h2 class="text-sm font-bold text-slate-900 dark:text-white">Product Details</h2>
            <span class="text-xs font-mono text-slate-500">{{ order.items?.length || 0 }} Item(s)</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] uppercase tracking-wider text-slate-500">
                  <th class="px-4 py-2.5">Product</th>
                  <th class="px-4 py-2.5 text-center">Qty</th>
                  <th class="px-4 py-2.5 text-right">Unit Price</th>
                  <th class="px-4 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
                <tr v-for="item in (order.items || [])" :key="item.id">
                  <td class="px-4 py-3">
                    <div class="font-semibold text-slate-900 dark:text-white">{{ item.product?.name || 'Product' }}</div>
                    <div v-if="item.product?.sku" class="text-[11px] text-slate-400 font-mono">SKU: {{ item.product.sku }}</div>
                  </td>
                  <td class="px-4 py-3 text-center font-mono font-semibold">{{ item.quantity }}</td>
                  <td class="px-4 py-3 text-right font-mono">₹{{ fmt(item.unitPrice) }}</td>
                  <td class="px-4 py-3 text-right font-mono font-bold">₹{{ fmt(item.totalPrice || Number(item.unitPrice) * Number(item.quantity)) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="px-5 py-3.5 bg-slate-50/60 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-700 flex flex-wrap justify-end gap-6 text-xs">
            <div>Subtotal: <strong class="font-mono">₹{{ fmt(order.subtotal) }}</strong></div>
            <div v-if="Number(order.shippingCharge) > 0">Shipping: <strong class="font-mono">₹{{ fmt(order.shippingCharge) }}</strong></div>
            <div v-if="Number(order.totalTax) > 0">GST: <strong class="font-mono">₹{{ fmt(order.totalTax) }}</strong></div>
            <div class="text-sm font-bold text-teal-700 dark:text-teal-300">Grand Total: <span class="font-mono">₹{{ fmt(order.totalAmount) }}</span></div>
          </div>
        </div>

        <!-- Consultation Log Entry & Timeline -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold text-slate-900 dark:text-white">Consultation &amp; Follow-Up Log Entry</h2>
            <span v-if="order.leadId" class="text-[11px] font-mono text-slate-400">Lead #{{ order.leadId }}</span>
          </div>

          <div v-if="!order.leadId" class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            This order is not linked to a lead yet. Click <strong>Convert to Treatment Lead</strong> or <strong>Book Appointment</strong> above, or add a note below to auto-link and log.
          </div>

          <form @submit.prevent="submitLogEntry" class="space-y-2.5">
            <textarea
              v-model="logNote"
              rows="3"
              placeholder="Enter online consultation notes, patient symptoms, or follow-up details..."
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
            ></textarea>
            <div class="flex items-center justify-between">
              <span v-if="logError" class="text-xs text-rose-600 font-semibold">{{ logError }}</span>
              <span v-else class="text-[11px] text-slate-400">Saved to patient interaction timeline</span>
              <button
                type="submit"
                :disabled="savingLog || !logNote.trim()"
                class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                {{ savingLog ? 'Saving...' : 'Save Log Entry' }}
              </button>
            </div>
          </form>

          <div class="pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2.5">
            <div class="text-xs font-semibold text-slate-600 dark:text-slate-300">Activity Timeline ({{ timeline.length }})</div>
            <div v-if="timeline.length === 0" class="text-xs text-slate-400 py-3">No log entries recorded yet.</div>
            <div v-else class="space-y-2 max-h-80 overflow-y-auto pr-1">
              <div
                v-for="entry in timeline"
                :key="entry.id"
                class="p-3 rounded-xl border border-slate-100 dark:border-slate-700/60 bg-slate-50/70 dark:bg-slate-900/40 text-xs space-y-1"
              >
                <div class="flex items-center justify-between text-[11px] text-slate-400">
                  <span class="font-semibold text-slate-700 dark:text-slate-300 capitalize">{{ String(entry.type || 'note').replace(/_/g, ' ') }}</span>
                  <span>{{ formatDate(entry.occurredAt || entry.createdAt) }}</span>
                </div>
                <p class="text-slate-800 dark:text-slate-200 whitespace-pre-line">{{ entry.note }}</p>
                <div v-if="entry.user?.name" class="text-[10px] text-slate-400">By {{ entry.user.name }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: Customer & Status Info -->
      <div class="space-y-6">
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 space-y-3 text-xs">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Customer Details</h3>
          <div>
            <div class="text-sm font-bold text-slate-900 dark:text-white">{{ order.recipientName || order.customer?.name }}</div>
            <div class="font-mono text-slate-600 dark:text-slate-300 mt-1">{{ order.phoneNumber }}</div>
            <div v-if="order.secondaryPhone" class="font-mono text-slate-400">{{ order.secondaryPhone }}</div>
          </div>
          <div class="pt-2 border-t border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300">
            <div class="font-semibold text-slate-500 text-[11px] mb-0.5">Address</div>
            <div>{{ order.shippingAddress }}</div>
            <div>{{ [order.city, order.state, order.pincode ? `PIN ${order.pincode}` : ''].filter(Boolean).join(', ') }}</div>
          </div>
          <div v-if="order.customerNotes" class="pt-2 border-t border-slate-100 dark:border-slate-700">
            <div class="font-semibold text-slate-500 text-[11px] mb-0.5">Order Notes</div>
            <div class="italic text-slate-600 dark:text-slate-300">{{ order.customerNotes }}</div>
          </div>
          <div v-if="order.trackingNumber" class="pt-2 border-t border-slate-100 dark:border-slate-700">
            <div class="font-semibold text-slate-500 text-[11px] mb-0.5">Shipment</div>
            <div class="font-semibold">{{ order.courierName || 'Courier' }}</div>
            <div class="font-mono text-indigo-600">AWB: {{ order.trackingNumber }}</div>
          </div>
          <div v-if="order.cancelReason" class="pt-2 border-t border-slate-100 dark:border-slate-700 text-rose-600">
            <div class="font-semibold text-[11px] mb-0.5">Cancellation Reason</div>
            <div>{{ order.cancelReason }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Convert to Treatment Lead Modal -->
    <div
      v-if="showConvertModal"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="showConvertModal = false"
    >
      <div class="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Convert to Treatment Lead</h3>
          <button @click="showConvertModal = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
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
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <textarea v-model="convertForm.notes" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"></textarea>
          </div>
        </div>
        <p v-if="modalError" class="text-xs text-rose-600 font-semibold">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button @click="showConvertModal = false" class="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button @click="submitConvertToLead" :disabled="submitting" class="px-4 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-semibold cursor-pointer">
            {{ submitting ? 'Creating...' : 'Create Treatment Lead' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Cancel Order Modal -->
    <div
      v-if="showCancelModal"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="showCancelModal = false"
    >
      <div class="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Cancel Order — {{ order?.orderNumber }}</h3>
          <button @click="showCancelModal = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>
        <div class="space-y-3 text-xs">
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Cancellation Reason *</label>
          <textarea v-model="cancelReason" rows="3" placeholder="Enter reason..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"></textarea>
        </div>
        <p v-if="modalError" class="text-xs text-rose-600 font-semibold">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button @click="showCancelModal = false" class="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold">Close</button>
          <button @click="submitCancelOrder" :disabled="submitting" class="px-4 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer">
            {{ submitting ? 'Cancelling...' : 'Confirm Cancel' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Book Appointment Modal -->
    <BookAppointmentModal
      :is-open="showBookModal"
      :lead="order?.lead"
      :order-id="order?.id"
      @close="showBookModal = false"
      @booked="onAppointmentBooked"
    />

    <!-- Place Another Order Modal -->
    <div
      v-if="showPlaceOrderModal"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="showPlaceOrderModal = false"
    >
      <div class="w-full max-w-2xl bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">Place Another Order — {{ order?.recipientName }}</h3>
            <p class="text-[11px] text-slate-500">Customer address and details are pre-filled from Order {{ order?.orderNumber }}.</p>
          </div>
          <button @click="showPlaceOrderModal = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-semibold text-slate-700 dark:text-slate-300">Products *</span>
            <button type="button" @click="addNewOrderItem" class="text-indigo-600 font-semibold hover:underline cursor-pointer">+ Add Product</button>
          </div>

          <div v-for="(row, idx) in newOrderForm.items" :key="idx" class="grid grid-cols-12 gap-2 items-center">
            <div class="col-span-6">
              <select v-model="row.productId" @change="onNewOrderProductPick(row)" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option :value="null">-- Select Product --</option>
                <option v-for="p in availableProducts" :key="p.id" :value="p.id">
                  {{ p.name }} (₹{{ Number(p.mrp || p.price || 0) }})
                </option>
              </select>
            </div>
            <div class="col-span-2">
              <input v-model.number="row.quantity" type="number" min="1" placeholder="Qty" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            </div>
            <div class="col-span-3">
              <input v-model.number="row.unitPrice" type="number" min="0" step="0.01" placeholder="Price" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            </div>
            <div class="col-span-1 text-right">
              <button v-if="newOrderForm.items.length > 1" type="button" @click="newOrderForm.items.splice(idx, 1)" class="text-rose-500 font-bold text-sm cursor-pointer">×</button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Method</label>
              <select v-model="newOrderForm.paymentMethod" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option value="cod">COD</option>
                <option value="prepaid">Prepaid</option>
                <option value="upi">UPI</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Shipping Charge (₹)</label>
              <input v-model.number="newOrderForm.shippingCharge" type="number" min="0" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Discount (₹)</label>
              <input v-model.number="newOrderForm.discount" type="number" min="0" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="newOrderForm.customerNotes" type="text" placeholder="Optional order notes..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="modalError" class="text-xs text-rose-600 font-semibold">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button @click="showPlaceOrderModal = false" class="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button @click="submitPlaceOrder" :disabled="submitting" class="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer">
            {{ submitting ? 'Placing Order...' : 'Confirm & Place Order' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '~/stores/auth';
import BookAppointmentModal from '~/components/lead/BookAppointmentModal.vue';

const route = useRoute();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const orderId = Number(route.params.id);
const loading = ref(true);
const submitting = ref(false);
const order = ref<any | null>(null);
const timeline = ref<any[]>([]);

const logNote = ref('');
const savingLog = ref(false);
const logError = ref('');

const branches = ref<any[]>([]);
const departments = ref<any[]>([]);
const sources = ref<any[]>([]);

const showConvertModal = ref(false);
const convertForm = ref({ departmentId: null as number | null, branchId: null as number | null, notes: '' });
const showCancelModal = ref(false);
const cancelReason = ref('');
const showBookModal = ref(false);
const showPlaceOrderModal = ref(false);
const availableProducts = ref<any[]>([]);
const newOrderForm = ref({
  paymentMethod: 'cod',
  shippingCharge: 0,
  discount: 0,
  customerNotes: '',
  items: [{ productId: null as number | null, quantity: 1, unitPrice: 0 }],
});
const modalError = ref('');

function authHeaders(): Record<string, string> {
  return authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {};
}

const fmt = (v: any) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function fetchOrder() {
  loading.value = true;
  try {
    const res: any = await $fetch(`${apiBase}/orders/${orderId}`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    order.value = res?.order || res;
    if (order.value?.leadId) {
      await fetchTimeline(order.value.leadId);
    }
  } catch (err) {
    console.error('Failed to load order:', err);
  } finally {
    loading.value = false;
  }
}

async function fetchTimeline(leadId: number) {
  try {
    const res: any = await $fetch(`${apiBase}/interactions/timeline?leadId=${leadId}`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    timeline.value = res?.timeline || res?.data || (Array.isArray(res) ? res : []);
  } catch {
    timeline.value = [];
  }
}

async function fetchMeta() {
  try {
    const [bRes, pRes, prodRes]: any[] = await Promise.all([
      $fetch(`${apiBase}/branches`, { headers: authHeaders(), credentials: 'include' }).catch(() => ({})),
      $fetch(`${apiBase}/picklists`, { headers: authHeaders(), credentials: 'include' }).catch(() => ({})),
      $fetch(`${apiBase}/products?pageSize=1000`, { headers: authHeaders(), credentials: 'include' }).catch(() => ({})),
    ]);
    branches.value = bRes?.branches || bRes?.data || (Array.isArray(bRes) ? bRes : []);
    departments.value = pRes?.departments || [];
    sources.value = pRes?.sources || [];
    availableProducts.value = prodRes?.products || (Array.isArray(prodRes) ? prodRes : []);
  } catch {}
}

function openPlaceOrderModal() {
  modalError.value = '';
  newOrderForm.value = {
    paymentMethod: 'cod',
    shippingCharge: 0,
    discount: 0,
    customerNotes: '',
    items: [{ productId: null, quantity: 1, unitPrice: 0 }],
  };
  showPlaceOrderModal.value = true;
}

function addNewOrderItem() {
  newOrderForm.value.items.push({ productId: null, quantity: 1, unitPrice: 0 });
}

function onNewOrderProductPick(row: any) {
  const found = availableProducts.value.find((p) => p.id === row.productId);
  if (found) row.unitPrice = Number(found.mrp || found.price || 0);
}

async function submitPlaceOrder() {
  if (!order.value) return;
  const validItems = newOrderForm.value.items.filter((i) => i.productId && Number(i.quantity) > 0);
  if (validItems.length === 0) {
    modalError.value = 'Please select at least one product.';
    return;
  }
  submitting.value = true;
  modalError.value = '';
  try {
    const res: any = await $fetch(`${apiBase}/orders`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: {
        customerId: order.value.customerId || undefined,
        leadId: order.value.leadId || undefined,
        recipientName: order.value.recipientName || order.value.customer?.name || 'Customer',
        phoneNumber: order.value.phoneNumber,
        secondaryPhone: order.value.secondaryPhone || undefined,
        shippingAddress: order.value.shippingAddress || 'Address on file',
        city: order.value.city || undefined,
        state: order.value.state || undefined,
        pincode: order.value.pincode || undefined,
        branchId: order.value.branchId || undefined,
        orderChannel: 'courier',
        paymentMethod: newOrderForm.value.paymentMethod,
        shippingCharge: Number(newOrderForm.value.shippingCharge || 0),
        discount: Number(newOrderForm.value.discount || 0),
        customerNotes: newOrderForm.value.customerNotes.trim() || undefined,
        items: validItems.map((i) => ({
          productId: Number(i.productId),
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice || 0),
        })),
      },
    });
    showPlaceOrderModal.value = false;
    if (res?.order?.id) {
      await navigateTo(`/online-orders/${res.order.id}`);
    } else {
      await fetchOrder();
    }
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Failed to place order';
  } finally {
    submitting.value = false;
  }
}

async function submitLogEntry() {
  if (!order.value || !logNote.value.trim()) return;
  savingLog.value = true;
  logError.value = '';
  try {
    let targetLeadId = order.value.leadId;
    if (!targetLeadId) {
      const created: any = await $fetch(`${apiBase}/leads`, {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: {
          leadType: 'treatment',
          name: order.value.recipientName || order.value.customer?.name || 'Patient',
          mobile: order.value.phoneNumber,
          branchId: order.value.branchId || branches.value[0]?.id || undefined,
          departmentId: departments.value[0]?.id || undefined,
          sourceId: sources.value[0]?.id || undefined,
          overrideDuplicate: true,
          overrideReason: `Auto-linked from Online Consultation Order ${order.value.orderNumber}`,
        },
      });
      targetLeadId = created?.id;
    }
    if (!targetLeadId) throw new Error('Could not resolve lead for log entry');

    await $fetch(`${apiBase}/interactions/note`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: { leadId: targetLeadId, note: logNote.value.trim() },
    });
    logNote.value = '';
    await fetchTimeline(targetLeadId);
  } catch (err: any) {
    logError.value = err?.data?.error?.message || err?.message || 'Failed to save log entry';
  } finally {
    savingLog.value = false;
  }
}

function openConvertModal() {
  if (!order.value) return;
  modalError.value = '';
  convertForm.value = {
    departmentId: departments.value[0]?.id || null,
    branchId: order.value.branchId || branches.value[0]?.id || null,
    notes: `Interested in hospital visit (from Online Order ${order.value.orderNumber})`,
  };
  showConvertModal.value = true;
}

async function submitConvertToLead() {
  if (!order.value || !convertForm.value.departmentId) {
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
        name: order.value.recipientName || order.value.customer?.name || 'Patient',
        mobile: order.value.phoneNumber,
        branchId: convertForm.value.branchId || undefined,
        departmentId: convertForm.value.departmentId,
        sourceId: sources.value[0]?.id || undefined,
        notes: convertForm.value.notes.trim() || undefined,
        overrideDuplicate: true,
        overrideReason: `Converted from Online Order ${order.value.orderNumber}`,
      },
    });
    showConvertModal.value = false;
    alert(`Treatment Lead #${created?.id || ''} created successfully!`);
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Failed to create treatment lead';
  } finally {
    submitting.value = false;
  }
}

function openCancelModal() {
  modalError.value = '';
  cancelReason.value = '';
  showCancelModal.value = true;
}

async function submitCancelOrder() {
  if (!order.value || !cancelReason.value.trim()) {
    modalError.value = 'Cancellation reason is required.';
    return;
  }
  submitting.value = true;
  modalError.value = '';
  try {
    await $fetch(`${apiBase}/orders/${order.value.id}/cancel`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: { reason: cancelReason.value.trim() },
    });
    showCancelModal.value = false;
    await fetchOrder();
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Failed to cancel order';
  } finally {
    submitting.value = false;
  }
}

async function onAppointmentBooked() {
  showBookModal.value = false;
  await fetchOrder();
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
  await Promise.all([fetchMeta(), fetchOrder()]);
});
</script>

