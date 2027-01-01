<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Purchases</h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Manage Pharmacy &amp; Product purchase bills and Lab reagent/consumable purchase entries.
        </p>
      </div>

      <NuxtLink
        v-if="canViewSuppliers"
        to="/suppliers"
        class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs self-start sm:self-auto"
      >
        Manage Suppliers
      </NuxtLink>
    </div>

    <!-- Tabs -->
    <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
      <button
        v-if="canViewPharmacy"
        type="button"
        @click="activeTab = 'pharmacy'"
        :class="[
          'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer',
          activeTab === 'pharmacy'
            ? 'bg-teal-600 text-white shadow-sm'
            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
        ]"
      >
        <UIcon name="i-heroicons-shopping-bag" class="w-4 h-4" />
        <span>Pharmacy Purchases</span>
      </button>

      <button
        v-if="canViewLab"
        type="button"
        @click="activeTab = 'lab'"
        :class="[
          'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer',
          activeTab === 'lab'
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
        ]"
      >
        <UIcon name="i-heroicons-beaker" class="w-4 h-4" />
        <span>Lab Purchases</span>
      </button>
    </div>

    <PharmacyPurchasesTab v-if="activeTab === 'pharmacy' && canViewPharmacy" />
    <LabPurchasesTab v-else-if="activeTab === 'lab' && canViewLab" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useAuthStore } from '~/stores/auth';
import PharmacyPurchasesTab from '~/components/purchases/PharmacyPurchasesTab.vue';
import LabPurchasesTab from '~/components/purchases/LabPurchasesTab.vue';

const authStore = useAuthStore();
const route = useRoute();

const canViewPharmacy = computed(
  () =>
    authStore.hasPermission('purchase.view') ||
    authStore.hasPermission('purchase.create') ||
    authStore.hasPermission('purchase.manage')
);
const canViewLab = computed(
  () =>
    authStore.hasPermission('lab_purchase.view') ||
    authStore.hasPermission('lab_purchase.create') ||
    authStore.hasPermission('lab_purchase.manage')
);
const canViewSuppliers = computed(
  () =>
    authStore.hasPermission('supplier.view') ||
    authStore.hasPermission('supplier.manage') ||
    authStore.hasPermission('lab_supplier.view') ||
    authStore.hasPermission('lab_supplier.manage')
);

const activeTab = ref<'pharmacy' | 'lab'>(
  route.query.tab === 'lab' || !canViewPharmacy.value ? 'lab' : 'pharmacy'
);
</script>

