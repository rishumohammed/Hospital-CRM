<template>
  <div class="space-y-5">
    <!-- Action Bar -->
    <div class="flex items-center justify-between gap-3 flex-wrap">
      <p class="text-xs text-slate-500">
        Record reagent, kit, and consumable purchases from Lab Suppliers and automatically update Lab Stock.
      </p>
      <button
        v-if="canCreate"
        type="button"
        @click="openModal"
        class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm shadow-teal-600/20 transition cursor-pointer"
      >
        <UIcon name="i-heroicons-plus" class="w-4 h-4" />
        <span>New Lab Purchase Entry</span>
      </button>
    </div>

    <!-- Filters -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm flex flex-wrap items-center gap-3">
      <div class="flex-1 min-w-[220px] relative">
        <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          v-model="filters.search"
          type="text"
          placeholder="Search item, supplier, invoice #, batch..."
          @keyup.enter="fetchPurchases"
          class="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
        />
      </div>
      <input v-model="filters.startDate" type="date" @change="fetchPurchases" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
      <input v-model="filters.endDate" type="date" @change="fetchPurchases" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
      <button type="button" @click="fetchPurchases" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer">
        Filter
      </button>
    </div>

    <!-- Purchases Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div v-if="loading" class="p-10 text-center text-sm text-slate-400">Loading lab purchase entries...</div>
      <div v-else-if="rows.length === 0" class="p-12 text-center space-y-2">
        <UIcon name="i-heroicons-beaker" class="w-10 h-10 text-slate-300 mx-auto" />
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">No lab purchase entries found</p>
        <p class="text-xs text-slate-500">Click New Lab Purchase Entry to record supplier bills and add lab stock.</p>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Date</th>
              <th class="px-4 py-3">Stock Item</th>
              <th class="px-4 py-3">Batch #</th>
              <th class="px-4 py-3">Invoice / Supplier Note</th>
              <th class="px-4 py-3 text-right">Qty</th>
              <th class="px-4 py-3 text-right">Unit Cost</th>
              <th class="px-4 py-3 text-right">Line Total</th>
              <th class="px-4 py-3">Recorded By</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-for="r in rows" :key="r.id" class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition">
              <td class="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{{ formatDate(r.createdAt) }}</td>
              <td class="px-4 py-3">
                <div class="font-semibold text-slate-900 dark:text-white">{{ r.stockItem?.name }}</div>
                <div class="text-[11px] text-slate-400 uppercase">{{ r.stockItem?.category }}</div>
              </td>
              <td class="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                <div>{{ r.batch?.batchNumber || '—' }}</div>
                <div v-if="r.batch?.expiryDate" class="text-[10px] text-slate-400">Exp: {{ formatDate(r.batch.expiryDate) }}</div>
              </td>
              <td class="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{{ r.note || r.stockItem?.supplierName || '—' }}</td>
              <td class="px-4 py-3 text-right font-semibold">{{ r.quantity }} {{ r.stockItem?.unit }}</td>
              <td class="px-4 py-3 text-right text-xs">₹{{ formatMoney(r.unitCost) }}</td>
              <td class="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">₹{{ formatMoney(r.lineTotal) }}</td>
              <td class="px-4 py-3 text-xs text-slate-500">{{ r.createdBy?.name || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- New Lab Purchase Entry Modal -->
    <UModal v-model="showModal" :ui="{ width: 'sm:max-w-3xl' }">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">New Lab Purchase Entry</h2>
          <button type="button" @click="showModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Lab Supplier</label>
            <select v-model="form.supplierName" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="">Select supplier...</option>
              <option v-for="s in labSuppliers" :key="s.id" :value="s.name">{{ s.name }}</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Invoice #</label>
            <input v-model="form.invoiceNumber" type="text" placeholder="e.g. INV-2027-01" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Purchase Date</label>
            <input v-model="form.purchaseDate" type="date" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Purchase Items</span>
            <button type="button" @click="addLine" class="text-xs font-semibold text-teal-600 hover:underline cursor-pointer">+ Add Item</button>
          </div>

          <div v-for="(line, idx) in form.items" :key="idx" class="grid grid-cols-12 gap-2 items-end p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 text-xs">
            <div class="col-span-4">
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">Lab Stock Item *</label>
              <select v-model.number="line.stockItemId" @change="onSelectItem(line)" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <option :value="0" disabled>Select item...</option>
                <option v-for="it in stockItems" :key="it.id" :value="it.id">{{ it.name }} ({{ it.unit }})</option>
              </select>
            </div>
            <div class="col-span-2">
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">Qty *</label>
              <input v-model.number="line.quantity" type="number" min="0.01" step="0.01" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
            <div class="col-span-2">
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">Batch #</label>
              <input v-model="line.batchNumber" type="text" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
            <div class="col-span-2">
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">Unit Cost (₹)</label>
              <input v-model.number="line.unitCost" type="number" min="0" step="0.01" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
            <div class="col-span-2 flex items-center justify-end gap-1">
              <input v-model="line.expiryDate" type="date" title="Expiry Date" class="w-full px-1.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]" />
              <button v-if="form.items.length > 1" type="button" @click="form.items.splice(idx, 1)" class="text-rose-500 px-1 font-bold">✕</button>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between text-xs pt-1">
          <input v-model="form.note" type="text" placeholder="Optional purchase notes..." class="w-2/3 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          <div class="font-bold text-sm text-slate-900 dark:text-white">
            Total: ₹{{ formatMoney(grandTotal) }}
          </div>
        </div>

        <p v-if="formError" class="text-xs font-semibold text-rose-600">{{ formError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button type="button" :disabled="saving" @click="submitPurchase" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50">
            {{ saving ? 'Saving...' : 'Save Purchase Entry' }}
          </button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { useApi } from '~/composables/useApi';

const authStore = useAuthStore();
const api = useApi();

const canCreate = computed(() =>
  authStore.hasPermission('lab_purchase.create') ||
  authStore.hasPermission('lab_purchase.manage') ||
  authStore.hasPermission('lab.manage')
);

const loading = ref(false);
const saving = ref(false);
const rows = ref<any[]>([]);
const stockItems = ref<any[]>([]);
const labSuppliers = ref<any[]>([]);
const showModal = ref(false);
const formError = ref('');

const filters = reactive({
  search: '',
  startDate: '',
  endDate: '',
});

const form = reactive({
  supplierName: '',
  invoiceNumber: '',
  purchaseDate: new Date().toISOString().slice(0, 10),
  note: '',
  items: [{ stockItemId: 0, quantity: 1, batchNumber: '', expiryDate: '', unitCost: 0 }],
});

const grandTotal = computed(() =>
  form.items.reduce((sum, l) => sum + Number(l.quantity || 0) * Number(l.unitCost || 0), 0)
);

const formatMoney = (v: any) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDate = (d: string) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

async function fetchPurchases() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (filters.search.trim()) params.set('search', filters.search.trim());
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    const qs = params.toString();
    const res: any = await api.get(`/lab-stock/purchases${qs ? `?${qs}` : ''}`);
    rows.value = Array.isArray(res) ? res : [];
  } finally {
    loading.value = false;
  }
}

async function fetchMeta() {
  const [itemsRes, supRes]: [any, any] = await Promise.all([
    api.get('/lab-stock'),
    api.get('/suppliers?type=lab'),
  ]);
  stockItems.value = Array.isArray(itemsRes?.items) ? itemsRes.items : Array.isArray(itemsRes) ? itemsRes : [];
  labSuppliers.value = Array.isArray(supRes) ? supRes : [];
}

function addLine() {
  form.items.push({ stockItemId: 0, quantity: 1, batchNumber: '', expiryDate: '', unitCost: 0 });
}

function onSelectItem(line: any) {
  const found = stockItems.value.find((i) => i.id === line.stockItemId);
  if (found && Number(found.unitCost) > 0) {
    line.unitCost = Number(found.unitCost);
  }
}

function openModal() {
  formError.value = '';
  form.supplierName = '';
  form.invoiceNumber = '';
  form.purchaseDate = new Date().toISOString().slice(0, 10);
  form.note = '';
  form.items = [{ stockItemId: 0, quantity: 1, batchNumber: '', expiryDate: '', unitCost: 0 }];
  showModal.value = true;
}

async function submitPurchase() {
  const validItems = form.items.filter((i) => i.stockItemId > 0 && Number(i.quantity) > 0);
  if (validItems.length === 0) {
    formError.value = 'Select at least one Lab Stock item with quantity > 0.';
    return;
  }
  saving.value = true;
  formError.value = '';
  try {
    await api.post('/lab-stock/purchases', {
      supplierName: form.supplierName || null,
      invoiceNumber: form.invoiceNumber || null,
      purchaseDate: form.purchaseDate || null,
      note: form.note || null,
      items: validItems,
    });
    showModal.value = false;
    await fetchPurchases();
  } catch (err: any) {
    formError.value = err?.data?.error?.message || err?.message || 'Failed to save lab purchase entry';
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  await Promise.all([fetchPurchases(), fetchMeta()]);
});
</script>
