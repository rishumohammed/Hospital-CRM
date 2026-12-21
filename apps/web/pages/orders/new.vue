<template>
  <div class="space-y-6 max-w-6xl mx-auto pb-12">
    <!-- Top Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/orders"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
        >
          <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
          Back to Orders
        </NuxtLink>
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UIcon name="i-heroicons-shopping-bag" class="w-6 h-6 text-teal-600" />
            <span>Create Product Order</span>
          </h1>
          <p class="text-xs text-slate-500">Create a courier / online product order with multiple items and shipping details.</p>
        </div>
      </div>
    </div>

    <div v-if="createOrderError" class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-semibold border border-rose-200 dark:border-rose-800">
      {{ createOrderError }}
    </div>

    <!-- Recipient & Shipping Details -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
      <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Recipient &amp; Shipping Details</div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Phone Number <span class="text-rose-500">*</span>
          </label>
          <div class="relative">
            <input
              v-model="createOrderForm.phoneNumber"
              type="tel"
              placeholder="10-digit mobile number"
              class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
            <span
              v-if="customerLookupLoading"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400"
            >
              Checking...
            </span>
          </div>
          <p v-if="matchedCustomer" class="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
            ✓ Existing customer: {{ matchedCustomer.name }} — details auto-filled
          </p>
          <p v-else-if="customerLookupDone" class="text-[11px] text-slate-400 mt-1">
            New customer — profile will be created automatically when order is confirmed.
          </p>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Recipient Name <span class="text-rose-500">*</span>
          </label>
          <input
            v-model="createOrderForm.recipientName"
            type="text"
            placeholder="Full Name"
            class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
          Shipping Address <span class="text-rose-500">*</span>
        </label>
        <textarea
          v-model="createOrderForm.shippingAddress"
          rows="2"
          placeholder="Door / Flat No, Building, Street, Landmark"
          class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
        ></textarea>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">City</label>
          <input
            v-model="createOrderForm.city"
            type="text"
            placeholder="City"
            class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">State</label>
          <input
            v-model="createOrderForm.state"
            type="text"
            placeholder="Kerala"
            class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Pincode</label>
          <input
            v-model="createOrderForm.pincode"
            type="text"
            placeholder="682001"
            class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>
    </div>

    <!-- Order Items Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-visible">
      <div class="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Order Items</span>
          <span class="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 text-xs font-bold font-mono">
            {{ createOrderForm.items.length }} {{ createOrderForm.items.length === 1 ? 'product' : 'products' }}
          </span>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="addMultipleOrderItemRows(5)"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
          >
            + Add 5 Rows
          </button>
          <button
            type="button"
            @click="addOrderItemRow"
            class="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-900/40 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100 transition"
          >
            + Add Another Product
          </button>
        </div>
      </div>

      <div class="overflow-x-auto md:overflow-visible">
        <table class="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr class="border-b border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-5 py-2.5 w-10">#</th>
              <th class="px-3 py-2.5">Product *</th>
              <th class="px-3 py-2.5 w-32 text-right">Unit Price (₹)</th>
              <th class="px-3 py-2.5 w-24 text-center">Qty</th>
              <th class="px-3 py-2.5 w-24 text-center">Unit</th>
              <th class="px-3 py-2.5 w-32 text-right">Line Total (₹)</th>
              <th class="px-3 py-2.5 w-12"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
            <tr v-for="(row, idx) in createOrderForm.items" :key="idx" class="hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
              <td class="px-5 py-2.5 font-mono text-slate-400">{{ idx + 1 }}</td>
              <td class="px-3 py-2.5">
                <div class="relative product-picker-wrap">
                  <button
                    type="button"
                    @click.stop="toggleProductDropdown(idx)"
                    class="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-left flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span class="truncate font-medium text-slate-800 dark:text-slate-100">
                      {{ getSelectedProductLabel(row.productId) }}
                    </span>
                    <UIcon name="i-heroicons-chevron-down" class="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>

                  <div
                    v-if="openProductRowIdx === idx"
                    @click.stop
                    class="absolute left-0 right-0 mt-1 z-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden min-w-[280px]"
                  >
                    <div class="p-2 border-b border-slate-100 dark:border-slate-800">
                      <input
                        v-model="productSearchQuery"
                        type="text"
                        placeholder="Search product by name or SKU..."
                        autofocus
                        class="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div class="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      <div v-if="filteredCatalogProducts.length === 0" class="p-3 text-center text-xs text-slate-400">
                        No matching products found
                      </div>
                      <button
                        v-for="p in filteredCatalogProducts"
                        :key="p.id"
                        type="button"
                        @click="selectRowProduct(row, p)"
                        :class="[
                          'w-full px-3 py-2 text-left text-xs hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer',
                          row.productId === p.id ? 'bg-teal-50/70 dark:bg-teal-950/40 font-semibold' : ''
                        ]"
                      >
                        <div class="min-w-0">
                          <div class="text-slate-800 dark:text-slate-100 truncate">{{ p.name }}</div>
                          <div class="text-[10px] text-slate-400 font-mono">
                            {{ p.sku }} • {{ p.stockStatus === 'in_stock' ? 'In Stock' : 'Out of Stock' }}
                          </div>
                        </div>
                        <span class="font-mono font-semibold text-teal-600 shrink-0">₹{{ p.price }}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </td>
              <td class="px-3 py-2.5 text-right">
                <input
                  v-model.number="row.unitPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  class="w-28 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-right font-mono"
                />
              </td>
              <td class="px-3 py-2.5 text-center">
                <input
                  v-model.number="row.quantity"
                  type="number"
                  min="1"
                  placeholder="Qty"
                  class="w-20 min-h-[38px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-center font-bold"
                />
              </td>
              <td class="px-3 py-2.5 text-center">
                <select
                  v-model="row.unit"
                  class="w-22 min-h-[38px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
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
              <td class="px-3 py-2.5 text-right font-mono font-semibold text-slate-800 dark:text-slate-100">
                ₹{{ ((row.unitPrice || 0) * (row.quantity || 1)).toFixed(2) }}
              </td>
              <td class="px-3 py-2.5 text-center">
                <button
                  v-if="createOrderForm.items.length > 1"
                  type="button"
                  @click="removeOrderItemRow(idx)"
                  class="text-rose-500 hover:text-rose-700 p-1 font-bold"
                  title="Remove Item"
                >
                  ✕
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="px-5 py-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/30">
        <button
          type="button"
          @click="addOrderItemRow"
          class="text-xs font-semibold text-teal-600 hover:underline"
        >
          + Add Another Product
        </button>
      </div>
    </div>

    <!-- Payment, Shipping Charge & Submit -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Payment Method</label>
          <select
            v-model="createOrderForm.paymentMethod"
            class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"
          >
            <option value="cod">Cash on Delivery (COD)</option>
            <option value="prepaid">Online / Prepaid</option>
            <option value="upi">Direct UPI</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Shipping Fee (₹)</label>
          <input
            v-model.number="createOrderForm.shippingCharge"
            type="number"
            min="0"
            class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
          />
        </div>
        <div class="flex flex-col justify-end text-right">
          <span class="text-[11px] text-slate-400">Total Order Amount:</span>
          <span class="text-xl font-bold font-mono text-teal-600">
            ₹{{ computedOrderTotal.toFixed(2) }}
          </span>
        </div>
      </div>

      <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
        <NuxtLink
          to="/orders"
          class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold transition"
        >
          Cancel
        </NuxtLink>
        <button
          type="button"
          @click="submitCreateOrder"
          :disabled="actionLoading"
          class="px-6 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-1.5 transition"
        >
          <UIcon v-if="actionLoading" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
          <span>Generate Order</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useAuthStore } from '../../stores/auth';

