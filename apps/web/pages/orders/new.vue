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
            <span>📦 Create Product Order</span>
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
            Recipient Name <span class="text-rose-500">*</span>
          </label>
          <input
            v-model="createOrderForm.recipientName"
            type="text"
            placeholder="Full Name"
            class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Phone Number <span class="text-rose-500">*</span>
          </label>
          <input
            v-model="createOrderForm.phoneNumber"
            type="tel"
            placeholder="10-digit mobile number"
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
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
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

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr class="border-b border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-5 py-2.5 w-10">#</th>
              <th class="px-3 py-2.5">Product *</th>
              <th class="px-3 py-2.5 w-32 text-right">Unit Price (₹)</th>
              <th class="px-3 py-2.5 w-28 text-center">Qty</th>
              <th class="px-3 py-2.5 w-32 text-right">Line Total (₹)</th>
              <th class="px-3 py-2.5 w-12"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
            <tr v-for="(row, idx) in createOrderForm.items" :key="idx" class="hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
              <td class="px-5 py-2.5 font-mono text-slate-400">{{ idx + 1 }}</td>
              <td class="px-3 py-2.5">
                <select
                  v-model="row.productId"
                  @change="onProductSelect(row)"
                  class="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                >
                  <option :value="null">-- Select Product --</option>
                  <option v-for="p in catalogProducts" :key="p.id" :value="p.id">
                    {{ p.name }} (₹{{ p.price }})
                  </option>
                </select>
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
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '../../stores/auth';

const authStore = useAuthStore();
const router = useRouter();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase;

const actionLoading = ref(false);
const catalogProducts = ref<any[]>([]);
const createOrderError = ref('');

const createOrderForm = ref({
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
    { productId: null as number | null, quantity: 1, unitPrice: 0, refillDays: 30 },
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

const fetchProducts = async () => {
  try {
    const productRes = await $fetch<any>(`${apiBase}/products?limit=100`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    catalogProducts.value = productRes.products || [];
    if (catalogProducts.value.length > 0 && createOrderForm.value.items[0]?.productId === null) {
      createOrderForm.value.items[0].productId = catalogProducts.value[0].id;
      createOrderForm.value.items[0].unitPrice = Number(catalogProducts.value[0].price) || 0;
      createOrderForm.value.items[0].refillDays = catalogProducts.value[0].refillDays || 30;
    }
  } catch (err) {
    console.error('Failed to load products:', err);
  }
};

const addOrderItemRow = () => {
  createOrderForm.value.items.push({
    productId: catalogProducts.value[0]?.id || null,
    quantity: 1,
    unitPrice: Number(catalogProducts.value[0]?.price) || 0,
    refillDays: catalogProducts.value[0]?.refillDays || 30,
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
    row.unitPrice = Number(prod.price) || 0;
    row.refillDays = prod.refillDays || 30;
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
          unitPrice: Number(i.unitPrice),
          refillDays: i.refillDays,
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

onMounted(fetchProducts);
</script>

