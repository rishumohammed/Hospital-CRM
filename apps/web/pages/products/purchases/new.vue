<template>
  <div class="p-6 max-w-7xl mx-auto space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 text-xs text-slate-500 mb-1">
          <NuxtLink to="/products" class="hover:text-teal-600">Products</NuxtLink>
          <span>/</span>
          <NuxtLink to="/products/purchases" class="hover:text-teal-600">Purchase Entry</NuxtLink>
          <span>/</span>
          <span class="text-slate-800 dark:text-slate-200 font-semibold">New</span>
        </div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">New Purchase Entry</h1>
        <p class="text-xs text-slate-500 mt-0.5">Adding a purchase bill automatically creates stock batches and updates product inventory.</p>
      </div>

      <NuxtLink
        to="/products/purchases"
        class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
      >
        ← Back to Purchases
      </NuxtLink>
    </div>

    <!-- Form Card -->
    <form @submit.prevent="submitPurchase" class="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-6 text-xs">
      <!-- Supplier & Bill Details -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="md:col-span-2">
          <div class="flex items-center justify-between mb-1">
            <label class="font-semibold text-slate-600 dark:text-slate-300">Supplier *</label>
            <NuxtLink to="/products/suppliers" class="text-[11px] font-semibold text-teal-600 hover:underline">Manage Suppliers</NuxtLink>
          </div>
          <select v-model="newForm.supplierId" required class="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm">
            <option value="" disabled>Select Supplier...</option>
            <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </div>
        <div>
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Supplier Bill No *</label>
          <input v-model="newForm.billNumber" required placeholder="INV-2026-001" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
        </div>
        <div>
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Bill Date *</label>
          <input v-model="newForm.billDate" type="date" required class="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
        </div>
      </div>

      <!-- Payment Details -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Due Date</label>
          <input v-model="newForm.dueDate" type="date" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
        </div>
        <div>
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Status</label>
          <select v-model="newForm.paymentStatus" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm">
            <option value="unpaid">Unpaid (Credit)</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <div>
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Paid Amount (₹)</label>
          <input v-model.number="newForm.paidAmount" type="number" min="0" step="0.01" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
        </div>
        <div>
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Method</label>
          <select v-model="newForm.paymentMethod" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm">
            <option value="">None / Credit</option>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="cheque">Cheque</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Reference / UTR / Cheque No</label>
          <input v-model="newForm.paymentReference" placeholder="Optional reference number..." class="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
        </div>
        <div>
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
          <input v-model="newForm.notes" placeholder="Optional remarks..." class="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
        </div>
      </div>

      <!-- Line Items -->
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h4 class="text-sm font-bold text-slate-800 dark:text-slate-200">Purchased Products &amp; Batches</h4>
          <button type="button" @click="addItemRow" class="px-3.5 py-1.5 rounded-xl bg-teal-50 text-teal-700 hover:bg-teal-100 font-semibold cursor-pointer">+ Add Item</button>
        </div>

        <div class="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
          <table class="w-full text-left text-[11px]">
            <thead class="bg-slate-50 dark:bg-slate-900/60 text-slate-500 uppercase">
              <tr>
                <th class="p-2.5 min-w-[220px]">Product *</th>
                <th class="p-2.5 w-28">Batch No</th>
                <th class="p-2.5 w-32">Mfg Date</th>
                <th class="p-2.5 w-32">Expiry Date</th>
                <th class="p-2.5 w-20">Qty *</th>
                <th class="p-2.5 w-20">Free</th>
                <th class="p-2.5 w-24">Buy Price *</th>
                <th class="p-2.5 w-24">Sell Price</th>
                <th class="p-2.5 w-16">GST %</th>
                <th class="p-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-for="(item, idx) in newForm.items" :key="idx">
                <td class="p-2">
                  <select v-model="item.productId" required @change="onProductSelect(item)" class="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                    <option value="" disabled>Select Product...</option>
                    <option v-for="prod in products" :key="prod.id" :value="prod.id">
                      {{ prod.name }} ({{ prod.sku }})
                    </option>
                  </select>
                </td>
                <td class="p-2"><input v-model="item.batchNo" placeholder="Batch" class="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                <td class="p-2"><input v-model="item.manufactureDate" type="date" class="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                <td class="p-2"><input v-model="item.expiryDate" type="date" class="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                <td class="p-2"><input v-model.number="item.quantity" type="number" min="1" required class="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                <td class="p-2"><input v-model.number="item.freeQuantity" type="number" min="0" class="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                <td class="p-2"><input v-model.number="item.purchasePrice" type="number" min="0" step="0.01" required class="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                <td class="p-2"><input v-model.number="item.sellingPrice" type="number" min="0" step="0.01" class="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                <td class="p-2"><input v-model.number="item.gstRate" type="number" min="0" max="100" step="0.01" class="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                <td class="p-2 text-center">
                  <button v-if="newForm.items.length > 1" type="button" @click="newForm.items.splice(idx, 1)" class="text-rose-500 hover:text-rose-700 font-bold cursor-pointer">✕</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Footer -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
        <div class="flex items-center gap-6 text-xs">
          <span>Subtotal: <strong>₹{{ computedSubtotal.toFixed(2) }}</strong></span>
          <span>Tax: <strong>₹{{ computedTax.toFixed(2) }}</strong></span>
          <span class="text-base">Total: <strong class="text-teal-600">₹{{ computedTotal.toFixed(2) }}</strong></span>
        </div>
        <div class="flex items-center gap-3">
          <NuxtLink to="/products/purchases" class="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold">Cancel</NuxtLink>
          <button type="submit" :disabled="submitting" class="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold cursor-pointer disabled:opacity-50 shadow-sm">
            {{ submitting ? 'Saving...' : 'Save Purchase & Add Stock' }}
          </button>
        </div>
      </div>
      <div v-if="submitError" class="text-rose-600 font-semibold">{{ submitError }}</div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../../stores/auth';