const authStore = useAuthStore();
const router = useRouter();
const route = useRoute();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase;

const actionLoading = ref(false);
const catalogProducts = ref<any[]>([]);
const openProductRowIdx = ref<number | null>(null);
const productSearchQuery = ref('');

const filteredCatalogProducts = computed(() => {
  const q = productSearchQuery.value.trim().toLowerCase();
  if (!q) return catalogProducts.value;
  return catalogProducts.value.filter((p) =>
    `${p.name || ''} ${p.sku || ''}`.toLowerCase().includes(q)
  );
});

const getSelectedProductLabel = (productId: number | null) => {
  if (!productId) return '-- Select Product --';
  const prod = catalogProducts.value.find((p) => p.id === productId);
  return prod ? `${prod.name} (₹${prod.price})` : '-- Select Product --';
};

const toggleProductDropdown = (idx: number) => {
  if (openProductRowIdx.value === idx) {
    openProductRowIdx.value = null;
  } else {
    productSearchQuery.value = '';
    openProductRowIdx.value = idx;
  }
};

const selectRowProduct = (row: any, prod: any) => {
  row.productId = prod.id;
  row.unit = prod.unit || 'pcs';
  row.unitPrice = Number(prod.price) || 0;
  openProductRowIdx.value = null;
};
const createOrderError = ref('');
const customerLookupLoading = ref(false);
const customerLookupDone = ref(false);
const matchedCustomer = ref<any>(null);
let lookupTimer: ReturnType<typeof setTimeout> | null = null;

