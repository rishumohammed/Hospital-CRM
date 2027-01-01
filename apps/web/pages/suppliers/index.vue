<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Suppliers</h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Manage Pharmacy &amp; Product suppliers and Lab Reagent &amp; Consumable suppliers in one place.
        </p>
      </div>

      <button
        v-if="canManageCurrentTab"
        type="button"
        @click="openModal()"
        class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm shadow-teal-600/20 transition cursor-pointer"
      >
        <UIcon name="i-heroicons-plus" class="w-4 h-4" />
        <span>Add {{ activeTab === 'lab' ? 'Lab' : activeTab === 'pharmacy' ? 'Pharmacy' : '' }} Supplier</span>
      </button>
    </div>

    <!-- Tabs & Search -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-center gap-2 flex-wrap">
        <button
          v-if="canViewPharmacy"
          type="button"
          @click="switchTab('pharmacy')"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer',
            activeTab === 'pharmacy'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
          ]"
        >
          Pharmacy Suppliers
        </button>
        <button
          v-if="canViewLab"
          type="button"
          @click="switchTab('lab')"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer',
            activeTab === 'lab'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
          ]"
        >
          Lab Suppliers
        </button>
        <button
          v-if="canViewPharmacy && canViewLab"
          type="button"
          @click="switchTab('all')"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer',
            activeTab === 'all'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
              : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
          ]"
        >
          All Suppliers
        </button>
      </div>

      <div class="relative w-full sm:w-72">
        <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          v-model="search"
          type="text"
          placeholder="Search name, contact, phone, GSTIN..."
          @input="debouncedFetch"
          class="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
        />
      </div>
    </div>

    <!-- Suppliers Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div v-if="loading" class="p-10 text-center text-sm text-slate-400">Loading suppliers...</div>
      <div v-else-if="suppliers.length === 0" class="p-12 text-center space-y-2">
        <UIcon name="i-heroicons-truck" class="w-10 h-10 text-slate-300 mx-auto" />
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">No suppliers found</p>
        <p class="text-xs text-slate-500">Click Add Supplier to create a Pharmacy or Lab supplier.</p>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Supplier</th>
              <th class="px-4 py-3">Type</th>
              <th class="px-4 py-3">Contact</th>
              <th class="px-4 py-3">GSTIN</th>
              <th class="px-4 py-3">Status</th>
              <th v-if="canManageCurrentTab" class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-for="s in suppliers" :key="s.id" class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition">
              <td class="px-4 py-3">
                <div class="font-semibold text-slate-900 dark:text-white">{{ s.name }}</div>
                <div v-if="s.address" class="text-xs text-slate-400 line-clamp-1">{{ s.address }}</div>
              </td>
              <td class="px-4 py-3">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[11px] font-bold uppercase',
                    s.supplierType === 'lab'
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                      : s.supplierType === 'both'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300'
                  ]"
                >
                  {{ s.supplierType || 'pharmacy' }}
                </span>
              </td>
              <td class="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                <div v-if="s.contactPerson" class="font-semibold">{{ s.contactPerson }}</div>
                <div v-if="s.phone" class="font-mono">{{ s.phone }}</div>
                <div v-if="s.email" class="text-slate-400">{{ s.email }}</div>
              </td>
              <td class="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">{{ s.gstin || '—' }}</td>
              <td class="px-4 py-3">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                    s.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                  ]"
                >
                  {{ s.active ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td v-if="canManageCurrentTab" class="px-4 py-3 text-right space-x-2">
                <button
                  type="button"
                  @click="openModal(s)"
                  class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  @click="archiveRow(s)"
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

    <!-- Add/Edit Supplier Modal -->
    <UModal v-model="showModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">
            {{ editingId ? 'Edit Supplier' : 'Add Supplier' }}
          </h2>
          <button type="button" @click="showModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Supplier Name *</label>
              <input v-model="form.name" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Supplier Type *</label>
              <select v-model="form.supplierType" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option value="pharmacy">Pharmacy / Products</option>
                <option value="lab">Lab / Diagnostics</option>
                <option value="both">Both (Pharmacy &amp; Lab)</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Contact Person</label>
              <input v-model="form.contactPerson" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Phone</label>
              <input v-model="form.phone" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Email</label>
              <input v-model="form.email" type="email" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">GSTIN</label>
              <input v-model="form.gstin" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 uppercase" />
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Address</label>
            <textarea v-model="form.address" rows="2" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"></textarea>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="form.notes" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="formError" class="text-xs font-semibold text-rose-600">{{ formError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button type="button" :disabled="saving" @click="saveSupplier" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50">
            {{ saving ? 'Saving...' : 'Save Supplier' }}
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

const canViewPharmacy = computed(() => authStore.hasPermission('supplier.view') || authStore.hasPermission('supplier.manage'));
const canViewLab = computed(() => authStore.hasPermission('lab_supplier.view') || authStore.hasPermission('lab_supplier.manage'));

const activeTab = ref<'pharmacy' | 'lab' | 'all'>(canViewPharmacy.value ? 'pharmacy' : 'lab');
const canManageCurrentTab = computed(() => {
  if (activeTab.value === 'lab') return authStore.hasPermission('lab_supplier.manage');
  if (activeTab.value === 'pharmacy') return authStore.hasPermission('supplier.manage');
  return authStore.hasPermission('supplier.manage') || authStore.hasPermission('lab_supplier.manage');
});

const loading = ref(false);
const saving = ref(false);
const search = ref('');
const suppliers = ref<any[]>([]);
const showModal = ref(false);
const editingId = ref<number | null>(null);
const formError = ref('');

const form = reactive({
  name: '',
  supplierType: 'pharmacy' as 'pharmacy' | 'lab' | 'both',
  contactPerson: '',
  phone: '',
  email: '',
  gstin: '',
  address: '',
  notes: '',
});

let timer: any = null;
function debouncedFetch() {
  clearTimeout(timer);
  timer = setTimeout(fetchSuppliers, 250);
}

function switchTab(tab: 'pharmacy' | 'lab' | 'all') {
  activeTab.value = tab;
  fetchSuppliers();
}

async function fetchSuppliers() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (activeTab.value !== 'all') params.set('type', activeTab.value);
    if (search.value.trim()) params.set('search', search.value.trim());
    const qs = params.toString();
    const res: any = await api.get(`/suppliers${qs ? `?${qs}` : ''}`);
    suppliers.value = Array.isArray(res) ? res : [];
  } finally {
    loading.value = false;
  }
}