const router = useRouter();
const authStore = useAuthStore();
const config = useRuntimeConfig();
const rawApi = config.public.apiBase || '/api/v1';
const apiBase = rawApi.endsWith('/api/v1') ? rawApi : `${rawApi.replace(/\/+$/, '')}/api/v1`;

const suppliers = ref<any[]>([]);
const products = ref<any[]>([]);
const submitting = ref(false);
const submitError = ref('');

const emptyItem = () => ({
  productId: '' as any,
  batchNo: '',
  manufactureDate: '',
  expiryDate: '',
  quantity: 1,
  freeQuantity: 0,
  purchasePrice: 0,
  sellingPrice: 0,
  gstRate: 5,
});

const newForm = ref({
  supplierId: '' as any,
  billNumber: '',
  billDate: new Date().toISOString().slice(0, 10),
  dueDate: '',
  paymentStatus: 'unpaid',
  paidAmount: 0,
  paymentMethod: '',
  paymentReference: '',
  notes: '',
  items: [emptyItem()],
});

function authHeaders() {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = authStore.token || authStore.accessToken;
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

const computedSubtotal = computed(() =>
  newForm.value.items.reduce((acc, it) => acc + (Number(it.quantity) || 0) * (Number(it.purchasePrice) || 0), 0)
);
const computedTax = computed(() =>
  newForm.value.items.reduce(
    (acc, it) => acc + ((Number(it.quantity) || 0) * (Number(it.purchasePrice) || 0) * (Number(it.gstRate) || 0)) / 100,
    0
  )
);
const computedTotal = computed(() => computedSubtotal.value + computedTax.value);

async function fetchLookups() {
  const [supRes, prodRes] = await Promise.all([
    fetch(`${apiBase}/suppliers`, { headers: authHeaders(), credentials: 'include' }),
    fetch(`${apiBase}/products?limit=500`, { headers: authHeaders(), credentials: 'include' }),
  ]);
  if (supRes.ok) suppliers.value = await supRes.json();
  if (prodRes.ok) {
    const pData = await prodRes.json();
    products.value = Array.isArray(pData) ? pData : pData.items || pData.data || [];
  }
}

function addItemRow() {
  newForm.value.items.push(emptyItem());
}

function onProductSelect(item: any) {
  const prod = products.value.find((p) => p.id === item.productId);
  if (prod) {
    item.sellingPrice = Number(prod.price || 0);
    item.gstRate = Number(prod.gstRate ?? 5);
  }
}

async function submitPurchase() {
  submitting.value = true;
  submitError.value = '';
  try {
    const res = await fetch(`${apiBase}/purchases`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(newForm.value),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      submitError.value = data?.error?.message || data?.message || 'Failed to save purchase';
      return;
    }
    router.push('/products/purchases');
  } finally {
    submitting.value = false;
  }
}

onMounted(fetchLookups);
</script>