const createOrderForm = ref({
  customerId: undefined as number | undefined,
  recipientName: '',
  phoneNumber: '',
  shippingAddress: '',
  city: '',
  state: 'Kerala',
  pincode: '',
  paymentMethod: 'cod',
  shippingCharge: 0,
  customerNotes: '',
  items: [
    { productId: null as number | null, quantity: 1, unit: 'pcs', unitPrice: 0 },
  ],
});

const getAuthHeaders = (): Record<string, string> => {
  const token = authStore.token || authStore.accessToken || (typeof window !== 'undefined' ? localStorage.getItem('hospital_crm_token') : null);
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

const computedOrderTotal = computed(() => {
  const subtotal = createOrderForm.value.items.reduce((sum, item) => {
    return sum + (item.unitPrice || 0) * (item.quantity || 1);
  }, 0);
  return subtotal + (Number(createOrderForm.value.shippingCharge) || 0);
});

const lookupCustomerByPhone = async (rawPhone: string) => {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 10) {
    matchedCustomer.value = null;
    customerLookupDone.value = false;
    createOrderForm.value.customerId = undefined;
    return;
  }

  const last10 = digits.slice(-10);
  customerLookupLoading.value = true;
  customerLookupDone.value = false;
  try {
    const res = await $fetch<any>(`${apiBase}/product-customers?search=${encodeURIComponent(last10)}&limit=5`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    const list: any[] = res?.customers || [];
    const found = list.find((c) => {
      const cDigits = String(c.phoneNorm || c.phone || '').replace(/\D/g, '');
      const sDigits = String(c.secondaryPhoneNorm || c.secondaryPhone || '').replace(/\D/g, '');
      return cDigits.endsWith(last10) || sDigits.endsWith(last10);
    });

    if (found) {
      matchedCustomer.value = found;
      createOrderForm.value.customerId = found.id;
      if (found.name) createOrderForm.value.recipientName = found.name;
      if (found.address) createOrderForm.value.shippingAddress = found.address;
      if (found.city) createOrderForm.value.city = found.city;
      if (found.state) createOrderForm.value.state = found.state;
      if (found.pincode) createOrderForm.value.pincode = found.pincode;
    } else {
      matchedCustomer.value = null;
      createOrderForm.value.customerId = undefined;
    }
    customerLookupDone.value = true;
  } catch (err) {
    console.error('Customer lookup failed:', err);
  } finally {
    customerLookupLoading.value = false;
  }
};

watch(
  () => createOrderForm.value.phoneNumber,
  (val) => {
    if (lookupTimer) clearTimeout(lookupTimer);
    const digits = String(val || '').replace(/\D/g, '');
    if (digits.length < 10) {
      matchedCustomer.value = null;
      customerLookupDone.value = false;
      createOrderForm.value.customerId = undefined;
      return;
    }
    lookupTimer = setTimeout(() => {
      lookupCustomerByPhone(val);
    }, 300);
  }
);

const fetchProducts = async () => {
  try {
    const productRes = await $fetch<any>(`${apiBase}/products?pageSize=1000`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    catalogProducts.value = productRes.products || [];
    if (catalogProducts.value.length > 0 && createOrderForm.value.items[0]?.productId === null) {
      createOrderForm.value.items[0].productId = catalogProducts.value[0].id;
      createOrderForm.value.items[0].unit = catalogProducts.value[0].unit || 'pcs';
      createOrderForm.value.items[0].unitPrice = Number(catalogProducts.value[0].price) || 0;
    }
  } catch (err) {
    console.error('Failed to load products:', err);
  }
};

const addOrderItemRow = () => {
  createOrderForm.value.items.push({
    productId: catalogProducts.value[0]?.id || null,
    quantity: 1,
    unit: catalogProducts.value[0]?.unit || 'pcs',
    unitPrice: Number(catalogProducts.value[0]?.price) || 0,
  });
};

const addMultipleOrderItemRows = (count: number) => {
  for (let i = 0; i < count; i++) {
    addOrderItemRow();
  }
};

const removeOrderItemRow = (idx: number) => {
  if (createOrderForm.value.items.length > 1) {
    createOrderForm.value.items.splice(idx, 1);
  }
};

const onProductSelect = (row: any) => {
  const prod = catalogProducts.value.find((p) => p.id === row.productId);
  if (prod) {
    row.unit = prod.unit || 'pcs';
    row.unitPrice = Number(prod.price) || 0;
  }
};

const submitCreateOrder = async () => {
  if (!createOrderForm.value.recipientName.trim()) {
    createOrderError.value = 'Recipient name is required';
    return;
  }
  if (!createOrderForm.value.phoneNumber.trim()) {
    createOrderError.value = 'Phone number is required';
    return;
  }
  if (!createOrderForm.value.shippingAddress.trim()) {
    createOrderError.value = 'Shipping address is required';
    return;
  }
  const validItems = createOrderForm.value.items.filter((i) => i.productId && i.quantity > 0);
  if (validItems.length === 0) {
    createOrderError.value = 'Please select at least one product';
    return;
  }

  actionLoading.value = true;
  createOrderError.value = '';

  try {
    const res = await $fetch<any>(`${apiBase}/orders`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: {
        customerId: createOrderForm.value.customerId,
        recipientName: createOrderForm.value.recipientName.trim(),
        phoneNumber: createOrderForm.value.phoneNumber.trim(),
        shippingAddress: createOrderForm.value.shippingAddress.trim(),
        city: createOrderForm.value.city.trim() || undefined,
        state: createOrderForm.value.state.trim() || undefined,
        pincode: createOrderForm.value.pincode.trim() || undefined,
        paymentMethod: createOrderForm.value.paymentMethod,
        shippingCharge: Number(createOrderForm.value.shippingCharge) || 0,
        items: validItems.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unit: i.unit || 'pcs',
          unitPrice: Number(i.unitPrice),
        })),
      },
    });
    const orderId = res?.order?.id || res?.id;
    await router.push(orderId ? `/orders/${orderId}` : '/orders');
  } catch (err: any) {
    createOrderError.value = err.data?.error?.message || 'Failed to create order';
  } finally {
    actionLoading.value = false;
  }
};

