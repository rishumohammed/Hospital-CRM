<template>
  <div class="space-y-6 max-w-6xl mx-auto pb-12">
    <!-- Top Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/pharmacy"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
        >
          <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
          Back to Pharmacy
        </NuxtLink>
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UIcon :name="dispenseForm.orderChannel === 'counter_otc' ? 'i-heroicons-shopping-bag' : 'i-heroicons-building-storefront'" class="w-6 h-6 text-teal-600" />
            <span>{{ dispenseForm.orderChannel === 'counter_otc' ? 'Walk-in / OTC Medicine Sale' : 'Dispense Clinic Prescription' }}</span>
          </h1>
          <p class="text-xs text-slate-500">Add medicines to the bill, apply discounts, and generate a GST Tax Invoice.</p>
        </div>
      </div>

      <!-- Channel Switcher -->
      <div class="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
        <button
          type="button"
          @click="setChannel('counter_otc')"
          :class="[
            'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5',
            dispenseForm.orderChannel === 'counter_otc'
              ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          ]"
        >
          <UIcon name="i-heroicons-shopping-bag" class="w-3.5 h-3.5" />
          <span>Walk-in / OTC</span>
        </button>
        <button
          type="button"
          @click="setChannel('counter_rx')"
          :class="[
            'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5',
            dispenseForm.orderChannel === 'counter_rx'
              ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          ]"
        >
          <UIcon name="i-heroicons-building-storefront" class="w-3.5 h-3.5" />
          <span>Clinic Prescription</span>
        </button>
      </div>
    </div>

    <form @submit.prevent="submitDispensation" class="space-y-6 text-xs">
      <!-- Patient / Buyer Details -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
        <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Patient / Buyer Details</div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="relative">
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Patient / Buyer Name
            </label>
            <input
              v-model="dispenseForm.recipientName"
              @input="searchExistingPatients(dispenseForm.recipientName)"
              type="text"
              placeholder="Search existing patient or type name (optional)..."
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
            <div
              v-if="patientSearchResults.length > 0"
              class="absolute left-0 right-0 top-full mt-1 z-20 max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg"
            >
              <button
                v-for="pt in patientSearchResults"
                :key="pt.id"
                type="button"
                @click="selectExistingPatient(pt)"
                class="w-full text-left px-3 py-2 hover:bg-teal-50 dark:hover:bg-teal-950/30 flex items-center justify-between"
              >
                <span class="font-semibold text-slate-800 dark:text-slate-200">{{ pt.name }}</span>
                <span class="text-[11px] font-mono text-slate-500">{{ pt.phone || pt.mobile }}</span>
              </button>
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mobile Number
            </label>
            <input
              v-model="dispenseForm.phoneNumber"
              type="tel"
              placeholder="e.g. 9876543210 (optional)"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>

          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Customer GSTIN (Optional B2B)
            </label>
            <input
              v-model="dispenseForm.customerGstin"
              type="text"
              maxlength="15"
              placeholder="e.g. 32AABCU9603R1ZM"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono uppercase"
            />
          </div>
        </div>
      </div>

      <!-- Medicine Picker & Cart -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="p-5 border-b border-slate-100 dark:border-slate-700 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Add Medicines / Products</span>
            <div class="flex items-center gap-2">
              <button
                v-if="cartItems.length > 0"
                type="button"
                @click="cartItems = []"
                class="px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition-colors cursor-pointer"
              >
                Clear All
              </button>
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold font-mono">
                {{ cartItems.length }} {{ cartItems.length === 1 ? 'item' : 'items' }} in bill
              </span>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div class="sm:col-span-6">
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Select Medicine / Product *
              </label>
              <select
                v-model="pickerProductId"
                @change="syncPickerPrice"
                class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="" disabled>Select medicine</option>
                <option v-for="p in products" :key="p.id" :value="p.id">
                  {{ p.prescriptionRequired ? '[Rx] ' : '' }}{{ p.name }} (SKU: {{ p.sku }}) — ₹{{ p.price }}
                </option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Price (₹)
              </label>
              <input
                v-model.number="pickerPrice"
                type="number"
                min="0"
                step="0.01"
                class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-right"
              />
            </div>
            <div class="sm:col-span-2">
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Qty
              </label>
              <input
                v-model.number="pickerQty"
                type="number"
                min="1"
                class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-center"
              />
            </div>
            <div class="sm:col-span-2">
              <button
                type="button"
                @click="addCartItem"
                class="w-full px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold text-sm whitespace-nowrap hover:opacity-90 transition"
              >
                + Add to Bill
              </button>
            </div>
          </div>
        </div>

        <!-- Cart Items Table -->
        <div v-if="cartItems.length > 0" class="overflow-x-auto">
          <table class="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr class="border-b border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th class="px-5 py-2.5 w-10">#</th>
                <th class="px-3 py-2.5">Medicine / Product</th>
                <th class="px-3 py-2.5 w-28 text-right">Unit Price (₹)</th>
                <th class="px-3 py-2.5 w-36 text-center">Quantity</th>
                <th class="px-3 py-2.5 w-24 text-center">Unit</th>
                <th class="px-3 py-2.5 w-20 text-right">GST %</th>
                <th class="px-3 py-2.5 w-32 text-right">Line Total (₹)</th>
                <th class="px-3 py-2.5 w-24 text-center">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
              <tr v-for="(item, idx) in cartItems" :key="item.productId" class="hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                <td class="px-5 py-3 font-mono text-slate-400">{{ idx + 1 }}</td>
                <td class="px-3 py-3">
                  <div class="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span
                      v-if="item.prescriptionRequired"
                      class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
                    >
                      Rx
                    </span>
                    <span>{{ item.name }}</span>
                  </div>
                </td>
                <td class="px-3 py-3 text-right">
                  <input
                    v-model.number="item.unitPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    class="w-24 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-right"
                  />
                </td>
                <td class="px-3 py-3">
                  <div class="flex items-center justify-center gap-1.5">
                    <button type="button" @click="updateCartQty(idx, -1)" class="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-600 font-bold hover:bg-slate-100 dark:hover:bg-slate-700">-</button>
                    <input
                      v-model.number="item.quantity"
                      type="number"
                      min="1"
                      class="w-12 text-center font-mono font-bold py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                    />
                    <button type="button" @click="updateCartQty(idx, 1)" class="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-600 font-bold hover:bg-slate-100 dark:hover:bg-slate-700">+</button>
                  </div>
                </td>
                <td class="px-3 py-3 text-center">
                  <select
                    v-model="item.unit"
                    class="w-20 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                  >
                    <option value="pcs">pcs</option>
                    <option value="ml">ml</option>
                    <option value="strip">strip</option>
                    <option value="tab">tab</option>
                    <option value="bottle">bottle</option>
                    <option value="pack">pack</option>
                    <option value="box">box</option>
                    <option value="g">g</option>
                    <option value="kg">kg</option>
                    <option value="sachet">sachet</option>
                  </select>
                </td>
                <td class="px-3 py-3 text-right font-mono text-slate-500">{{ item.gstRate }}%</td>
                <td class="px-3 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                  ₹{{ (item.unitPrice * item.quantity).toLocaleString('en-IN') }}
                </td>
                <td class="px-3 py-3 text-center">
                  <button
                    type="button"
                    @click="removeCartItem(idx)"
                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-semibold transition-colors cursor-pointer"
                    title="Remove item"
                  >
                    <UIcon name="i-heroicons-trash" class="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="px-5 py-10 text-center text-slate-400">
          No medicines added yet. Select a medicine above and click <strong>+ Add to Bill</strong>.
        </div>
      </div>

      <!-- External Rx Safety Guard when Rx item is in OTC Walk-in Cart -->
      <div
        v-if="dispenseForm.orderChannel === 'counter_otc' && hasRxItemsInCart"
        class="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2"
      >
        <p class="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
          <UIcon name="i-heroicons-exclamation-triangle" class="w-4 h-4 shrink-0" />
          <span>One or more selected items require a prescription. Enter External Rx Reference / Doctor Name to proceed without a clinic consultation:</span>
        </p>
        <input
          v-model="dispenseForm.externalRxRef"
          type="text"
          required
          placeholder="e.g. Ext Rx #4421 — Dr. Menon (12/11/2026)"
          class="w-full px-3.5 py-2 text-sm rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900"
        />
      </div>

      <!-- Payment & Summary -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Payment Method *
            </label>
            <select
              v-model="dispenseForm.paymentMethod"
              class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option value="upi">UPI / QR Code</option>
              <option value="cash">Cash at Counter</option>
              <option value="card">Card / POS</option>
              <option value="package">📦 Covered by Package (Always Paid)</option>
            </select>
            <p v-if="dispenseForm.paymentMethod === 'package'" class="mt-1 text-[11px] text-emerald-600 font-medium">
              ✓ Covered under patient's package (no extra cash collected).
            </p>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Discount (₹)
            </label>
            <input
              v-model.number="dispenseForm.discount"
              type="number"
              min="0"
              class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
            />
          </div>

          <div class="flex flex-col justify-end">
            <div class="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-right">
              <div class="text-[10px] uppercase font-semibold text-emerald-700 dark:text-emerald-300">
                Net Payable (Taxable: ₹{{ cartGstSummary.taxableAmount.toLocaleString('en-IN') }} + GST: ₹{{ cartGstSummary.totalTax.toLocaleString('en-IN') }})
              </div>
              <div class="text-lg font-bold font-mono text-emerald-800 dark:text-emerald-200">₹{{ cartGstSummary.grandTotal.toLocaleString('en-IN') }}</div>
            </div>
          </div>
        </div>

        <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
          <input v-model="dispenseForm.instantDispense" type="checkbox" class="rounded text-emerald-600 focus:ring-emerald-500" />
          <span>Complete payment &amp; mark Dispensed immediately at counter</span>
        </label>

        <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
          <NuxtLink
            to="/pharmacy"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </NuxtLink>
          <UButton type="submit" :loading="submittingDispense" :disabled="cartItems.length === 0" color="emerald" class="font-bold px-5 py-2">
            {{ dispenseForm.instantDispense ? 'Complete Sale & Dispense' : 'Create Pharmacy Order' }}
          </UButton>
        </div>
      </div>
    </form>

    <!-- Government-Approved Rule 46 GST Tax Invoice / Bill of Supply Modal -->
    <GstTaxInvoiceModal v-model="showInvoiceModal" :order="invoiceOrder" :branch="invoiceBranch" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { calculateLineGst, summarizeDocumentGst, round2 } from '@hospital-crm/shared';