function openModal(row?: any) {
  formError.value = '';
  if (row) {
    editingId.value = row.id;
    form.name = row.name || '';
    form.supplierType = row.supplierType || 'pharmacy';
    form.contactPerson = row.contactPerson || '';
    form.phone = row.phone || '';
    form.email = row.email || '';
    form.gstin = row.gstin || '';
    form.address = row.address || '';
    form.notes = row.notes || '';
  } else {
    editingId.value = null;
    form.name = '';
    form.supplierType = activeTab.value === 'lab' ? 'lab' : 'pharmacy';
    form.contactPerson = '';
    form.phone = '';
    form.email = '';
    form.gstin = '';
    form.address = '';
    form.notes = '';
  }
  showModal.value = true;
}

async function saveSupplier() {
  if (!form.name.trim()) {
    formError.value = 'Supplier name is required';
    return;
  }
  saving.value = true;
  formError.value = '';
  try {
    if (editingId.value) {
      await api.patch(`/suppliers/${editingId.value}`, { ...form });
    } else {
      await api.post('/suppliers', { ...form });
    }
    showModal.value = false;
    await fetchSuppliers();
  } catch (err: any) {
    formError.value = err?.data?.error?.message || err?.message || 'Failed to save supplier';
  } finally {
    saving.value = false;
  }
}

async function archiveRow(row: any) {
  if (!confirm(`Archive supplier "${row.name}"?`)) return;
  await api.delete(`/suppliers/${row.id}`);
  await fetchSuppliers();
}

onMounted(fetchSuppliers);
</script>
