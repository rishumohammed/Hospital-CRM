<template>
  <div>
    <!-- 1. Cancel Order Modal (Pre-Dispatch Only) -->
    <div
      v-if="showCancelModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4 shadow-xl">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">
            Cancel Order — {{ activeOrder?.orderNumber }}
          </h3>
          <button type="button" @click="showCancelModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>

        <div
          v-if="isOrderPaid(activeOrder)"
          class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300"
        >
          This order has a recorded payment. Cancelling will restore product stock and move the order to
          <strong>Refund Pending</strong> until finance completes the refund.
        </div>
        <p v-else class="text-xs text-slate-500">
          Cancelling will restore product stock back to inventory and void any unpaid invoice.
        </p>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="preset in ['Customer Requested', 'Duplicate Order', 'Wrong Item Ordered', 'Delivery Delay']"
            :key="preset"
            type="button"
            @click="cancelReason = preset"
            class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {{ preset }}
          </button>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Cancellation Reason <span class="text-rose-500">*</span>
          </label>
          <textarea
            v-model="cancelReason"
            rows="3"
            placeholder="Enter reason for cancelling..."
            class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
          ></textarea>
        </div>

        <div v-if="errorMsg" class="text-xs font-semibold text-rose-600">{{ errorMsg }}</div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            @click="showCancelModal = false"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            :disabled="submitting || !cancelReason.trim()"
            @click="submitCancel"
            class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            {{ submitting ? 'Cancelling...' : 'Confirm Cancellation' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 2. Mark Order Returned (Undelivered / RTO) Modal -->
    <div
      v-if="showReturnModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4 shadow-xl">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">
            Mark Order Returned (RTO) — {{ activeOrder?.orderNumber }}
          </h3>
          <button type="button" @click="showReturnModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>

        <p class="text-xs text-slate-500">
          Use this when a dispatched parcel is marked RTO / undelivered. Product stock will be restored once you confirm the parcel has physically reached back.
          <span v-if="isOrderPaid(activeOrder)" class="text-amber-600 font-semibold">
            Since payment was received, Refund Pending will also be flagged.
          </span>
        </p>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="preset in ['Customer Unavailable', 'Wrong / Incomplete Address', 'Refused Delivery / COD Declined', 'Damaged in Transit']"
            :key="preset"
            type="button"
            @click="returnReason = preset"
            class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {{ preset }}
          </button>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Return Reason <span class="text-rose-500">*</span>
          </label>
          <textarea
            v-model="returnReason"
            rows="3"
            placeholder="Reason parcel came back undelivered..."
            class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
          ></textarea>
        </div>

        <div v-if="errorMsg" class="text-xs font-semibold text-rose-600">{{ errorMsg }}</div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            @click="showReturnModal = false"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="submitting || !returnReason.trim()"
            @click="submitReturn"
            class="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            {{ submitting ? 'Saving...' : 'Mark as Returned' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 3. Complete Refund Modal -->
    <div
      v-if="showRefundModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4 shadow-xl">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">
            Complete Refund — {{ activeOrder?.orderNumber }}
          </h3>
          <button type="button" @click="showRefundModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>

        <p class="text-xs text-slate-500">
          Recording this refund will mark payment as <strong>Refund Completed</strong>
          <span v-if="activeOrder?.status === 'refund_pending'"> and move the order status to <strong>Cancelled</strong></span>.
        </p>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Refund Amount (₹)</label>
            <input
              v-model.number="refundForm.refundAmount"
              type="number"
              step="0.01"
              min="0"
              class="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Refund Method</label>
            <select
              v-model="refundForm.paymentMethod"
              class="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="cheque">Cheque</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">UTR / Reference #</label>
          <input
            v-model="refundForm.referenceNumber"
            type="text"
            placeholder="Optional refund transaction reference"
            class="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Notes</label>
          <textarea
            v-model="refundForm.notes"
            rows="2"
            placeholder="Optional refund remarks..."
            class="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          ></textarea>
        </div>

        <div v-if="errorMsg" class="text-xs font-semibold text-rose-600">{{ errorMsg }}</div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            @click="showRefundModal = false"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="submitting"
            @click="submitRefund"
            class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            {{ submitting ? 'Processing...' : 'Confirm Refund Completed' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 4. Change Products & Adjust Price Variation Modal -->
    <div
      v-if="showExchangeModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">
              Change Products &amp; Adjust Price — {{ activeOrder?.orderNumber }}
            </h3>
            <p class="text-xs text-slate-500">
              Replaces order items, updates stock automatically, and moves the order back to Order Received for packing.
            </p>
          </div>
          <button type="button" @click="showExchangeModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>

        <!-- Product Search & Add -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Add Replacement Product</label>
          <input
            v-model="productSearch"
            type="text"
            placeholder="Search product by name or SKU..."
            class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <div
            v-if="productSearch.trim()"
            class="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800"
          >
            <div v-if="filteredCatalog.length === 0" class="p-3 text-xs text-slate-400 text-center">No matching products</div>
            <button
              v-for="p in filteredCatalog"
              :key="p.id"
              type="button"
              @click="addExchangeItem(p)"
              class="w-full px-3 py-2 text-left text-xs hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer"
            >
              <span>
                <strong class="text-slate-800 dark:text-slate-100">{{ p.name }}</strong>
                <span class="text-slate-400 font-mono ml-1.5">({{ p.sku }})</span>
              </span>
              <span class="font-mono font-semibold text-teal-600">₹{{ Number(p.price || 0).toFixed(2) }}</span>
            </button>
          </div>
        </div>

        <!-- Selected Replacement Items -->
        <div class="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-50 dark:bg-slate-900 text-[10px] uppercase text-slate-400">
              <tr>
                <th class="py-2 px-3">Product</th>
                <th class="py-2 px-3 text-right">Unit Price</th>
                <th class="py-2 px-3 text-center">Qty</th>
                <th class="py-2 px-3 text-right">Line Total</th>
                <th class="py-2 px-3 text-right"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
              <tr v-if="exchangeItems.length === 0">
                <td colspan="5" class="py-4 text-center text-slate-400">No items selected</td>
              </tr>
              <tr v-for="item in exchangeItems" :key="item.productId">
                <td class="py-2 px-3 font-semibold text-slate-800 dark:text-slate-100">
                  {{ item.name }}
                  <div class="text-[10px] text-slate-400 font-mono">{{ item.sku }}</div>
                </td>
                <td class="py-2 px-3 text-right font-mono">₹{{ item.unitPrice.toFixed(2) }}</td>
                <td class="py-2 px-3 text-center">
                  <div class="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                    <button type="button" @click="item.quantity = Math.max(1, item.quantity - 1)" class="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 cursor-pointer">-</button>
                    <input v-model.number="item.quantity" type="number" min="1" class="w-10 text-center text-xs bg-white dark:bg-slate-900 py-0.5" />
                    <button type="button" @click="item.quantity++" class="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 cursor-pointer">+</button>
                  </div>
                </td>
                <td class="py-2 px-3 text-right font-mono font-bold">₹{{ (item.unitPrice * item.quantity).toFixed(2) }}</td>
                <td class="py-2 px-3 text-right">
                  <button type="button" @click="removeExchangeItem(item.productId)" class="text-rose-500 hover:text-rose-700 font-bold cursor-pointer">✕</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Price Variation Adjustment -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Price Adjustment (₹) <span class="text-[10px] text-slate-400 font-normal">(- for discount, + for extra)</span>
            </label>
            <input
              v-model.number="exchangeAdjustment"
              type="number"
              step="0.01"
              class="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Adjustment Note</label>
            <input
              v-model="exchangeAdjustmentNote"
              type="text"
              placeholder="e.g. Price difference waived / extra charge"
              class="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <!-- Price Variation Summary -->
        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
          <div class="flex justify-between text-slate-500">
            <span>Previous Order Total:</span>
            <span class="font-mono">₹{{ Number(activeOrder?.totalAmount || 0).toFixed(2) }}</span>
          </div>
          <div class="flex justify-between font-bold text-slate-900 dark:text-slate-100">
            <span>New Order Total:</span>
            <span class="font-mono">₹{{ exchangeNewTotal.toFixed(2) }}</span>
          </div>
          <div class="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-1.5 font-bold">
            <span>Price Variation:</span>
            <span :class="exchangeDiff > 0 ? 'text-amber-600' : exchangeDiff < 0 ? 'text-emerald-600' : 'text-slate-600'" class="font-mono">
              {{ exchangeDiff >= 0 ? '+' : '' }}₹{{ exchangeDiff.toFixed(2) }}
            </span>
          </div>
        </div>

        <div v-if="errorMsg" class="text-xs font-semibold text-rose-600">{{ errorMsg }}</div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            @click="showExchangeModal = false"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="submitting || exchangeItems.length === 0"
            @click="submitExchange"
            class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            {{ submitting ? 'Updating Order...' : 'Save & Place Replacement Order' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 5. Confirm Returned Order Reached Back Modal -->
    <div
      v-if="showReturnReceivedModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4 shadow-xl">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">
            Confirm Return Received — {{ activeOrder?.orderNumber }}
          </h3>
          <button type="button" @click="showReturnReceivedModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>

        <p class="text-xs text-slate-500">
          Confirm that the returned parcel has physically reached back to the clinic/warehouse and record its condition.
        </p>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Parcel Condition <span class="text-rose-500">*</span>
          </label>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="opt in [
                { value: 'good', label: 'Good / Intact', activeClass: 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' },
                { value: 'partial', label: 'Partial', activeClass: 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' },
                { value: 'damaged', label: 'Damaged', activeClass: 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' },
              ]"
              :key="opt.value"
              type="button"
              @click="setReturnCondition(opt.value as 'good' | 'damaged' | 'partial')"
              :class="[
                'px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer text-center',
                returnCondition === opt.value
                  ? opt.activeClass
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/40'
              ]"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>

        <label
          v-if="!activeOrder?.stockRestored"
          class="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 cursor-pointer"
        >
          <input
            v-model="returnRestoreStock"
            type="checkbox"
            class="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          <div class="text-xs">
            <div class="font-semibold text-slate-800 dark:text-slate-200">Restore product stock to inventory</div>
            <div class="text-[11px] text-slate-500">
              Auto-checked for Good condition; uncheck if items are damaged and cannot be resold.
            </div>
          </div>
        </label>
        <div
          v-else
          class="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-700 dark:text-emerald-300 font-medium"
        >
          ✓ Stock was already restored for this order.
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Receipt Notes <span class="text-[10px] text-slate-400 font-normal">(optional)</span>
          </label>
          <textarea
            v-model="returnReceivedNotes"
            rows="2"
            placeholder="e.g. Received via Delhivery RTO, seal intact..."
            class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          ></textarea>
        </div>

        <div v-if="errorMsg" class="text-xs font-semibold text-rose-600">{{ errorMsg }}</div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            @click="showReturnReceivedModal = false"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="submitting"
            @click="submitReturnReceived"
            class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            {{ submitting ? 'Confirming...' : 'Confirm Return Received' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useAuthStore } from '../../stores/auth';

const emit = defineEmits<{ (e: 'updated'): void }>();

const authStore = useAuthStore();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase;

const activeOrder = ref<any>(null);
const submitting = ref(false);
const errorMsg = ref('');

const showCancelModal = ref(false);
const cancelReason = ref('');

const showReturnModal = ref(false);
const returnReason = ref('');

const showRefundModal = ref(false);
const refundForm = ref({
  refundAmount: 0,
  paymentMethod: 'upi',
  referenceNumber: '',
  notes: '',
});

const showExchangeModal = ref(false);
const catalogProducts = ref<any[]>([]);
const productSearch = ref('');
const exchangeItems = ref<Array<{ productId: number; name: string; sku: string; unitPrice: number; quantity: number }>>([]);
const exchangeAdjustment = ref(0);
const exchangeAdjustmentNote = ref('');

const showReturnReceivedModal = ref(false);
const returnCondition = ref<'good' | 'damaged' | 'partial'>('good');
const returnRestoreStock = ref(true);
const returnReceivedNotes = ref('');

const getHeaders = (): Record<string, string> => {
  const token =
    authStore.token ||
    authStore.accessToken ||
    (typeof window !== 'undefined' ? localStorage.getItem('hospital_crm_token') : null);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

const isOrderPaid = (order: any) => {
  if (!order) return false;
  if (order.paymentStatus === 'paid') return true;
  return (order.invoices || []).some((inv: any) => Number(inv.paidAmount || 0) > 0);
};

const filteredCatalog = computed(() => {
  const q = productSearch.value.trim().toLowerCase();
  if (!q) return [];
  return catalogProducts.value
    .filter((p) => `${p.name || ''} ${p.sku || ''}`.toLowerCase().includes(q))
    .slice(0, 12);
});

const exchangeNewTotal = computed(() => {
  const itemsSum = exchangeItems.value.reduce((s, i) => s + Number(i.unitPrice || 0) * Number(i.quantity || 1), 0);
  const shipping = Number(activeOrder.value?.shippingCharge || 0);
  return Math.max(0, itemsSum + shipping + Number(exchangeAdjustment.value || 0));
});

const exchangeDiff = computed(() => {
  return exchangeNewTotal.value - Number(activeOrder.value?.totalAmount || 0);
});

const openCancel = (order: any) => {
  activeOrder.value = order;
  cancelReason.value = '';
  errorMsg.value = '';
  showCancelModal.value = true;
};

const openReturn = (order: any) => {
  activeOrder.value = order;
  returnReason.value = '';
  errorMsg.value = '';
  showReturnModal.value = true;
};

const setReturnCondition = (condition: 'good' | 'damaged' | 'partial') => {
  returnCondition.value = condition;
  returnRestoreStock.value = condition === 'good';
};

const openReturnReceived = (order: any) => {
  activeOrder.value = order;
  returnCondition.value = 'good';
  returnRestoreStock.value = !order?.stockRestored;
  returnReceivedNotes.value = '';
  errorMsg.value = '';
  showReturnReceivedModal.value = true;
};

const openRefund = (order: any) => {
  activeOrder.value = order;
  errorMsg.value = '';
  const invPaid = (order.invoices || []).reduce((s: number, inv: any) => s + Number(inv.paidAmount || 0), 0);
  refundForm.value = {
    refundAmount: invPaid > 0 ? invPaid : Number(order.totalAmount || 0),
    paymentMethod: order.paymentMethod === 'cash' ? 'cash' : 'upi',
    referenceNumber: '',
    notes: '',
  };
  showRefundModal.value = true;
};

const openExchange = async (order: any) => {
  activeOrder.value = order;
  errorMsg.value = '';
  productSearch.value = '';
  exchangeAdjustment.value = 0;
  exchangeAdjustmentNote.value = '';
  exchangeItems.value = (order.items || []).map((it: any) => ({
    productId: it.productId,
    name: it.product?.name || `Product #${it.productId}`,
    sku: it.product?.sku || '',
    unitPrice: Number(it.unitPrice || it.product?.price || 0),
    quantity: Number(it.quantity || 1),
  }));
  showExchangeModal.value = true;

  if (catalogProducts.value.length === 0) {
    try {
      const res = await $fetch<any>(`${apiBase}/products?pageSize=1000`, {
        headers: getHeaders(),
        credentials: 'include',
      });
      catalogProducts.value = Array.isArray(res) ? res : res?.products || [];
    } catch {
      // ignore
    }
  }
};

const addExchangeItem = (p: any) => {
  const existing = exchangeItems.value.find((i) => i.productId === p.id);
  if (existing) {
    existing.quantity++;
  } else {
    exchangeItems.value.push({
      productId: p.id,
      name: p.name,
      sku: p.sku || '',
      unitPrice: Number(p.price || 0),
      quantity: 1,
    });
  }
  productSearch.value = '';
};

const removeExchangeItem = (productId: number) => {
  exchangeItems.value = exchangeItems.value.filter((i) => i.productId !== productId);
};

const submitCancel = async () => {
  if (!activeOrder.value) return;
  submitting.value = true;
  errorMsg.value = '';
  try {
    await $fetch(`${apiBase}/orders/${activeOrder.value.id}/cancel`, {
      method: 'PATCH',
      headers: getHeaders(),
      credentials: 'include',
      body: { reason: cancelReason.value.trim() },
    });
    showCancelModal.value = false;
    emit('updated');
  } catch (err: any) {
    errorMsg.value = err?.data?.error?.message || err?.message || 'Failed to cancel order';
  } finally {
    submitting.value = false;
  }
};

const submitReturn = async () => {
  if (!activeOrder.value) return;
  submitting.value = true;
  errorMsg.value = '';
  try {
    await $fetch(`${apiBase}/orders/${activeOrder.value.id}/return`, {
      method: 'PATCH',
      headers: getHeaders(),
      credentials: 'include',
      body: { reason: returnReason.value.trim() },
    });
    showReturnModal.value = false;
    emit('updated');
  } catch (err: any) {
    errorMsg.value = err?.data?.error?.message || err?.message || 'Failed to mark order returned';
  } finally {
    submitting.value = false;
  }
};

const submitRefund = async () => {
  if (!activeOrder.value) return;
  submitting.value = true;
  errorMsg.value = '';
  try {
    await $fetch(`${apiBase}/orders/${activeOrder.value.id}/refund`, {
      method: 'PATCH',
      headers: getHeaders(),
      credentials: 'include',
      body: refundForm.value,
    });
    showRefundModal.value = false;
    emit('updated');
  } catch (err: any) {
    errorMsg.value = err?.data?.error?.message || err?.message || 'Failed to complete refund';
  } finally {
    submitting.value = false;
  }
};

const submitExchange = async () => {
  if (!activeOrder.value || exchangeItems.value.length === 0) return;
  submitting.value = true;
  errorMsg.value = '';
  try {
    await $fetch(`${apiBase}/orders/${activeOrder.value.id}/exchange`, {
      method: 'PATCH',
      headers: getHeaders(),
      credentials: 'include',
      body: {
        items: exchangeItems.value.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        priceAdjustment: Number(exchangeAdjustment.value || 0),
        adjustmentNote: exchangeAdjustmentNote.value.trim() || undefined,
      },
    });
    showExchangeModal.value = false;
    emit('updated');
  } catch (err: any) {
    errorMsg.value = err?.data?.error?.message || err?.message || 'Failed to exchange products';
  } finally {
    submitting.value = false;
  }
};

const submitReturnReceived = async () => {
  if (!activeOrder.value) return;
  submitting.value = true;
  errorMsg.value = '';
  try {
    await $fetch(`${apiBase}/orders/${activeOrder.value.id}/confirm-return-received`, {
      method: 'POST',
      headers: getHeaders(),
      credentials: 'include',
      body: {
        condition: returnCondition.value,
        restoreStock: returnRestoreStock.value,
        notes: returnReceivedNotes.value.trim() || undefined,
      },
    });
    showReturnReceivedModal.value = false;
    emit('updated');
  } catch (err: any) {
    errorMsg.value = err?.data?.error?.message || err?.message || 'Failed to confirm return receipt';
  } finally {
    submitting.value = false;
  }
};

defineExpose({ openCancel, openReturn, openReturnReceived, openRefund, openExchange });
</script>

