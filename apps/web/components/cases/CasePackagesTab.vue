<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <UIcon name="i-heroicons-cube-transparent" class="w-5 h-5 text-teal-600" />
          <span>Treatment Packages</span>
        </h2>
        <p class="text-xs text-slate-500 mt-0.5">
          Select an all-inclusive package from Settings and multiply by doctor-suggested days. Track internal hospital expenses privately below.
        </p>
      </div>

      <button
        v-if="canAssignPackage"
        type="button"
        @click="openAssignModal"
        class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
      >
        <UIcon name="i-heroicons-plus" class="w-4 h-4" />
        <span>Assign Package</span>
      </button>
    </div>

    <div v-if="loading" class="p-10 text-center text-sm text-slate-400">Loading case packages...</div>
    <div v-else-if="packages.length === 0" class="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700 space-y-2">
      <UIcon name="i-heroicons-cube-transparent" class="w-10 h-10 text-slate-300 mx-auto" />
      <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">No treatment package assigned yet</p>
      <p class="text-xs text-slate-500">Click Assign Package to select a per-day package and enter the number of days.</p>
    </div>

    <!-- Assigned Packages List -->
    <div v-else class="space-y-5">
      <div
        v-for="cp in packages"
        :key="cp.id"
        class="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-5"
      >
        <!-- Package Top Row -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700 pb-4">
          <div class="space-y-1">
            <div class="flex items-center gap-2.5 flex-wrap">
              <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ cp.packageName }}</h3>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                ₹{{ formatMoney(cp.dailyRate) }} / day × {{ cp.days }} days
              </span>
              <span
                v-if="cp.invoice"
                :class="[
                  'px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase',
                  cp.invoice.status === 'paid'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                ]"
              >
                {{ cp.invoice.invoiceNumber }} • {{ cp.invoice.status }}
              </span>
              <span v-else class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                Unbilled
              </span>
            </div>
            <p class="text-xs text-slate-500">
              Patient Total (Fixed): <strong class="text-slate-900 dark:text-white text-sm">₹{{ formatMoney(cp.totalAmount) }}</strong>
              <span v-if="cp.notes"> &bull; {{ cp.notes }}</span>
            </p>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              @click="openAdjustModal(cp, 1)"
              class="px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 text-xs font-semibold cursor-pointer"
            >
              + Increase Days
            </button>
            <button
              type="button"
              @click="openAdjustModal(cp, -1)"
              :disabled="cp.days <= 1"
              class="px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-700 dark:text-amber-300 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              − Reduce Days
            </button>

            <button
              v-if="!cp.invoice || cp.invoice.status === 'void'"
              type="button"
              :disabled="generatingInvoiceId === cp.id"
              @click="openInvoiceModal(cp)"
              class="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {{ generatingInvoiceId === cp.id ? 'Generating...' : 'Generate Invoice' }}
            </button>
            <NuxtLink
              v-else
              :to="`/invoices/${cp.invoice.id}`"
              class="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
            >
              Collect / View Invoice →
            </NuxtLink>

            <button
              v-if="!cp.invoice || cp.invoice.status === 'void'"
              type="button"
              @click="removePackage(cp)"
              class="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
            >
              Remove
            </button>
          </div>
        </div>

        <!-- Internal Hospital Expenses & Margin (Staff Only - Never shown to Patients) -->
        <div class="rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <UIcon name="i-heroicons-lock-closed" class="w-3.5 h-3.5 text-amber-600" />
                <span>Case Expenses &amp; Margin (Staff Only — Hidden from Patient)</span>
              </span>
            </div>
            <button
              type="button"
              @click="openExpenseModal(cp)"
              class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer self-start sm:self-auto"
            >
              + Add Additional Expense
            </button>
          </div>

          <!-- Auto-calculated Case Costs + Additional Expenses -->
          <div class="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
            <div class="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div class="text-[10px] font-semibold uppercase text-slate-400">Therapy &amp; Physio (Auto)</div>
              <div class="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">₹{{ formatMoney(cp.autoCosts?.therapy || 0) }}</div>
            </div>
            <div class="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div class="text-[10px] font-semibold uppercase text-slate-400">Pharmacy Bills (Auto)</div>
              <div class="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">₹{{ formatMoney(cp.autoCosts?.pharmacy || 0) }}</div>
            </div>
            <div class="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div class="text-[10px] font-semibold uppercase text-slate-400">Lab Bills (Auto)</div>
              <div class="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">₹{{ formatMoney(cp.autoCosts?.labs || 0) }}</div>
            </div>
            <div class="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div class="text-[10px] font-semibold uppercase text-slate-400">Additional Expenses</div>
              <div class="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">₹{{ formatMoney(cp.additionalExpensesTotal || 0) }}</div>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-3 text-xs">
            <div class="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div class="text-[10px] font-semibold uppercase text-slate-400">Patient Price (Fixed)</div>
              <div class="text-base font-bold text-slate-900 dark:text-white mt-0.5">₹{{ formatMoney(cp.totalAmount) }}</div>
            </div>
            <div class="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div class="text-[10px] font-semibold uppercase text-slate-400">Total Expenses Spent</div>
              <div class="text-base font-bold text-rose-600 mt-0.5">₹{{ formatMoney(cp.totalExpenses) }}</div>
            </div>
            <div class="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div class="text-[10px] font-semibold uppercase text-slate-400">Net Margin</div>
              <div :class="['text-base font-bold mt-0.5', cp.netMargin >= 0 ? 'text-emerald-600' : 'text-rose-600']">
                ₹{{ formatMoney(cp.netMargin) }}
              </div>
            </div>
          </div>

          <div v-if="cp.expenses && cp.expenses.length > 0" class="divide-y divide-slate-200/70 dark:divide-slate-700/60 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            <div
              v-for="exp in cp.expenses"
              :key="exp.id"
              class="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
            >
              <div>
                <span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300 mr-2">
                  {{ exp.category }}
                </span>
                <span class="font-semibold text-slate-800 dark:text-slate-200">{{ exp.description }}</span>
                <span class="text-[11px] text-slate-400 ml-2">{{ formatDate(exp.expenseDate) }}</span>
              </div>
              <div class="flex items-center gap-3">
                <span class="font-bold text-rose-600">₹{{ formatMoney(exp.amount) }}</span>
                <button type="button" @click="deleteExpense(exp.id)" class="text-slate-400 hover:text-rose-600 text-xs">✕</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Assign Package Modal -->
    <UModal v-model="showAssignModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">Assign Treatment Package</h3>
          <button type="button" @click="showAssignModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Select Package (from Settings) *</label>
            <select v-model="assignForm.packageId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null" disabled>Choose a package...</option>
              <option v-for="p in catalogPackages" :key="p.id" :value="p.id">
                {{ p.name }} — ₹{{ formatMoney(p.totalPrice) }} / day
              </option>
            </select>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Doctor Suggested Days *</label>
            <input v-model.number="assignForm.days" type="number" min="1" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>

          <div v-if="selectedCatalogPkg" class="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-center justify-between">
            <span class="text-teal-800 dark:text-teal-300 font-semibold">
              ₹{{ formatMoney(selectedCatalogPkg.totalPrice) }} / day × {{ Math.max(1, assignForm.days || 1) }} days
            </span>
            <span class="text-base font-bold text-teal-700 dark:text-teal-200">
              Total: ₹{{ formatMoney(Number(selectedCatalogPkg.totalPrice) * Math.max(1, assignForm.days || 1)) }}
            </span>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="assignForm.notes" type="text" placeholder="Optional doctor/package notes..." class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="modalError" class="text-xs font-semibold text-rose-600">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showAssignModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button type="button" :disabled="saving" @click="submitAssign" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50">
            {{ saving ? 'Assigning...' : 'Assign Package' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Adjust Days Modal -->
    <UModal v-model="showAdjustModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">
            {{ adjustForm.delta >= 0 ? 'Increase Treatment Days' : 'Reduce Treatment Days' }}
          </h3>
          <button type="button" @click="showAdjustModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <p class="text-slate-500">
            Current: <strong>{{ adjustTarget?.days }} days</strong> (₹{{ formatMoney(adjustTarget?.dailyRate) }} / day = ₹{{ formatMoney(adjustTarget?.totalAmount) }})
          </p>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">New Total Days *</label>
            <input v-model.number="adjustForm.newDays" type="number" min="1" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div v-if="adjustTarget" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <span>New Total ({{ Math.max(1, adjustForm.newDays || 1) }} days)</span>
            <span class="font-bold text-sm text-teal-600">₹{{ formatMoney(Number(adjustTarget.dailyRate) * Math.max(1, adjustForm.newDays || 1)) }}</span>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Reason</label>
            <input v-model="adjustForm.reason" type="text" placeholder="e.g. Doctor extended stay by 3 days" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showAdjustModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button type="button" :disabled="saving" @click="submitAdjustDays" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50">
            {{ saving ? 'Updating...' : 'Update Days' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Log Internal Expense Modal -->
    <UModal v-model="showExpenseModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">Add Additional Expense</h3>
          <button type="button" @click="showExpenseModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Category</label>
              <select v-model="expenseForm.category" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option value="therapy">Therapy / Therapist</option>
                <option value="pharmacy">Medicines / Pharmacy</option>
                <option value="lab">Lab Tests</option>
                <option value="room_diet">Room &amp; Diet</option>
                <option value="doctor">Doctor Fee</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount (₹) *</label>
              <input v-model.number="expenseForm.amount" type="number" min="0.01" step="0.01" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Description *</label>
            <input v-model="expenseForm.description" type="text" placeholder="e.g. Panchakarma oils & therapist session cost" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Date</label>
            <input v-model="expenseForm.expenseDate" type="date" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="modalError" class="text-xs font-semibold text-rose-600">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showExpenseModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button type="button" :disabled="saving" @click="submitExpense" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50">
            {{ saving ? 'Saving...' : 'Save Expense' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- MODAL: GENERATE PACKAGE INVOICE (ACTUAL COMPLETED DAYS) -->
    <UModal v-model="showInvoiceModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Generate Package Invoice</h3>
            <p class="text-xs text-slate-500">
              {{ invoiceTarget?.packageName }} &bull; ₹{{ formatMoney(invoiceTarget?.dailyRate) }} / day
            </p>
          </div>
          <button type="button" @click="showInvoiceModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <span class="text-slate-500">Suggested Package Days</span>
            <span class="font-bold text-slate-800 dark:text-slate-200">{{ invoiceTarget?.days }} days (₹{{ formatMoney(invoiceTarget?.totalAmount) }})</span>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Actual Treatment Days Completed / To Bill *
            </label>
            <input
              v-model.number="invoiceForm.billedDays"
              type="number"
              min="1"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
            />
            <p class="text-[11px] text-slate-400 mt-1">
              If the patient did not complete all suggested days, enter the actual days treated to bill only for those days.
            </p>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Note / Reason (Optional)</label>
            <input
              v-model="invoiceForm.reason"
              type="text"
              placeholder="e.g. Discharged early after 6 days of treatment"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>

          <div class="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex items-center justify-between">
            <span class="font-semibold text-teal-800 dark:text-teal-300">Final Invoice Amount</span>
            <span class="text-base font-extrabold font-mono text-teal-900 dark:text-teal-100">
              ₹{{ formatMoney(Number(invoiceTarget?.dailyRate || 0) * Math.max(1, Number(invoiceForm.billedDays || 1))) }}
            </span>
          </div>
        </div>

        <p v-if="modalError" class="text-xs font-semibold text-rose-600">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showInvoiceModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button
            type="button"
            :disabled="generatingInvoiceId !== null"
            @click="submitInvoiceModal"
            class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50"
          >
            {{ generatingInvoiceId !== null ? 'Generating...' : 'Confirm & Generate Invoice' }}
          </button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';

const props = defineProps<{
  caseId: number;
  caseStage?: string | null;
}>();

const canAssignPackage = computed(() => !['in_treatment', 'aftercare_follow_up', 'completed'].includes(props.caseStage || ''));

const api = useApi();

const loading = ref(false);
const saving = ref(false);
const generatingInvoiceId = ref<number | null>(null);
const modalError = ref('');

const packages = ref<any[]>([]);
const catalogPackages = ref<any[]>([]);

const showAssignModal = ref(false);
const assignForm = reactive({
  packageId: null as number | null,
  days: 7,
  notes: '',
});

const selectedCatalogPkg = computed(() =>
  catalogPackages.value.find((p) => p.id === assignForm.packageId) || null
);

const showAdjustModal = ref(false);
const adjustTarget = ref<any>(null);
const adjustForm = reactive({
  delta: 1,
  newDays: 7,
  reason: '',
});

const showExpenseModal = ref(false);
const expenseTarget = ref<any>(null);
const expenseForm = reactive({
  category: 'therapy',
  description: '',
  amount: 0,
  expenseDate: new Date().toISOString().slice(0, 10),
});

const formatMoney = (v: any) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDate = (d: string) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

async function fetchCasePackages() {
  loading.value = true;
  try {
    const res: any = await api.get(`/cases/${props.caseId}/packages`);
    packages.value = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
  } finally {
    loading.value = false;
  }
}

async function fetchCatalog() {
  const res: any = await api.get('/treatment-packages?activeOnly=true');
  catalogPackages.value = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
}

function openAssignModal() {
  modalError.value = '';
  assignForm.packageId = catalogPackages.value[0]?.id || null;
  assignForm.days = 7;
  assignForm.notes = '';
  showAssignModal.value = true;
}

async function submitAssign() {
  if (!assignForm.packageId || !assignForm.days || assignForm.days < 1) {
    modalError.value = 'Please select a package and enter valid days.';
    return;
  }
  saving.value = true;
  modalError.value = '';
  try {
    await api.post(`/cases/${props.caseId}/packages`, {
      packageId: assignForm.packageId,
      days: assignForm.days,
      notes: assignForm.notes || null,
    });
    showAssignModal.value = false;
    await fetchCasePackages();
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Failed to assign package';
  } finally {
    saving.value = false;
  }
}

function openAdjustModal(cp: any, delta: number) {
  adjustTarget.value = cp;
  adjustForm.delta = delta;
  adjustForm.newDays = Math.max(1, Number(cp.days) + delta);
  adjustForm.reason = '';
  showAdjustModal.value = true;
}

async function submitAdjustDays() {
  if (!adjustTarget.value) return;
  saving.value = true;
  try {
    await api.patch(`/case-packages/${adjustTarget.value.id}/days`, {
      newDays: Math.max(1, Number(adjustForm.newDays || 1)),
      reason: adjustForm.reason || null,
    });
    showAdjustModal.value = false;
    await fetchCasePackages();
  } finally {
    saving.value = false;
  }
}

const showInvoiceModal = ref(false);
const invoiceTarget = ref<any>(null);
const invoiceForm = reactive({
  billedDays: 1,
  reason: '',
});

function openInvoiceModal(cp: any) {
  invoiceTarget.value = cp;
  invoiceForm.billedDays = Number(cp.days || 1);
  invoiceForm.reason = '';
  modalError.value = '';
  showInvoiceModal.value = true;
}

async function submitInvoiceModal() {
  if (!invoiceTarget.value || !invoiceForm.billedDays || invoiceForm.billedDays < 1) {
    modalError.value = 'Enter valid completed treatment days.';
    return;
  }
  generatingInvoiceId.value = invoiceTarget.value.id;
  modalError.value = '';
  try {
    await api.post(`/case-packages/${invoiceTarget.value.id}/invoice`, {
      billedDays: Math.floor(Number(invoiceForm.billedDays)),
      reason: invoiceForm.reason.trim() || undefined,
    });
    showInvoiceModal.value = false;
    await fetchCasePackages();
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Failed to generate invoice';
  } finally {
    generatingInvoiceId.value = null;
  }
}

async function removePackage(cp: any) {
  if (!confirm(`Remove "${cp.packageName}" from this case?`)) return;
  await api.delete(`/case-packages/${cp.id}`);
  await fetchCasePackages();
}

function openExpenseModal(cp: any) {
  expenseTarget.value = cp;
  modalError.value = '';
  expenseForm.category = 'therapy';
  expenseForm.description = '';
  expenseForm.amount = 0;
  expenseForm.expenseDate = new Date().toISOString().slice(0, 10);
  showExpenseModal.value = true;
}

async function submitExpense() {
  if (!expenseTarget.value || !expenseForm.description.trim() || Number(expenseForm.amount) <= 0) {
    modalError.value = 'Enter description and valid amount.';
    return;
  }
  saving.value = true;
  modalError.value = '';
  try {
    await api.post(`/case-packages/${expenseTarget.value.id}/expenses`, {
      category: expenseForm.category,
      description: expenseForm.description.trim(),
      amount: Number(expenseForm.amount),
      expenseDate: expenseForm.expenseDate,
    });
    showExpenseModal.value = false;
    await fetchCasePackages();
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Failed to save expense';
  } finally {
    saving.value = false;
  }
}

async function deleteExpense(expId: number) {
  await api.delete(`/case-package-expenses/${expId}`);
  await fetchCasePackages();
}

onMounted(async () => {
  await Promise.all([fetchCasePackages(), fetchCatalog()]);
});
</script>

