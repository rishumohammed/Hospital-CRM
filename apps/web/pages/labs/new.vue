<template>
  <div class="space-y-6 max-w-6xl mx-auto pb-16">
    <!-- Top Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/labs"
          class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
        >
          <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
          <span>Back to Labs</span>
        </NuxtLink>
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Order New Lab Investigation
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Select a patient or walk-in and add one or more diagnostic tests or scans
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <NuxtLink
          to="/labs"
          class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-xs"
        >
          Cancel
        </NuxtLink>
        <button
          type="button"
          @click="submitOrderLab"
          :disabled="savingOrder || selectedOrderTests.length === 0"
          class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-semibold text-xs shadow-md shadow-teal-500/20 active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          {{
            savingOrder
              ? 'Placing Order...'
              : selectedOrderTests.length > 1
                ? `Confirm Lab Order (${selectedOrderTests.length} Tests)`
                : 'Confirm Lab Order'
          }}
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Left Column: Patient & Order Details -->
      <div class="lg:col-span-5 space-y-5">
        <!-- Patient Selection Card -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4 shadow-2xs">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">1. Patient *</h2>
            <div class="inline-flex rounded-lg bg-slate-100 dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                @click="orderPatientMode = 'existing'"
                :class="orderPatientMode === 'existing' ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm' : 'text-slate-500'"
                class="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer"
              >
                Existing Case
              </button>
              <button
                type="button"
                @click="orderPatientMode = 'walk_in'"
                :class="orderPatientMode === 'walk_in' ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm' : 'text-slate-500'"
                class="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer"
              >
                Walk-In / Lab Only
              </button>
            </div>
          </div>

          <div
            v-if="orderPatientMode === 'walk_in'"
            class="space-y-3 p-3.5 rounded-xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800/60"
          >
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Patient Name *</label>
              <input
                v-model="walkInLabForm.name"
                type="text"
                placeholder="e.g. Bushra K"
                class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Mobile Number *</label>
              <input
                v-model="walkInLabForm.mobile"
                type="tel"
                placeholder="e.g. 9876543210"
                class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-mono"
              />
            </div>
            <div v-if="branches.length > 0">
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Branch</label>
              <select
                v-model="selectedBranchId"
                class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs"
              >
                <option value="">Default Branch</option>
                <option v-for="b in branches" :key="b.id" :value="String(b.id)">{{ b.name }}</option>
              </select>
            </div>
          </div>

          <div
            v-else-if="selectedCaseInfo"
            class="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/60 flex items-center justify-between gap-3"
          >
            <div class="min-w-0">
              <div class="font-bold text-teal-900 dark:text-teal-200 text-sm truncate">
                {{ selectedCaseInfo.patient?.name || 'Patient' }} (Case #{{ selectedCaseInfo.id }})
              </div>
              <div class="text-xs text-teal-700 dark:text-teal-300 mt-0.5">
                UHID: {{ selectedCaseInfo.patient?.patientCode || 'N/A' }} • {{ selectedCaseInfo.branch?.name || 'Branch' }}
              </div>
            </div>
            <button
              type="button"
              @click="clearSelectedCase"
              class="text-xs text-rose-600 dark:text-rose-400 hover:underline font-semibold cursor-pointer shrink-0"
            >
              Change
            </button>
          </div>

          <div v-else class="space-y-2">
            <div class="relative">
              <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                v-model="caseSearchQuery"
                @input="searchCasesForOrder"
                type="text"
                placeholder="Type patient name, UHID, or phone to search case..."
                class="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 text-xs"
              />
            </div>

            <div
              v-if="isSearchingCases"
              class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-500"
            >
              Searching patient cases...
            </div>
            <div
              v-else-if="caseSearchResults.length > 0"
              class="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg divide-y divide-slate-100 dark:divide-slate-700/60"
            >
              <button
                type="button"
                v-for="c in caseSearchResults"
                :key="c.id"
                @click="selectCaseForOrder(c)"
                class="w-full text-left p-2.5 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors flex items-center justify-between cursor-pointer"
              >
                <div>
                  <span class="font-semibold text-slate-800 dark:text-slate-200 text-xs">{{ c.patient?.name }}</span>
                  <span class="text-[11px] text-teal-700 dark:text-teal-300 ml-1.5 font-mono">(Case #{{ c.id }})</span>
                </div>
                <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                  {{ c.patient?.patientCode || c.patient?.mobileNorm || '' }}
                </span>
              </button>
            </div>
            <div
              v-else-if="hasSearchedCases && caseSearchQuery.trim().length >= 2"
              class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-500"
            >
              No matching patient cases found.
            </div>

            <div class="flex items-center gap-2 pt-1 text-xs text-slate-400">
              <span>Or enter numeric Case ID:</span>
              <input
                v-model="orderForm.caseId"
                type="number"
                placeholder="e.g. 101"
                class="w-28 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-slate-800 dark:text-slate-200 text-xs"
              />
            </div>
          </div>
        </div>

        <!-- Lab Provider & Clinical Notes Card -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4 shadow-2xs">
          <h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">2. Clinical Notes &amp; Provider</h2>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Provider</label>
            <select
              v-model="orderForm.provider"
              class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs"
            >
              <option value="in_house">In-House Lab</option>
              <option value="referral_partner">Referral Partner Lab</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Clinical Indications &amp; Reason
            </label>
            <textarea
              v-model="orderForm.clinicalNotes"
              rows="3"
              placeholder="Clinical reason, symptoms, or baseline parameters needed..."
              class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs resize-none"
            ></textarea>
          </div>
        </div>
      </div>

      <!-- Right Column: Multi-Test Picker & Selected Tests -->
      <div class="lg:col-span-7">
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4 shadow-2xs">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">3. Tests &amp; Scans *</h2>
            <span v-if="selectedOrderTests.length > 0" class="text-xs font-bold text-teal-700 dark:text-teal-400">
              {{ selectedOrderTests.length }} selected · Total ₹{{ selectedOrderTotal.toFixed(2) }}
            </span>
          </div>

          <!-- Search & Add Single Combobox -->
          <div class="relative">
            <div class="relative">
              <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                v-model="labTestPickerSearch"
                @focus="isTestDropdownOpen = true"
                @input="isTestDropdownOpen = true"
                @blur="closeTestDropdownDelayed"
                type="text"
                placeholder="Search & add test / scan..."
                class="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                @mousedown.prevent="isTestDropdownOpen = !isTestDropdownOpen"
                class="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <UIcon name="i-heroicons-chevron-down" class="w-4 h-4" />
              </button>
            </div>
            <div
              v-if="isTestDropdownOpen"
              class="absolute z-30 mt-1.5 w-full max-h-60 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl divide-y divide-slate-100 dark:divide-slate-700/60"
            >
              <div v-if="filteredLabTestsForPicker.length === 0" class="px-3.5 py-3 text-xs text-slate-400 text-center">
                No matching tests found.
              </div>
              <button
                v-for="lt in filteredLabTestsForPicker"
                :key="lt.id"
                type="button"
                @mousedown.prevent="addOrderTestItem(lt)"
                :disabled="isOrderTestSelected(lt.name)"
                class="w-full text-left px-3.5 py-2.5 hover:bg-teal-50 dark:hover:bg-teal-950/40 disabled:opacity-50 disabled:cursor-default transition-colors flex items-center justify-between gap-2 cursor-pointer"
              >
                <div class="min-w-0 flex-1">
                  <span class="text-xs font-semibold text-slate-800 dark:text-slate-200">{{ lt.name }}</span>
                  <span v-if="lt.subTests?.length" class="ml-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                    ({{ lt.subTests.length }} sub-tests)
                  </span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="text-xs font-mono font-semibold text-teal-700 dark:text-teal-400">
                    ₹{{ Number(lt.price || 0).toFixed(0) }}
                  </span>
                  <span v-if="isOrderTestSelected(lt.name)" class="text-[11px] font-bold text-emerald-600">✓ Added</span>
                  <span v-else class="text-[11px] font-semibold text-teal-600">+ Add</span>
                </div>
              </button>
            </div>
          </div>

          <!-- Selected Tests List -->
          <div v-if="selectedOrderTests.length > 0" class="space-y-3">
            <div
              v-for="(item, idx) in selectedOrderTests"
              :key="item.testName"
              class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 space-y-2.5"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0 flex-1 flex items-center gap-2 flex-wrap">
                  <span class="text-sm font-semibold text-slate-900 dark:text-slate-100">{{ item.testName }}</span>
                  <span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300 uppercase font-semibold">
                    {{ item.category.replace('_', ' ') }}
                  </span>
                </div>
                <div class="flex items-center gap-3 shrink-0">
                  <span class="text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
                    ₹{{ Number(item.billingAmount || 0).toFixed(2) }}
                  </span>
                  <button
                    type="button"
                    @click="removeOrderTest(idx)"
                    class="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    title="Remove test"
                  >
                    <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
                  </button>
                </div>
              </div>

              <!-- Sub-tests if panel -->
              <div
                v-if="item.subTests.length > 0"
                class="rounded-xl border border-teal-200/80 dark:border-teal-800/60 bg-teal-50/50 dark:bg-teal-950/20 p-3 space-y-2"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-teal-900 dark:text-teal-200">
                    Included Sub-Tests ({{ item.selectedSubTestNames.length }} / {{ item.subTests.length }})
                  </span>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      @click="item.selectedSubTestNames = item.subTests.map((s: any) => s.name)"
                      class="text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Select All
                    </button>
                    <span class="text-slate-300 dark:text-slate-600">|</span>
                    <button
                      type="button"
                      @click="item.selectedSubTestNames = []"
                      class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
                    >
                      Deselect All
                    </button>
                  </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <label
                    v-for="sub in item.subTests"
                    :key="sub.id"
                    class="flex items-start gap-2 rounded-lg border border-white/80 dark:border-slate-700/60 bg-white/80 dark:bg-slate-900/60 px-2.5 py-1.5 text-xs cursor-pointer hover:border-teal-300 dark:hover:border-teal-700"
                  >
                    <input
                      v-model="item.selectedSubTestNames"
                      type="checkbox"
                      :value="sub.name"
                      class="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span class="min-w-0 flex-1">
                      <span class="block font-medium text-slate-800 dark:text-slate-200 truncate">{{ sub.name }}</span>
                      <span v-if="sub.unit || sub.referenceRange" class="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {{ [sub.unit, sub.referenceRange].filter(Boolean).join(' • ') }}
                      </span>
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <!-- Total Bar -->
            <div class="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-700 text-sm">
              <span class="font-semibold text-slate-600 dark:text-slate-300">
                Total ({{ selectedOrderTests.length }} {{ selectedOrderTests.length === 1 ? 'test' : 'tests' }})
              </span>
              <span class="font-mono font-bold text-lg text-teal-700 dark:text-teal-400">
                ₹{{ selectedOrderTotal.toFixed(2) }}
              </span>
            </div>
          </div>

          <div
            v-else
            class="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-400"
          >
            Select one or more tests from the dropdown above to add them to this order.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '~/stores/auth';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase || 'http://localhost:4000/api/v1';

interface SelectedOrderTestItem {
  testName: string;
  category: string;
  billingAmount: number;
  sacCode: string;
  gstRate: number;
  subTests: any[];
  selectedSubTestNames: string[];
}

const savingOrder = ref(false);
const orderPatientMode = ref<'existing' | 'walk_in'>('existing');
const walkInLabForm = ref({ name: '', mobile: '' });
const branches = ref<any[]>([]);
const selectedBranchId = ref('');

const caseSearchQuery = ref('');
const caseSearchResults = ref<any[]>([]);
const selectedCaseInfo = ref<any>(null);
const isSearchingCases = ref(false);
const hasSearchedCases = ref(false);
let caseSearchTimer: any = null;

const labTestsCatalog = ref<any[]>([]);
const labTestPickerSearch = ref('');
const isTestDropdownOpen = ref(false);
const selectedOrderTests = ref<SelectedOrderTestItem[]>([]);

const orderForm = ref({
  caseId: '',
  provider: 'in_house',
  paymentStatus: 'pending',
  clinicalNotes: '',
});

const filteredLabTestsForPicker = computed(() => {
  const q = labTestPickerSearch.value.trim().toLowerCase();
  if (!q) return labTestsCatalog.value;
  return labTestsCatalog.value.filter((lt) => (lt.name || '').toLowerCase().includes(q));
});

const selectedOrderTotal = computed(() =>
  selectedOrderTests.value.reduce((sum, t) => sum + Number(t.billingAmount || 0), 0)
);

function isOrderTestSelected(testName: string) {
  return selectedOrderTests.value.some((t) => t.testName === testName);
}

function closeTestDropdownDelayed() {
  setTimeout(() => {
    isTestDropdownOpen.value = false;
  }, 150);
}

function addOrderTestItem(found: any) {
  if (!found || isOrderTestSelected(found.name)) return;
  const subTests = Array.isArray(found.subTests) ? found.subTests : [];
  selectedOrderTests.value.push({
    testName: found.name,
    category: found.category || 'blood_test',
    billingAmount: Number(found.price || 0),
    sacCode: found.sacCode || '999312',
    gstRate: Number(found.gstRate || 0),
    subTests,
    selectedSubTestNames: subTests.map((s: any) => s.name),
  });
  labTestPickerSearch.value = '';
  isTestDropdownOpen.value = false;
}

function removeOrderTest(index: number) {
  selectedOrderTests.value.splice(index, 1);
}

function searchCasesForOrder() {
  if (caseSearchTimer) clearTimeout(caseSearchTimer);
  const q = caseSearchQuery.value.trim();
  if (q.length < 2) {
    caseSearchResults.value = [];
    hasSearchedCases.value = false;
    isSearchingCases.value = false;
    return;
  }
  isSearchingCases.value = true;
  caseSearchTimer = setTimeout(async () => {
    try {
      const res = await $fetch<any>(`${apiBase}/cases`, {
        params: { search: q, pageSize: 10 },
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
      });
      caseSearchResults.value = res?.cases || res?.items || res?.data || [];
      hasSearchedCases.value = true;
    } catch {
      caseSearchResults.value = [];
    } finally {
      isSearchingCases.value = false;
    }
  }, 300);
}

function selectCaseForOrder(c: any) {
  selectedCaseInfo.value = c;
  orderForm.value.caseId = String(c.id);
  caseSearchResults.value = [];
  hasSearchedCases.value = false;
  caseSearchQuery.value = '';
}

function clearSelectedCase() {
  selectedCaseInfo.value = null;
  orderForm.value.caseId = '';
  hasSearchedCases.value = false;
  caseSearchQuery.value = '';
}

function buildOrderClinicalNotesForItem(item: SelectedOrderTestItem): string | undefined {
  const plainNotes = (orderForm.value.clinicalNotes || '').trim();
  if (item.subTests.length > 0 && item.selectedSubTestNames.length > 0) {
    const selectedSet = new Set(item.selectedSubTestNames);
    const rows = item.subTests
      .filter((s: any) => selectedSet.has(s.name))
      .map((s: any) => ({
        parameter: s.name,
        value: '',
        unit: s.unit || '',
        referenceRange: s.referenceRange || '',
        flag: 'Normal',
      }));
    return JSON.stringify({
      format: 'lab_report_v1',
      rows,
      impression: plainNotes,
    });
  }
  return plainNotes || undefined;
}

async function submitOrderLab() {
  if (orderPatientMode.value === 'existing' && !orderForm.value.caseId) {
    alert('Please select a patient case or switch to Walk-In / Lab Only.');
    return;
  }
  if (orderPatientMode.value === 'walk_in') {
    if (!walkInLabForm.value.name.trim()) {
      alert('Please enter patient name.');
      return;
    }
    if (walkInLabForm.value.mobile.replace(/\D/g, '').length < 6) {
      alert('Please enter a valid mobile number.');
      return;
    }
  }
  if (selectedOrderTests.value.length === 0) {
    alert('Please add at least one test or scan.');
    return;
  }

  savingOrder.value = true;
  try {
    await $fetch(`${apiBase}/labs`, {
      method: 'POST',
      body: {
        ...(orderPatientMode.value === 'walk_in'
          ? {
              walkInPatient: {
                name: walkInLabForm.value.name.trim(),
                mobile: walkInLabForm.value.mobile.trim(),
                branchId: selectedBranchId.value ? Number(selectedBranchId.value) : undefined,
              },
            }
          : { caseId: Number(orderForm.value.caseId) }),
        tests: selectedOrderTests.value.map((item) => ({
          testName: item.testName,
          category: item.category,
          provider: orderForm.value.provider,
          billingAmount: Number(item.billingAmount),
          sacCode: item.sacCode,
          gstRate: Number(item.gstRate),
          paymentStatus: orderForm.value.paymentStatus,
          clinicalNotes: buildOrderClinicalNotesForItem(item),
        })),
      },
      headers: authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {},
      credentials: 'include',
    });

    router.push('/labs');
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to order investigation');
  } finally {
    savingOrder.value = false;
  }
}

onMounted(async () => {
  const headers = authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {};
  const [catalogRes, branchesRes] = await Promise.all([
    $fetch<any>(`${apiBase}/lab-tests`, { headers, credentials: 'include' }).catch(() => ({ data: [] })),
    $fetch<any>(`${apiBase}/branches`, { headers, credentials: 'include' }).catch(() => []),
  ]);
  labTestsCatalog.value = catalogRes?.data || [];
  branches.value = Array.isArray(branchesRes) ? branchesRes : branchesRes?.items || [];

  const qCaseId = route.query.caseId as string | undefined;
  if (qCaseId) {
    orderForm.value.caseId = qCaseId;
    try {
      const c = await $fetch<any>(`${apiBase}/cases/${qCaseId}`, { headers, credentials: 'include' });
      if (c?.id) selectedCaseInfo.value = c;
    } catch {}
  }
});
</script>

