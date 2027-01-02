<template>
  <div class="space-y-6 max-w-6xl mx-auto pb-12">
    <!-- Top Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/invoices"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
        >
          <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
          Back to Invoices
        </NuxtLink>
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Create Invoice</h1>
          <p class="text-xs text-slate-500">Create a manual multi-item invoice or generate one from an Order, Case, or Lab.</p>
        </div>
      </div>
    </div>

    <!-- Source Type Selector -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
      <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Invoice Source</div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          v-for="src in sourceTypes"
          :key="src.value"
          type="button"
          @click="selectSourceType(src.value)"
          :class="[
            'px-4 py-2.5 rounded-xl border text-xs font-semibold transition text-center',
            createForm.invoiceType === src.value
              ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 ring-2 ring-teal-500/20'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
          ]"
        >
          {{ src.label }}
        </button>
      </div>

      <!-- Link Source Picker (for order / case_billing / lab) -->
      <div v-if="createForm.invoiceType !== 'manual'" class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-2">
        <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300">
          Select {{ formatType(createForm.invoiceType) }} to auto-fill items &amp; party details
        </label>
        <div class="relative">
          <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="sourceSearch"
            type="text"
            placeholder="Search & select by ID, name, or number..."
            class="w-full pl-9 pr-9 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            @focus="showSourceDropdown = true"
            @blur="closeSourceDropdown"
            @input="onSourceSearchInput"
          />
          <button
            v-if="sourceSearch || selectedSourceId"
            type="button"
            @mousedown.prevent="clearSelectedSource"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
            title="Clear selection"
          >
            ✕
          </button>

          <div
            v-if="showSourceDropdown"
            class="absolute z-30 left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg divide-y divide-slate-100 dark:divide-slate-700/60"
          >
            <div v-if="sourceOptions.length === 0" class="px-3.5 py-3 text-xs text-slate-400 text-center">
              No matching records found
            </div>
            <button
              v-for="opt in sourceOptions"
              :key="opt.id"
              type="button"
              @mousedown.prevent="selectSourceOption(opt)"
              :class="[
                'w-full text-left px-3.5 py-2.5 text-sm hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors cursor-pointer flex items-center justify-between gap-2',
                selectedSourceId === opt.id ? 'bg-teal-50/80 dark:bg-teal-950/50 font-semibold text-teal-700 dark:text-teal-300' : 'text-slate-800 dark:text-slate-200'
              ]"
            >
              <span class="truncate">{{ opt.label }}</span>
              <UIcon v-if="selectedSourceId === opt.id" name="i-heroicons-check" class="w-4 h-4 text-teal-600 flex-shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Manual Party & Line Items -->
    <template v-if="createForm.invoiceType === 'manual'">
      <!-- Party & Dates -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
        <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Party &amp; Billing Details</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Party / Patient Name *</label>
            <input
              v-model="createForm.partyName"
              type="text"
              placeholder="Full name"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Phone</label>
            <input
              v-model="createForm.partyPhone"
              type="text"
              placeholder="10-digit phone"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Party GSTIN (optional)</label>
            <input
              v-model="createForm.partyGstin"
              type="text"
              placeholder="22AAAAA0000A1Z5"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 uppercase font-mono"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Due Date</label>
            <input
              v-model="createForm.dueDate"
              type="date"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
        </div>
      </div>

      <!-- Line Items Table -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Line Items</span>
            <span class="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 text-xs font-bold font-mono">
              {{ createForm.items.length }} {{ createForm.items.length === 1 ? 'item' : 'items' }}
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div v-if="treatmentPackages.length > 0" class="flex items-center gap-1.5">
              <select
                v-model="selectedPackageId"
                class="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
              >
                <option :value="null">-- Load Treatment Package --</option>
                <option v-for="pkg in treatmentPackages" :key="pkg.id" :value="pkg.id">
                  {{ pkg.name }} ({{ pkg.durationDays }}d • ₹{{ Number(pkg.totalPrice || 0).toLocaleString('en-IN') }})
                </option>
              </select>
              <button
                type="button"
                :disabled="!selectedPackageId"
                @click="applySelectedPackage"
                class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40 transition"
              >
                + Apply Package
              </button>
            </div>
            <button
              type="button"
              @click="addMultipleLineItems(5)"
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            >
              + Add 5 Rows
            </button>
            <button
              type="button"
              @click="addLineItem"
              class="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-900/40 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100 transition"
            >
              + Add Item
            </button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr class="border-b border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th class="px-4 py-2.5 w-10">#</th>
                <th class="px-3 py-2.5">Description *</th>
                <th class="px-3 py-2.5 w-28">HSN / SAC</th>
                <th class="px-3 py-2.5 w-24">Qty</th>
                <th class="px-3 py-2.5 w-32">Unit Price (₹)</th>
                <th class="px-3 py-2.5 w-28">Discount (₹)</th>
                <th class="px-3 py-2.5 w-24">GST %</th>
                <th class="px-3 py-2.5 w-32 text-right">Amount (₹)</th>
                <th class="px-3 py-2.5 w-12"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
              <tr v-for="(item, idx) in createForm.items" :key="idx" class="hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                <td class="px-4 py-2.5 font-mono text-slate-400">{{ idx + 1 }}</td>
                <td class="px-3 py-2.5">
                  <input
                    v-model="item.description"
                    placeholder="Item / service description *"
                    class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </td>
                <td class="px-3 py-2.5">
                  <input
                    v-model="item.hsnSac"
                    placeholder="HSN/SAC"
                    class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
                  />
                </td>
                <td class="px-3 py-2.5">
                  <input
                    v-model.number="item.quantity"
                    type="number"
                    min="1"
                    class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-center font-bold"
                  />
                </td>
                <td class="px-3 py-2.5">
                  <input
                    v-model.number="item.unitPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-right font-mono"
                  />
                </td>
                <td class="px-3 py-2.5">
                  <input
                    v-model.number="item.discount"
                    type="number"
                    min="0"
                    step="0.01"
                    class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-right font-mono"
                  />
                </td>
                <td class="px-3 py-2.5">
                  <select
                    v-model.number="item.gstRate"
                    class="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  >
                    <option :value="0">0%</option>
                    <option :value="5">5%</option>
                    <option :value="12">12%</option>
                    <option :value="18">18%</option>
                    <option :value="28">28%</option>
                  </select>
                </td>
                <td class="px-3 py-2.5 text-right font-mono font-semibold text-slate-800 dark:text-slate-100">
                  ₹{{ formatMoney(lineAmount(item)) }}
                </td>
                <td class="px-3 py-2.5 text-center">
                  <button
                    v-if="createForm.items.length > 1"
                    type="button"
                    @click="createForm.items.splice(idx, 1)"
                    class="text-rose-500 hover:text-rose-700 font-bold px-1.5 py-1"
                    title="Remove item"
                  >
                    ×
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="px-5 py-3 border-t border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-900/30">
          <button
            type="button"
            @click="addLineItem"
            class="text-xs font-semibold text-teal-600 hover:underline"
          >
            + Add Another Item
          </button>

          <div class="flex items-center gap-6 text-xs">
            <div class="text-slate-500">
              Estimated Total:
              <span class="ml-1.5 text-base font-bold font-mono text-slate-900 dark:text-white">
                ₹{{ formatMoney(estimatedGrandTotal) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Package Coverage (Always Paid) -->
    <div
      v-if="['manual', 'case_billing', 'lab'].includes(createForm.invoiceType)"
      class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-3"
    >
      <label class="flex items-start gap-2.5 cursor-pointer">
        <input
          v-model="createForm.coveredByPackage"
          type="checkbox"
          class="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        <div>
          <div class="text-sm font-bold text-slate-900 dark:text-white">
            Covered under Patient Package (Always Paid)
          </div>
          <div class="text-xs text-slate-500">
            Select a package if this bill is included in the patient's treatment package. It will be marked Paid (₹0.00 due) with no extra cashflow entry.
          </div>
        </div>
      </label>

      <div v-if="createForm.coveredByPackage" class="space-y-3 pt-1">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div v-if="availableCasePackages.length > 0">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Patient's Assigned Case Package
            </label>
            <select
              v-model="createForm.coveredCasePackageId"
              @change="onCoveredCasePackageChange"
              class="w-full px-3 py-2 text-sm rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30"
            >
              <option :value="null">-- Select Assigned Package --</option>
              <option v-for="cp in availableCasePackages" :key="cp.id" :value="cp.id">
                {{ cp.packageName }} ({{ cp.days }}d • ₹{{ formatMoney(cp.totalAmount) }})
              </option>
            </select>
          </div>

          <div v-if="treatmentPackages.length > 0">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {{ availableCasePackages.length > 0 ? 'Or Select Package Template' : 'Select Package' }}
            </label>
            <select
              v-model="createForm.coveredPackageName"
              @change="onCoveredTemplateChange"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option :value="null">-- Select Package --</option>
              <option v-for="pkg in treatmentPackages" :key="pkg.id" :value="pkg.name">
                {{ pkg.name }} ({{ pkg.durationDays }}d • ₹{{ formatMoney(pkg.totalPrice) }})
              </option>
            </select>
          </div>
        </div>

        <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-medium">
          ✓ Everything under this package is included — this invoice will be marked <strong>Paid</strong> with <strong>₹0.00 balance due</strong> and no duplicate cash inflow in Accounts.
        </div>
      </div>
    </div>

    <!-- Notes & Submit Bar -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Due Date (optional)</label>
          <input
            v-if="createForm.invoiceType !== 'manual'"
            v-model="createForm.dueDate"
            type="date"
            class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
          <p v-else class="text-xs text-slate-400 pt-2">Set in Party &amp; Billing Details above.</p>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
          <input
            v-model="createForm.notes"
            type="text"
            placeholder="Optional invoice notes..."
            class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
        </div>
      </div>

      <p v-if="formError" class="text-xs font-semibold text-rose-600">{{ formError }}</p>

      <div class="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-700">
        <NuxtLink
          to="/invoices"
          class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
        >
          Cancel
        </NuxtLink>
        <button
          type="button"
          :disabled="isSubmitting"
          @click="submitCreateInvoice"
          class="px-6 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50 transition"
        >
          {{ isSubmitting ? 'Creating...' : 'Create Invoice' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';

const authStore = useAuthStore();
const router = useRouter();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase;

const sourceTypes = [
  { label: 'Manual Invoice', value: 'manual' },
  { label: 'From Order', value: 'order' },
  { label: 'From Case', value: 'case_billing' },
  { label: 'From Lab', value: 'lab' },
];

const isSubmitting = ref(false);
const formError = ref('');
const sourceSearch = ref('');
const sourceOptions = ref<any[]>([]);
const selectedSourceId = ref<number | null>(null);
const selectedSourceOption = ref<any>(null);
const showSourceDropdown = ref(false);

function onSourceSearchInput() {
  selectedSourceId.value = null;
  selectedSourceOption.value = null;
  showSourceDropdown.value = true;
  debouncedFetchSources();
}

function selectSourceOption(opt: any) {
  selectedSourceId.value = opt.id;
  selectedSourceOption.value = opt;
  sourceSearch.value = opt.label;
  showSourceDropdown.value = false;

  if (opt.casePackages && opt.casePackages.length > 0) {
    const activeCp = opt.casePackages[0];
    createForm.coveredByPackage = true;
    createForm.coveredCasePackageId = activeCp.id;
    createForm.coveredPackageName = activeCp.packageName;
  } else {
    createForm.coveredByPackage = false;
    createForm.coveredCasePackageId = null;
    createForm.coveredPackageName = null;
  }
}

function clearSelectedSource() {
  selectedSourceId.value = null;
  selectedSourceOption.value = null;
  sourceSearch.value = '';
  createForm.coveredByPackage = false;
  createForm.coveredCasePackageId = null;
  createForm.coveredPackageName = null;
  showSourceDropdown.value = true;
  fetchSourceOptions();
}

function closeSourceDropdown() {
  setTimeout(() => {
    showSourceDropdown.value = false;
  }, 150);
}
const treatmentPackages = ref<any[]>([]);
const selectedPackageId = ref<number | null>(null);

const localToday = () => new Date().toLocaleDateString('en-CA');

const createForm = reactive({
  invoiceType: 'manual' as 'manual' | 'order' | 'case_billing' | 'lab',
  partyName: '',
  partyPhone: '',
  partyGstin: '',
  dueDate: localToday(),
  notes: '',
  coveredByPackage: false,
  coveredCasePackageId: null as number | null,
  coveredPackageName: null as string | null,
  items: [{ description: '', hsnSac: '', quantity: 1, unitPrice: 0, gstRate: 0, discount: 0, taxInclusive: true }],
});

const availableCasePackages = computed(() => selectedSourceOption.value?.casePackages || []);

const onCoveredCasePackageChange = () => {
  const cp = availableCasePackages.value.find((p: any) => p.id === createForm.coveredCasePackageId);
  if (cp) {
    createForm.coveredPackageName = cp.packageName;
  }
};

const onCoveredTemplateChange = () => {
  if (createForm.coveredPackageName) {
    createForm.coveredCasePackageId = null;
  }
};

const authHeaders = (): Record<string, string> => {
  const token = authStore.token || authStore.accessToken;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const formatMoney = (val: any) =>
  Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatType = (t: string) => {
  const map: Record<string, string> = {
    case_billing: 'Clinical Case',
    order: 'Order / Pharmacy',
    lab: 'Lab Test',
    pharmacy: 'Pharmacy',
    manual: 'Manual',
  };
  return map[t] || t;
};

const lineAmount = (item: any) => {
  const gross = Math.max(0, (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0) - (Number(item.discount) || 0));
  return gross;
};

const estimatedGrandTotal = computed(() =>
  createForm.items.reduce((sum, item) => sum + lineAmount(item), 0)
);

const selectSourceType = (type: any) => {
  createForm.invoiceType = type;
  selectedSourceId.value = null;
  selectedSourceOption.value = null;
  createForm.coveredByPackage = false;
  createForm.coveredCasePackageId = null;
  createForm.coveredPackageName = null;
  if (type !== 'manual') {
    fetchSourceOptions();
  }
};

let sourceSearchTimer: any = null;
const debouncedFetchSources = () => {
  clearTimeout(sourceSearchTimer);
  sourceSearchTimer = setTimeout(fetchSourceOptions, 200);
};

const fetchSourceOptions = async () => {
  const params = new URLSearchParams({ type: createForm.invoiceType });
  if (sourceSearch.value.trim()) params.set('search', sourceSearch.value.trim());
  const res = await fetch(`${apiBase}/invoices/sources?${params.toString()}`, {
    headers: authHeaders(),
    credentials: 'include',
  });
  if (res.ok) {
    const json = await res.json();
    sourceOptions.value = json.data || [];
  }
};

const addLineItem = () => {
  createForm.items.push({ description: '', hsnSac: '', quantity: 1, unitPrice: 0, gstRate: 0, discount: 0, taxInclusive: true });
};

const addMultipleLineItems = (count: number) => {
  for (let i = 0; i < count; i++) {
    addLineItem();
  }
};

const fetchTreatmentPackages = async () => {
  try {
    const res = await fetch(`${apiBase}/treatment-packages`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      const json = await res.json();
      treatmentPackages.value = json.data || [];
    }
  } catch {
    treatmentPackages.value = [];
  }
};

const applySelectedPackage = () => {
  const pkg = treatmentPackages.value.find((p) => p.id === selectedPackageId.value);
  if (!pkg) return;

  const newRows =
    pkg.items && pkg.items.length > 0
      ? pkg.items.map((it: any) => ({
          description: it.description,
          hsnSac: it.hsnSac || pkg.sacCode || '999311',
          quantity: Number(it.quantity || 1),
          unitPrice: Number(it.unitPrice || 0),
          gstRate: Number(it.gstRate || 0),
          discount: 0,
          taxInclusive: it.taxInclusive !== false,
        }))
      : [
          {
            description: `${pkg.name} (${pkg.durationDays} ${pkg.durationDays === 1 ? 'day' : 'days'})`,
            hsnSac: pkg.sacCode || '999311',
            quantity: 1,
            unitPrice: Number(pkg.totalPrice || 0),
            gstRate: Number(pkg.gstRate || 0),
            discount: 0,
            taxInclusive: pkg.taxInclusive !== false,
          },
        ];

  const isSingleBlankRow =
    createForm.items.length === 1 &&
    !createForm.items[0].description.trim() &&
    Number(createForm.items[0].unitPrice || 0) === 0;

  if (isSingleBlankRow) {
    createForm.items.splice(0, 1, ...newRows);
  } else {
    createForm.items.push(...newRows);
  }

  if (!createForm.notes.trim() && pkg.name) {
    createForm.notes = `Package: ${pkg.name}`;
  }
  selectedPackageId.value = null;
};

onMounted(fetchTreatmentPackages);

const submitCreateInvoice = async () => {
  formError.value = '';
  const payload: any = {
    invoiceType: createForm.invoiceType,
    notes: createForm.notes || undefined,
    dueDate: createForm.dueDate || undefined,
    coveredByPackage: createForm.coveredByPackage,
    coveredCasePackageId: createForm.coveredByPackage ? createForm.coveredCasePackageId : null,
    coveredPackageName: createForm.coveredByPackage ? createForm.coveredPackageName : null,
  };

  if (createForm.invoiceType === 'manual') {
    if (!createForm.partyName.trim()) {
      formError.value = 'Party name is required';
      return;
    }
    const validItems = createForm.items.filter((i) => i.description.trim());
    if (validItems.length === 0) {
      formError.value = 'Add at least one item with a description';
      return;
    }
    payload.partyName = createForm.partyName.trim();
    payload.partyPhone = createForm.partyPhone || undefined;
    payload.partyGstin = createForm.partyGstin || undefined;
    payload.items = validItems;
  } else {
    if (!selectedSourceId.value) {
      formError.value = 'Please select a source record';
      return;
    }
    if (createForm.invoiceType === 'order') payload.orderId = selectedSourceId.value;
    if (createForm.invoiceType === 'case_billing') payload.caseId = selectedSourceId.value;
    if (createForm.invoiceType === 'lab') payload.labInvestigationId = selectedSourceId.value;
  }

  isSubmitting.value = true;
  try {
    const res = await fetch(`${apiBase}/invoices`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      formError.value = err?.error?.message || 'Failed to create invoice';
      return;
    }
    const created = await res.json().catch(() => null);
    const createdId = created?.data?.id || created?.id;
    await router.push(createdId ? `/invoices/${createdId}` : '/invoices');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