onMounted(() => {
  if (route.query.customerId) {
    const cid = Number(route.query.customerId);
    if (!isNaN(cid) && cid > 0) createOrderForm.value.customerId = cid;
  }
  if (typeof route.query.name === 'string' && route.query.name) {
    createOrderForm.value.recipientName = route.query.name;
  }
  if (typeof route.query.phone === 'string' && route.query.phone) {
    createOrderForm.value.phoneNumber = route.query.phone;
  }
  if (typeof route.query.address === 'string' && route.query.address) {
    createOrderForm.value.shippingAddress = route.query.address;
  }
  if (typeof route.query.city === 'string' && route.query.city) {
    createOrderForm.value.city = route.query.city;
  }
  if (typeof route.query.state === 'string' && route.query.state) {
    createOrderForm.value.state = route.query.state;
  }
  if (typeof route.query.pincode === 'string' && route.query.pincode) {
    createOrderForm.value.pincode = route.query.pincode;
  }
  fetchProducts();
  $fetch<any>(`${apiBase}/settings/shipping_label`, {
    headers: getAuthHeaders(),
    credentials: 'include',
  })
    .then((res) => {
      if (res?.value?.defaultShippingCharge !== undefined) {
        createOrderForm.value.shippingCharge = Math.max(0, Number(res.value.defaultShippingCharge) || 0);
      }
    })
    .catch(() => {});
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.product-picker-wrap')) {
        openProductRowIdx.value = null;
      }
    });
  }
});
</script>