import { useApi } from '~/composables/useApi';
import GstTaxInvoiceModal from '~/components/invoice/GstTaxInvoiceModal.vue';

const route = useRoute();
const router = useRouter();
const api = useApi();

const initialChannel = route.query.channel === 'counter_rx' ? 'counter_rx' : 'counter_otc';

const products = ref<any[]>([]);
const branches = ref<any[]>([]);
const submittingDispense = ref(false);

const patientSearchResults = ref<any[]>([]);
const pickerProductId = ref<any>('');
const pickerPrice = ref(0);
const pickerQty = ref(1);
const cartItems = ref<Array<{ productId: number; name: string; unitPrice: number; quantity: number; unit: string; prescriptionRequired: boolean; gstRate: number; taxInclusive: boolean }>>([]);

const showInvoiceModal = ref(false);
const invoiceOrder = ref<any | null>(null);
const invoiceBranch = computed(() => {
  if (!invoiceOrder.value) return branches.value[0] || null;
  return branches.value.find((b) => b.id === invoiceOrder.value.branchId) || branches.value[0] || null;
});

const dispenseForm = ref({
  orderChannel: initialChannel as 'counter_otc' | 'counter_rx',
  recipientName: '',
  phoneNumber: '',
  externalRxRef: '',
  customerGstin: '',
  paymentMethod: 'upi' as 'upi' | 'cash' | 'card' | 'package',
  discount: 0,
  instantDispense: true,
  shippingAddress: initialChannel === 'counter_otc' ? 'Campus Walk-in OTC Pharmacy Counter' : 'Campus Walk-in OPD Pharmacy Counter',
});

