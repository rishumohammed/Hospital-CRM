<template>
  <div class="space-y-6 max-w-6xl mx-auto pb-12">
    <!-- Top Bar -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/labs"
          class="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-600 dark:text-slate-300"
        >
          <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
        </NuxtLink>
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <h1 class="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {{ lab?.testName || 'Lab Investigation' }}
            </h1>
            <span
              v-if="lab"
              class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
            >
              {{ (lab.category || 'other').replace('_', ' ') }}
            </span>
          </div>
          <p v-if="lab" class="text-xs text-slate-500 mt-0.5">
            Investigation #{{ lab.id }} &bull;
            <NuxtLink :to="`/cases/${lab.caseId}?from=labs`" class="text-teal-600 font-semibold hover:underline">
              {{ lab.case?.patient?.name || 'Patient' }} ({{ lab.case?.patient?.patientCode || `Case #${lab.caseId}` }})
            </NuxtLink>
            <span v-if="lab.case?.branch"> &bull; {{ lab.case.branch.name }}</span>
            <span v-if="lab.orderedBy"> &bull; Dr. {{ lab.orderedBy.name }}</span>
          </p>
        </div>
      </div>

      <div v-if="lab" class="flex items-center gap-2 flex-wrap">
        <NuxtLink
          v-if="lab.caseId"
          :to="`/labs/report/${lab.caseId}?labId=${lab.id}`"
          class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-sm"
        >
          <UIcon name="i-heroicons-clipboard-document-list" class="w-4 h-4" />
          <span>Enter Results / Print</span>
        </NuxtLink>
        <button
          type="button"
          @click="materialsTargetLab = lab"
          class="px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UIcon name="i-heroicons-cube" class="w-4 h-4" />
          <span>Materials Used{{ lab._count?.materialsUsed ? ` (${lab._count.materialsUsed})` : '' }}</span>
        </button>
        <button
          type="button"
          @click="openEditModal"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UIcon name="i-heroicons-pencil-square" class="w-4 h-4" />
          <span>Edit</span>
        </button>
        <button
          type="button"
          :disabled="deleting"
          @click="deleteCurrentLab"
          class="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 font-semibold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <UIcon name="i-heroicons-trash" class="w-4 h-4" />
          <span>{{ deleting ? 'Deleting...' : 'Delete' }}</span>
        </button>
      </div>
    </div>

    <div v-if="loading" class="p-12 text-center text-sm text-slate-400">Loading investigation details...</div>
    <div v-else-if="!lab" class="p-12 text-center text-sm text-rose-500">Investigation not found.</div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left Column: Report & Findings -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Structured Report Card -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
            <h2 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UIcon name="i-heroicons-document-text" class="w-4 h-4 text-teal-600" />
              <span>Lab Report &amp; Results</span>
            </h2>
            <div class="flex items-center gap-2">
              <button
                v-if="parsedReport"
                type="button"
                @click="printStructured"
                class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <UIcon name="i-heroicons-printer" class="w-3.5 h-3.5" />
                <span>Print Report</span>
              </button>
              <a
                v-if="lab.reportUrl"
                :href="lab.reportUrl"
                target="_blank"
                class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-teal-600 hover:bg-slate-50"
              >
                Open Uploaded File
              </a>
            </div>
          </div>

          <div v-if="parsedReport" class="space-y-3">
            <div class="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
              <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 dark:bg-slate-900/60 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th class="px-3 py-2">Parameter</th>
                    <th class="px-3 py-2">Result</th>
                    <th class="px-3 py-2">Ref Range</th>
                    <th class="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
                  <tr v-for="(row, i) in parsedReport.rows" :key="i">
                    <td class="px-3 py-2 font-semibold text-slate-800 dark:text-slate-200">{{ row.parameter }}</td>
                    <td class="px-3 py-2 font-bold text-slate-900 dark:text-white">{{ row.value }} {{ row.unit }}</td>
                    <td class="px-3 py-2 text-slate-500">{{ row.referenceRange || '—' }}</td>
                    <td class="px-3 py-2">
                      <span
                        :class="[
                          'px-2 py-0.5 rounded-full text-[10px] font-bold',
                          row.flag === 'Normal' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        ]"
                      >
                        {{ row.flag || 'Normal' }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-if="parsedReport.impression" class="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl">
              <strong>Impression:</strong> {{ parsedReport.impression }}
            </p>
          </div>
          <div v-else-if="lab.clinicalNotes" class="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl">
            {{ lab.clinicalNotes }}
          </div>
          <div v-else class="text-xs text-slate-400 py-4 text-center">
            No results entered yet. Click <strong>Enter Results / Print</strong> above to record test values.
          </div>
        </div>
      </div>

      <!-- Right Column: Workflow, Review & Billing -->
      <div class="space-y-6">
        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
          <h2 class="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-700 pb-3">
            Workflow, Review &amp; Billing
          </h2>

          <div class="space-y-3 text-xs">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Workflow Status</label>
              <select v-model="form.status" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option value="ordered">Ordered</option>
                <option value="sample_collected">Sample Collected</option>
                <option value="report_uploaded">Report Uploaded (Awaiting Doctor Review)</option>
                <option value="reviewed">Doctor Reviewed</option>
              </select>
            </div>

            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Doctor Clinical Review / Findings</label>
              <textarea
                v-model="form.doctorReview"
                rows="3"
                placeholder="Clinical impressions or follow-up instructions..."
                class="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              ></textarea>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Billing Amount (₹)</label>
                <input v-model.number="form.billingAmount" type="number" step="0.01" min="0" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Status</label>
                <div class="min-h-[38px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
                  <span
                    :class="[
                      'px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase',
                      lab.paymentStatus === 'paid'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    ]"
                  >
                    {{ lab.paymentStatus === 'paid' ? 'Paid' : 'Pending' }}
                  </span>
                  <span v-if="lab.paymentMethod" class="text-[11px] text-slate-400 uppercase">{{ lab.paymentMethod }}</span>
                </div>
              </div>
            </div>

            <p class="text-[11px] text-slate-400">
              Payments &amp; invoices are collected from <strong>Accounts &amp; Purchase → Invoices</strong>.
            </p>

            <div v-if="lab.invoices && lab.invoices.length > 0" class="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
              <span class="text-emerald-800 dark:text-emerald-300 font-semibold">Invoice: {{ lab.invoices[0].invoiceNumber }}</span>
              <NuxtLink :to="`/invoices/${lab.invoices[0].id}`" class="text-teal-700 font-bold hover:underline">View →</NuxtLink>
            </div>

            <p v-if="saveMsg" class="text-xs font-semibold text-emerald-600">{{ saveMsg }}</p>
            <p v-if="saveErr" class="text-xs font-semibold text-rose-600">{{ saveErr }}</p>

            <button
              type="button"
              :disabled="saving"
              @click="saveChanges"
              class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {{ saving ? 'Saving...' : 'Save Investigation' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <LabMaterialsModal
      :lab="materialsTargetLab"
      @close="materialsTargetLab = null"
      @updated="fetchLab"
    />

    <!-- Edit Lab Investigation Modal -->
    <div
      v-if="showEditModal"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="showEditModal = false"
    >
      <div class="w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">Edit Lab Investigation</h3>
          <button type="button" @click="showEditModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Test / Scan Name *</label>
            <input
              v-model="editForm.testName"
              type="text"
              class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                v-model="editForm.category"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
              >
                <option value="blood_test">Blood Test</option>
                <option value="scan">Scan / MRI / CT</option>
                <option value="x_ray">X-Ray</option>
                <option value="urine">Urine Analysis</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Charges (₹)</label>
              <input
                v-model.number="editForm.billingAmount"
                type="number"
                min="0"
                step="0.01"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button
            type="button"
            @click="showEditModal = false"
            class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="savingEdit"
            @click="submitEditModal"
            class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {{ savingEdit ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import { parseLabReportJson, printProfessionalLabReport } from '~/utils/lab-report-print';

const route = useRoute();
const router = useRouter();
const api = useApi();

const loading = ref(true);
const saving = ref(false);
const deleting = ref(false);
const showEditModal = ref(false);
const savingEdit = ref(false);
const saveMsg = ref('');
const saveErr = ref('');
const lab = ref<any>(null);
const materialsTargetLab = ref<any>(null);

const editForm = reactive({
  testName: '',
  category: 'blood_test',
  billingAmount: 0,
});

const form = reactive({
  status: 'ordered',
  doctorReview: '',
  billingAmount: 0,
});

const parsedReport = computed(() => (lab.value?.clinicalNotes ? parseLabReportJson(lab.value.clinicalNotes) : null));

async function fetchLab() {
  loading.value = true;
  try {
    const res: any = await api.get(`/labs/${route.params.id}`);
    lab.value = res;
    form.status = res.status || 'ordered';
    form.doctorReview = res.doctorReview || '';
    form.billingAmount = Number(res.billingAmount || 0);
  } finally {
    loading.value = false;
  }
}

async function saveChanges() {
  if (!lab.value) return;
  saving.value = true;
  saveMsg.value = '';
  saveErr.value = '';
  try {
    await api.patch(`/labs/${lab.value.id}`, {
      status: form.status,
      doctorReview: form.doctorReview || null,
      billingAmount: Number(form.billingAmount || 0),
    });
    saveMsg.value = 'Investigation updated successfully.';
    await fetchLab();
  } catch (err: any) {
    saveErr.value = err?.data?.error?.message || err?.message || 'Failed to update investigation';
  } finally {
    saving.value = false;
  }
}

function openEditModal() {
  if (!lab.value) return;
  editForm.testName = lab.value.testName || '';
  editForm.category = lab.value.category || 'blood_test';
  editForm.billingAmount = Number(lab.value.billingAmount || 0);
  showEditModal.value = true;
}

async function submitEditModal() {
  if (!lab.value || !editForm.testName.trim()) return;
  savingEdit.value = true;
  try {
    await api.patch(`/labs/${lab.value.id}`, {
      testName: editForm.testName.trim(),
      category: editForm.category,
      billingAmount: Number(editForm.billingAmount || 0),
    });
    showEditModal.value = false;
    saveMsg.value = 'Investigation updated successfully.';
    await fetchLab();
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to update investigation');
  } finally {
    savingEdit.value = false;
  }
}

async function deleteCurrentLab() {
  if (!lab.value) return;
  if (!confirm(`Delete "${lab.value.testName}"? This cannot be undone.`)) return;
  deleting.value = true;
  try {
    await api.delete(`/labs/${lab.value.id}`);
    router.push('/labs');
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to delete investigation');
  } finally {
    deleting.value = false;
  }
}

function printStructured() {
  if (!lab.value || !parsedReport.value) return;
  printProfessionalLabReport({
    testName: lab.value.testName,
    category: lab.value.category,
    clinicalNotes: lab.value.clinicalNotes,
    doctorReview: lab.value.doctorReview,
    caseId: lab.value.caseId,
    patientName: lab.value.case?.patient?.name || 'Patient',
    patientCode: lab.value.case?.patient?.patientCode || `Case #${lab.value.caseId}`,
    patientPhone: lab.value.case?.patient?.mobileNorm || '',
    doctorName: lab.value.orderedBy?.name || '',
    hospitalName: lab.value.case?.branch?.name || '',
    hospitalLegalName: lab.value.case?.branch?.legalName || '',
    hospitalAddress: lab.value.case?.branch?.address || '',
    hospitalPhone: lab.value.case?.branch?.phone || '',
    hospitalEmail: lab.value.case?.branch?.email || '',
    hospitalGstin: lab.value.case?.branch?.gstin || '',
    hospitalState: lab.value.case?.branch?.state || '',
    hospitalStateCode: lab.value.case?.branch?.stateCode || '',
    reportDate: lab.value.createdAt,
  });
}

onMounted(fetchLab);
</script>

