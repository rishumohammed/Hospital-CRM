<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Expense Vendors</h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Manage operational &amp; utility vendors, track underpaid bills (payable due), and apply overpaid advance credits.
        </p>
      </div>

      <button
        v-if="canManage"
        type="button"
        @click="openModal()"
        class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm shadow-teal-600/20 transition cursor-pointer"
      >
        <UIcon name="i-heroicons-plus" class="w-4 h-4" />
        <span>Add Vendor</span>
      </button>
    </div>

    <!-- KPI Strip -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Vendors</p>
        <p class="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{{ vendors.length }}</p>
        <p class="mt-0.5 text-xs text-slate-500">Active expense vendors</p>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Payable Due</p>
        <p class="mt-1.5 text-2xl font-bold text-rose-600 dark:text-rose-400">₹{{ formatMoney(totalPayableDue) }}</p>
        <p class="mt-0.5 text-xs text-slate-500">Underpaid / unpaid vendor bills</p>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Advance Credit</p>
        <p class="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">₹{{ formatMoney(totalAdvanceCredit) }}</p>
        <p class="mt-0.5 text-xs text-slate-500">Overpaid / advance with vendors</p>
      </div>
    </div>

    <!-- Search -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
      <div class="relative w-full sm:w-80">
        <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          v-model="search"
          type="text"
          placeholder="Search vendor name, contact, phone, GSTIN..."
          @input="debouncedFetch"
          class="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
        />
      </div>
    </div>

    <!-- Vendors Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div v-if="loading" class="p-10 text-center text-sm text-slate-400">Loading vendors...</div>
      <div v-else-if="vendors.length === 0" class="p-12 text-center space-y-2">
        <UIcon name="i-heroicons-building-storefront" class="w-10 h-10 text-slate-300 mx-auto" />
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">No expense vendors found</p>
        <p class="text-xs text-slate-500">Click Add Vendor to create a vendor for bills &amp; payouts.</p>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Vendor</th>
              <th class="px-4 py-3">Default Header</th>
              <th class="px-4 py-3">Contact</th>
              <th class="px-4 py-3 text-right">Total Billed</th>
              <th class="px-4 py-3 text-right">Total Paid</th>
              <th class="px-4 py-3 text-right">Balance</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-for="v in vendors" :key="v.id" class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition">
              <td class="px-4 py-3">
                <NuxtLink :to="`/vendors/${v.id}`" class="font-semibold text-teal-700 dark:text-teal-400 hover:underline">
                  {{ v.name }}
                </NuxtLink>
                <div class="text-[11px] text-slate-400">
                  {{ v._count?.expenses || 0 }} bills • {{ v._count?.payments || 0 }} payments
                </div>
              </td>
              <td class="px-4 py-3">
                <span v-if="v.defaultExpenseHeader" class="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200">
                  {{ v.defaultExpenseHeader.name }}
                </span>
                <span v-else class="text-xs text-slate-400">—</span>
              </td>
              <td class="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                <div v-if="v.contactPerson" class="font-semibold">{{ v.contactPerson }}</div>
                <div v-if="v.phone" class="font-mono">{{ v.phone }}</div>
                <div v-if="v.gstin" class="text-[11px] text-slate-400 font-mono">GSTIN: {{ v.gstin }}</div>
              </td>
              <td class="px-4 py-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300">
                ₹{{ formatMoney(v.summary?.totalBilled) }}
              </td>
              <td class="px-4 py-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300">
                ₹{{ formatMoney(v.summary?.totalPaid) }}
              </td>
              <td class="px-4 py-3 text-right">
                <span
                  v-if="(v.summary?.payableDue || 0) > 0"
                  class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
                >
                  ₹{{ formatMoney(v.summary.payableDue) }} Due
                </span>
                <span
                  v-else-if="(v.summary?.creditAvailable || 0) > 0"
                  class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                >
                  ₹{{ formatMoney(v.summary.creditAvailable) }} Advance
                </span>
                <span
                  v-else
                  class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                >
                  Settled
                </span>
              </td>
              <td class="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                <NuxtLink
                  :to="`/vendors/${v.id}`"
                  class="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold hover:bg-teal-100"
                >
                  Ledger
                </NuxtLink>
                <button
                  v-if="canManage"
                  type="button"
                  @click="openModal(v)"
                  class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  v-if="canManage"
                  type="button"
                  @click="archiveRow(v)"
                  class="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                >
                  Archive
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add/Edit Vendor Modal -->
    <UModal v-model="showModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">
            {{ editingId ? 'Edit Expense Vendor' : 'Add Expense Vendor' }}
          </h2>
          <button type="button" @click="showModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Vendor Name *</label>
              <input v-model="form.name" type="text" placeholder="e.g. KSEB / Landlord / Airtel" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Default Expense Header</label>
              <select v-model="form.defaultExpenseHeaderId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option :value="null">None</option>
                <option v-for="h in headers" :key="h.id" :value="h.id">{{ h.name }}</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Contact Person</label>
              <input v-model="form.contactPerson" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Phone</label>
              <input v-model="form.phone" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Email</label>
              <input v-model="form.email" type="email" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">GSTIN</label>
              <input v-model="form.gstin" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 uppercase" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Address</label>
            <input v-model="form.address" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="form.notes" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="formError" class="text-xs font-semibold text-rose-600">{{ formError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer">
            Cancel
          </button>
          <button type="button" :disabled="saving" @click="submitForm" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer">
            {{ saving ? 'Saving...' : editingId ? 'Update Vendor' : 'Save Vendor' }}
          </button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';

const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const canManage = computed(() =>
  authStore.hasPermission('expense.manage') || authStore.hasPermission('accounts.manage')
);

const loading = ref(false);
const saving = ref(false);
const search = ref('');
const vendors = ref<any[]>([]);
const headers = ref<any[]>([]);

const totalPayableDue = computed(() =>
  vendors.value.reduce((sum, v) => sum + Number(v.summary?.payableDue || 0), 0)
);
const totalAdvanceCredit = computed(() =>
  vendors.value.reduce((sum, v) => sum + Number(v.summary?.creditAvailable || 0), 0)
);

const showModal = ref(false);
const editingId = ref<number | null>(null);
const formError = ref('');
const form = reactive({
  name: '',
  defaultExpenseHeaderId: null as number | null,
  contactPerson: '',
  phone: '',
  email: '',
  gstin: '',
  address: '',
  notes: '',
});

const authHeaders = (): Record<string, string> => {
  const token = authStore.token || authStore.accessToken;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const formatMoney = (val: any) =>
  Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let searchTimer: any = null;
const debouncedFetch = () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(fetchVendors, 250);
};

const fetchVendors = async () => {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (search.value.trim()) params.set('search', search.value.trim());
    const res = await fetch(`${apiBase}/vendors?${params.toString()}`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      vendors.value = await res.json();
    }
  } finally {
    loading.value = false;
  }
};

const fetchHeaders = async () => {
  const res = await fetch(`${apiBase}/expense-headers`, { headers: authHeaders(), credentials: 'include' });
  if (res.ok) {
    const json = await res.json();
    headers.value = json.data || [];
  }
};

const openModal = (v?: any) => {
  formError.value = '';
  if (v) {
    editingId.value = v.id;
    form.name = v.name || '';
    form.defaultExpenseHeaderId = v.defaultExpenseHeaderId || null;
    form.contactPerson = v.contactPerson || '';
    form.phone = v.phone || '';
    form.email = v.email || '';
    form.gstin = v.gstin || '';
    form.address = v.address || '';
    form.notes = v.notes || '';
  } else {
    editingId.value = null;
    form.name = '';
    form.defaultExpenseHeaderId = null;
    form.contactPerson = '';
    form.phone = '';
    form.email = '';
    form.gstin = '';
    form.address = '';
    form.notes = '';
  }
  showModal.value = true;
};

const submitForm = async () => {
  formError.value = '';
  if (!form.name.trim()) {
    formError.value = 'Vendor name is required';
    return;
  }
  saving.value = true;
  try {
    const url = editingId.value ? `${apiBase}/vendors/${editingId.value}` : `${apiBase}/vendors`;
    const method = editingId.value ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      formError.value = err?.error?.message || 'Failed to save vendor';
      return;
    }
    showModal.value = false;
    await fetchVendors();
  } finally {
    saving.value = false;
  }
};

const archiveRow = async (v: any) => {
  if (!confirm(`Archive vendor "${v.name}"?`)) return;
  const res = await fetch(`${apiBase}/vendors/${v.id}`, {
    method: 'DELETE',
    headers: authHeaders(),
    credentials: 'include',
  });
  if (res.ok) {
    await fetchVendors();
  }
};

onMounted(async () => {
  await Promise.all([fetchHeaders(), fetchVendors()]);
});
</script>