function setChannel(mode: 'counter_otc' | 'counter_rx') {
  dispenseForm.value.orderChannel = mode;
  dispenseForm.value.shippingAddress =
    mode === 'counter_otc' ? 'Campus Walk-in OTC Pharmacy Counter' : 'Campus Walk-in OPD Pharmacy Counter';
}

const hasRxItemsInCart = computed(() => cartItems.value.some((i) => i.prescriptionRequired));
const cartSubtotal = computed(() => cartItems.value.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
const cartGstSummary = computed(() => {
  const rawSub = cartSubtotal.value;
  const disc = Math.max(0, Number(dispenseForm.value.discount) || 0);
  let rem = disc;
  const lines = cartItems.value.map((i, idx) => {
    const gross = round2(i.unitPrice * i.quantity);
    const itemDisc =
      disc > 0 && rawSub > 0
        ? idx === cartItems.value.length - 1
          ? round2(rem)
          : round2((gross / rawSub) * disc)
        : 0;
    rem = round2(rem - itemDisc);
    return calculateLineGst({
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      discount: itemDisc,
      gstRate: i.gstRate,
      taxInclusive: i.taxInclusive,
      isInterState: false,
    });
  });
  return summarizeDocumentGst(lines, 0);
});

async function loadProducts() {
  try {
    const res: any = await api.get('/products?pageSize=1000');
    products.value = res?.products || [];
    if (!pickerProductId.value && products.value.length > 0) {
      pickerProductId.value = products.value[0].id;
      syncPickerPrice();
    }
  } catch (err) {
    console.error('Failed to load products:', err);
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

async function searchExistingPatients(rawQuery?: string) {
  const q = (rawQuery ?? '').trim();
  if (q.length < 2) {
    patientSearchResults.value = [];
    return;
  }
  try {
    const res: any = await api.get('/patients', { params: { search: q, pageSize: 5 } });
    patientSearchResults.value = res?.patients || res?.items || [];
  } catch {
    patientSearchResults.value = [];
  }
}

function selectExistingPatient(pt: any) {
  dispenseForm.value.recipientName = pt.name || '';
  dispenseForm.value.phoneNumber = pt.phone || pt.mobile || '';
  patientSearchResults.value = [];
}

function syncPickerPrice() {
  const prod = products.value.find((p) => p.id === Number(pickerProductId.value));
  pickerPrice.value = prod ? Number(prod.price) || 0 : 0;
}

function addCartItem() {
  const prod = products.value.find((p) => p.id === Number(pickerProductId.value));
  if (!prod) return;
  const qty = Math.max(1, Number(pickerQty.value) || 1);
  const unitPrice = Math.max(0, Number(pickerPrice.value) || 0);
  const existing = cartItems.value.find((i) => i.productId === prod.id);
  if (existing) {
    existing.quantity += qty;
    existing.unitPrice = unitPrice;
  } else {
    cartItems.value.push({
      productId: prod.id,
      name: prod.name,
      unitPrice,
      quantity: qty,
      unit: prod.unit || 'pcs',
      prescriptionRequired: !!prod.prescriptionRequired,
      gstRate: Number(prod.gstRate || 0),
      taxInclusive: prod.taxInclusive !== false,
    });
  }
  pickerQty.value = 1;
}

function updateCartQty(idx: number, delta: number) {
  const item = cartItems.value[idx];
  if (!item) return;
  const next = item.quantity + delta;
  if (next <= 0) {
    cartItems.value.splice(idx, 1);
  } else {
    item.quantity = next;
  }
}

function removeCartItem(idx: number) {
  cartItems.value.splice(idx, 1);
}

async function submitDispensation() {
  if (cartItems.value.length === 0) return;
  submittingDispense.value = true;
  try {
    const notes = dispenseForm.value.orderChannel === 'counter_otc' ? 'OTC Counter Sale' : 'Hospital Pharmacy Dispensation';

    const createdRes: any = await api.post('/orders', {
      recipientName: dispenseForm.value.recipientName.trim(),
      phoneNumber: dispenseForm.value.phoneNumber.trim(),
      shippingAddress: dispenseForm.value.shippingAddress,
      paymentMethod: dispenseForm.value.paymentMethod,
      paymentStatus: 'paid',
      discount: Number(dispenseForm.value.discount) || 0,
      orderChannel: dispenseForm.value.orderChannel,
      instantDispense: dispenseForm.value.instantDispense,
      externalRxRef: dispenseForm.value.externalRxRef.trim() || undefined,
      customerGstin: dispenseForm.value.customerGstin.trim().toUpperCase() || undefined,
      customerNotes: notes,
      items: cartItems.value.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        unit: i.unit || 'pcs',
        unitPrice: i.unitPrice,
      })),
    });

    if (createdRes?.order) {
      invoiceOrder.value = createdRes.order;
      showInvoiceModal.value = true;
    } else {
      await router.push('/pharmacy');
    }
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to complete pharmacy sale');
  } finally {
    submittingDispense.value = false;
  }
}

watch(showInvoiceModal, (open, wasOpen) => {
  if (wasOpen && !open && invoiceOrder.value) {
    router.push('/pharmacy');
  }
});

onMounted(() => {
  loadProducts();
  loadBranches();
});
</script>

