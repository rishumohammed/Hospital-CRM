<template>
  <div class="p-6 max-w-6xl mx-auto space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 text-xs text-slate-500 mb-1">
          <NuxtLink to="/products" class="hover:text-teal-600">Products</NuxtLink>
          <span>/</span>
          <span class="text-slate-800 dark:text-slate-200 font-semibold">Suppliers</span>
        </div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Supplier Directory</h1>
        <p class="text-xs text-slate-500 mt-0.5">Manage medicine &amp; product suppliers, GSTIN, and contact details.</p>
      </div>

      <div class="flex items-center gap-2">
        <NuxtLink
          to="/products/purchases"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
        >
          Purchase Entries
        </NuxtLink>
        <button
          type="button"
          @click="openModal()"
          class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm cursor-pointer"
        >
          + Add Supplier
        </button>
      </div>
    </div>

    <!-- Search Bar -->
    <div class="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3">
      <input
        v-model="search"
        @keyup.enter="fetchSuppliers"
        type="text"
        placeholder="Search by supplier name, contact person, phone, or GSTIN..."
        class="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
      />
      <button
        type="button"
        @click="fetchSuppliers"
        class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-semibold cursor-pointer"
      >
        Search
      </button>
    </div>

    <!-- Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-4">Supplier Name</th>
              <th class="py-3 px-3">Contact Person</th>
              <th class="py-3 px-3">Phone</th>
              <th class="py-3 px-3">GSTIN</th>
              <th class="py-3 px-3 text-center">Batches</th>
              <th class="py-3 px-3 text-center">Purchases</th>
              <th class="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="7" class="py-8 text-center text-slate-400">Loading suppliers...</td>
            </tr>
            <tr v-else-if="suppliers.length === 0">
              <td colspan="7" class="py-8 text-center text-slate-400">No suppliers found.</td>
            </tr>
            <tr v-else v-for="s in suppliers" :key="s.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-750/40">
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-900 dark:text-slate-100">{{ s.name }}</div>
                <div v-if="s.address" class="text-[11px] text-slate-400 truncate max-w-xs">{{ s.address }}</div>
              </td>
              <td class="py-3 px-3 text-slate-600 dark:text-slate-300">{{ s.contactPerson || '—' }}</td>
              <td class="py-3 px-3 font-mono text-slate-600 dark:text-slate-300">{{ s.phone || '—' }}</td>
              <td class="py-3 px-3 font-mono text-slate-600 dark:text-slate-300">{{ s.gstin || '—' }}</td>
              <td class="py-3 px-3 text-center font-semibold text-slate-700 dark:text-slate-200">{{ s._count?.batches || 0 }}</td>
              <td class="py-3 px-3 text-center font-semibold text-teal-600">{{ s._count?.purchases || 0 }}</td>
              <td class="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                <button
                  type="button"
                  @click="openModal(s)"
                  class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  @click="archiveSupplierRow(s)"
                  class="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer"
                >
                  Archive
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add/Edit Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">
            {{ editingId ? 'Edit Supplier' : 'Add Supplier' }}
          </h3>
          <button type="button" @click="showModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>

        <form @submit.prevent="saveSupplier" class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Supplier Name *</label>
            <input v-model="form.name" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Contact Person</label>
              <input v-model="form.contactPerson" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Phone</label>
              <input v-model="form.phone" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Email</label>
              <input v-model="form.email" type="email" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">GSTIN</label>
              <input v-model="form.gstin" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm uppercase" />
            </div>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Address</label>
            <textarea v-model="form.address" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="form.notes" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm" />
          </div>
          <div v-if="formError" class="text-rose-600 font-semibold">{{ formError }}</div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" @click="showModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer">Cancel</button>
            <button type="submit" :disabled="saving" class="px-4 py-2 rounded-xl bg-teal-600 text-white font-semibold cursor-pointer disabled:opacity-50">
              {{ saving ? 'Saving...' : 'Save Supplier' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuthStore } from '../../stores/auth';

const authStore = useAuthStore();
const config = useRuntimeConfig();
const rawApi = config.public.apiBase || '/api/v1';
const apiBase = rawApi.endsWith('/api/v1') ? rawApi : `${rawApi.replace(/\/+$/, '')}/api/v1`;

const suppliers = ref<any[]>([]);
const loading = ref(false);
const search = ref('');
const showModal = ref(false);
const saving = ref(false);
const formError = ref('');
const editingId = ref<number | null>(null);
const form = ref({
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  gstin: '',
  address: '',
  notes: '',
});

function authHeaders() {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = authStore.token || authStore.accessToken;
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

async function fetchSuppliers() {
  loading.value = true;
  try {
    const qs = search.value.trim() ? `?search=${encodeURIComponent(search.value.trim())}` : '';
    const res = await fetch(`${apiBase}/suppliers${qs}`, { headers: authHeaders(), credentials: 'include' });
    if (res.ok) suppliers.value = await res.json();
  } finally {
    loading.value = false;
  }
}

function openModal(s?: any) {
  formError.value = '';
  if (s) {
    editingId.value = s.id;
    form.value = {
      name: s.name || '',
      contactPerson: s.contactPerson || '',
      phone: s.phone || '',
      email: s.email || '',
      gstin: s.gstin || '',
      address: s.address || '',
      notes: s.notes || '',
    };
  } else {
    editingId.value = null;
    form.value = { name: '', contactPerson: '', phone: '', email: '', gstin: '', address: '', notes: '' };
  }
  showModal.value = true;
}

async function saveSupplier() {
  saving.value = true;
  formError.value = '';
  try {
    const url = editingId.value ? `${apiBase}/suppliers/${editingId.value}` : `${apiBase}/suppliers`;
    const method = editingId.value ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(form.value),
    });
    const data = await res.json();
    if (!res.ok) {
      formError.value = data?.error?.message || data?.message || 'Failed to save supplier';
      return;
    }
    showModal.value = false;
    await fetchSuppliers();
  } finally {
    saving.value = false;
  }
}

async function archiveSupplierRow(s: any) {
  if (!confirm(`Archive supplier "${s.name}"?`)) return;
  const res = await fetch(`${apiBase}/suppliers/${s.id}`, {
    method: 'DELETE',
    headers: authHeaders(),
    credentials: 'include',
  });
  if (res.ok) await fetchSuppliers();
}

onMounted(fetchSuppliers);
</script>

