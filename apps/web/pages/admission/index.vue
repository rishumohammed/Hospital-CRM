<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          IPD — Admitted Patients
        </h1>
      </div>

      <div class="flex items-center space-x-2">
        <NuxtLink
          to="/cases"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 min-h-[44px] flex items-center gap-1.5"
        >
          <UIcon name="i-heroicons-briefcase" class="w-4 h-4 text-teal-600" />
          <span>Admission Pipeline (Cases)</span>
        </NuxtLink>
        <UButton
          @click="loadAllData"
          color="gray"
          variant="soft"
          icon="i-heroicons-arrow-path"
          class="min-h-[44px]"
        >
          Refresh
        </UButton>
      </div>
    </div>

    <!-- Admitted IPD KPI Cards -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Currently Admitted
        </p>
        <p class="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
          {{ total }}
        </p>
      </div>

      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Ward / Bed Assigned
        </p>
        <p class="text-2xl font-semibold text-teal-600 dark:text-teal-400 mt-1">
          {{ cases.filter((c) => c.wardBed).length }}
        </p>
      </div>

      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Open Follow-ups
        </p>
        <p class="text-2xl font-semibold text-amber-600 dark:text-amber-400 mt-1">
          {{ cases.filter((c) => c.tasks && c.tasks.length > 0).length }}
        </p>
      </div>

      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Emergency Overrides
        </p>
        <p class="text-2xl font-semibold text-rose-600 dark:text-rose-400 mt-1">
          {{ cases.filter((c) => c.emergencyAdmission).length }}
        </p>
      </div>
    </div>

    <!-- Search Bar -->
    <div class="flex items-center gap-3">
      <div class="relative flex-1 max-w-md">
        <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          v-model="searchQuery"
          @input="page = 1; fetchCases()"
          type="text"
          placeholder="Search admitted patients by name, phone, or UHID..."
          class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-teal-500 min-h-[44px]"
        />
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loadingCases" class="py-12 flex justify-center items-center">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
    </div>

    <!-- Empty State -->
    <div
      v-else-if="cases.length === 0"
      class="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700 shadow-sm"
    >
      <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center">
        <UIcon name="i-heroicons-inbox" class="w-8 h-8" />
      </div>
      <h3 class="text-base font-semibold text-slate-800 dark:text-slate-200">
        No cases in this stage
      </h3>
      <p class="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
        There are currently no in-patient cases in this queue.
      </p>
    </div>

    <!-- Cases List -->
    <div v-else class="space-y-3">
      <div
        v-for="c in cases"
        :key="c.id"
        class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <!-- Info Column -->
        <div class="flex items-start space-x-4">
          <div class="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 flex items-center justify-center font-semibold text-lg flex-shrink-0">
            {{ c.patient?.name ? c.patient.name.charAt(0).toUpperCase() : 'P' }}
          </div>

          <div>
            <div class="flex flex-wrap items-center gap-2">
              <NuxtLink
                :to="`/cases/${c.id}?from=admission`"
                class="font-semibold text-slate-900 dark:text-slate-100 hover:text-teal-600 transition-colors text-base"
              >
                {{ c.patient?.name }}
              </NuxtLink>
              <span class="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 font-semibold text-slate-700 dark:text-slate-300">
                {{ c.patient?.patientCode }}
              </span>

              <span
                class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
              >
                Admitted
              </span>

              <span
                v-if="c.wardBed"
                class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
              >
                🛏️ {{ c.wardBed }}
              </span>

              <span
                v-if="c.emergencyAdmission"
                class="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 animate-pulse"
              >
                Emergency Override
              </span>
            </div>

            <!-- Meta details -->
            <div class="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
              <span class="flex items-center gap-1">
                <UIcon name="i-heroicons-phone" class="w-3.5 h-3.5" />
                {{ c.patient?.mobileNorm }}
              </span>
              <span>•</span>
              <span>Coordinator: {{ c.owner?.name || 'Unassigned' }}</span>
              <span v-if="c.treatingDoctor">•</span>
              <span v-if="c.treatingDoctor">Doctor: Dr. {{ c.treatingDoctor.name }}</span>
              <span v-if="c.admissionDate">•</span>
              <span v-if="c.admissionDate" class="text-emerald-700 dark:text-emerald-400 font-semibold">
                Admitted: {{ new Date(c.admissionDate).toLocaleDateString() }}
              </span>
            </div>

            <!-- Diagnosis & Latest BP -->
            <div v-if="c.diagnosis || (c.vitals && c.vitals.length > 0)" class="flex flex-wrap items-center gap-2 mt-2">
              <span v-if="c.diagnosis" class="text-xs px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-medium">
                Dx: {{ c.diagnosis }}
              </span>
              <span
                v-if="c.vitals && c.vitals.length > 0"
                :class="['text-xs px-2.5 py-0.5 rounded-lg font-mono font-semibold', classifyBloodPressure(c.vitals[0].systolic, c.vitals[0].diastolic).badgeClass]"
              >
                BP: {{ c.vitals[0].systolic }}/{{ c.vitals[0].diastolic }} mmHg
              </span>
            </div>

            <!-- Scheduled Next Follow-up -->
            <div
              v-if="c.tasks && c.tasks.length > 0"
              class="mt-2.5 p-2 rounded-xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200/60 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 flex flex-wrap items-center justify-between gap-2"
            >
              <span class="flex items-center gap-1.5 font-medium truncate">
                <UIcon name="i-heroicons-clock" class="w-4 h-4 text-teal-600 flex-shrink-0" />
                <span>Next Follow-up: <strong>{{ c.tasks[0].title }}</strong></span>
              </span>
              <div class="flex items-center gap-2 flex-shrink-0">
                <span class="font-semibold text-teal-700 dark:text-teal-300 text-[11px]">
                  Due: {{ new Date(c.tasks[0].dueAt).toLocaleString() }}
                </span>
                <button
                  v-if="canManageTasks"
                  type="button"
                  @click="markTaskComplete(c.tasks[0].id)"
                  class="px-2 py-0.5 rounded-md bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-semibold text-[11px] flex items-center gap-1 transition-colors"
                  title="Mark follow-up completed"
                >
                  <UIcon name="i-heroicons-check" class="w-3 h-3" />
                  <span>Done</span>
                </button>
                <button
                  v-if="canManageTasks"
                  type="button"
                  @click="markTaskCancelled(c.tasks[0].id)"
                  class="px-2 py-0.5 rounded-md bg-rose-100 hover:bg-rose-200 dark:bg-rose-950 dark:hover:bg-rose-900 text-rose-800 dark:text-rose-200 font-semibold text-[11px] flex items-center gap-1 transition-colors"
                  title="Cancel reminder early"
                >
                  <UIcon name="i-heroicons-x-mark" class="w-3 h-3" />
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex items-center space-x-2 self-end md:self-center flex-wrap gap-y-2">
          <a
            :href="`tel:${c.patient?.mobileNorm}`"
            class="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1.5 min-h-[44px]"
          >
            <UIcon name="i-heroicons-phone" class="w-4 h-4" />
            <span>Call</span>
          </a>

          <UButton
            v-if="canRecordBp"
            @click="openBpModal(c)"
            color="teal"
            variant="soft"
            icon="i-heroicons-heart"
            class="min-h-[44px]"
          >
            Record BP
          </UButton>

          <UButton
            v-if="canEditDiagnosis"
            @click="openDiagnosisModal(c)"
            color="indigo"
            variant="soft"
            icon="i-heroicons-document-text"
            class="min-h-[44px]"
          >
            Diagnosis
          </UButton>

          <UButton
            v-if="canLogCall"
            @click="openLogCall(c)"
            color="teal"
            variant="soft"
            class="min-h-[44px]"
            icon="i-heroicons-clipboard-document-list"
          >
            Log Call / Follow-up
          </UButton>

          <UButton
            v-if="canAdvanceStage"
            @click="openDischargeModal(c)"
            color="rose"
            variant="soft"
            icon="i-heroicons-arrow-right-on-rectangle"
            class="min-h-[44px]"
          >
            Discharge
          </UButton>

          <NuxtLink
            :to="`/cases/${c.id}?from=admission`"
            class="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 flex items-center gap-1 min-h-[44px]"
          >
            <span>View</span>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4" />
          </NuxtLink>
        </div>
      </div>

      <!-- Pagination Footer -->
      <div v-if="totalPages > 1" class="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between text-xs">
        <span class="text-slate-500 dark:text-slate-400">
          Page {{ page }} of {{ totalPages }} ({{ total }} cases)
        </span>
        <div class="flex items-center space-x-1.5">
          <button
            type="button"
            @click="page--; fetchCases()"
            :disabled="page <= 1"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer"
          >
            Previous
          </button>
          <button
            type="button"
            @click="page++; fetchCases()"
            :disabled="page >= totalPages"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Discharge Patient Modal -->
    <UModal v-model="showDischargeModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
              Discharge Patient: {{ activeCase?.patient?.name }}
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">
              Discharging removes this patient from IPD. Full case history remains accessible under Patients.
            </p>
          </div>
          <button @click="showDischargeModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitDischarge" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Discharge Date &amp; Time *
            </label>
            <input
              v-model="dischargeForm.dischargeDate"
              type="datetime-local"
              required
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[44px]"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Discharge Summary &amp; Clinical Advice
            </label>
            <textarea
              v-model="dischargeForm.dischargeSummary"
              rows="4"
              placeholder="Summary of hospital stay, procedures performed, condition at discharge, diet/rest advice, and follow-up instructions..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            ></textarea>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Internal Handover Note
            </label>
            <input
              v-model="dischargeForm.note"
              type="text"
              placeholder="e.g. Patient stable, discharged with post-care instructions..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs min-h-[40px]"
            />
          </div>

          <label class="flex items-center gap-2.5 p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200/70 dark:border-teal-800 cursor-pointer">
            <input
              v-model="dischargeForm.generateSummary"
              type="checkbox"
              class="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
            />
            <span class="text-xs font-semibold text-teal-900 dark:text-teal-200">
              Generate &amp; open printable Discharge Summary after confirming discharge
            </span>
          </label>

          <div v-if="dischargeError" class="text-xs text-rose-600 dark:text-rose-400 font-medium">
            {{ dischargeError }}
          </div>

          <div class="flex items-center justify-end space-x-2 pt-3">
            <UButton
              type="button"
              @click="showDischargeModal = false"
              color="gray"
              variant="soft"
              class="min-h-[44px]"
            >
              Cancel
            </UButton>
            <UButton
              type="submit"
              :loading="submittingDischarge"
              color="rose"
              class="min-h-[44px]"
            >
              Confirm Discharge
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Log Call Slide-over Drawer -->
    <InteractionLogCallDrawer
      :is-open="showLogCall"
      :case-id="callCase?.id"
      :recipient-name="callCase?.patient?.name"
      :recipient-phone="callCase?.patient?.mobileNorm"
      @close="showLogCall = false"
      @call-logged="handleCallLogged"
    />

    <CasesRecordBpModal
      v-model="showBpModal"
      :case-id="clinicalCase?.id || null"
      :patient-name="clinicalCase?.patient?.name"
      default-context="inpatient_round"
      @saved="fetchCases"
    />

    <CasesRecordDiagnosisModal
      v-model="showDiagnosisModal"
      :case-id="clinicalCase?.id || null"
      :patient-name="clinicalCase?.patient?.name"
      :initial-diagnosis="clinicalCase?.diagnosis"
      @saved="fetchCases"
    />

    <CasesDischargeSummaryModal
      v-model="showDischargeSummaryModal"
      :case-id="dischargedCaseId"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '~/stores/auth';
import { formatDurationHuman } from '~/utils/time-format';
import { classifyBloodPressure } from '~/utils/bp-helpers';

const { t } = useI18n();
const authStore = useAuthStore();
const config = useRuntimeConfig();

const showLogCall = ref(false);
const callCase = ref<any>(null);

const showBpModal = ref(false);
const showDiagnosisModal = ref(false);
const clinicalCase = ref<any>(null);

const canManageTasks = computed(() => authStore.hasPermission('task.manage'));
const canLogCall = computed(() => authStore.hasPermission('interaction.create'));
const canAdvanceStage = computed(() => authStore.hasPermission('case.edit'));
const canEditDiagnosis = computed(() =>
  ['doctor', 'owner', 'admin', 'center_head'].includes(authStore.user?.roleCode || '')
);
const canRecordBp = computed(() =>
  ['doctor', 'owner', 'admin', 'center_head', 'admission_specialist', 'aftercare_executive', 'treatment_followup_executive'].includes(authStore.user?.roleCode || '') ||
  authStore.hasPermission('case.edit')
);

function openBpModal(c: any) {
  clinicalCase.value = c;
  showBpModal.value = true;
}

function openDiagnosisModal(c: any) {
  clinicalCase.value = c;
  showDiagnosisModal.value = true;
}

function openLogCall(c: any) {
  callCase.value = c;
  showLogCall.value = true;
}

function handleCallLogged() {
  showLogCall.value = false;
  fetchCases();
  fetchReport();
}

async function markTaskComplete(taskId: number) {
  try {
    await $fetch(`${config.public.apiBase}/tasks/${taskId}/complete`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    await Promise.all([fetchReport(), fetchCases()]);
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to complete reminder');
  }
}

async function markTaskCancelled(taskId: number) {
  if (!confirm('Are you sure you want to cancel this follow-up reminder?')) return;
  try {
    await $fetch(`${config.public.apiBase}/tasks/${taskId}/cancel`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    await Promise.all([fetchReport(), fetchCases()]);
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to cancel reminder');
  }
}

const report = ref<any>(null);
const cases = ref<any[]>([]);
const loadingCases = ref(false);
const searchQuery = ref('');

const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const totalPages = ref(1);

const showDischargeModal = ref(false);
const activeCase = ref<any>(null);
const submittingDischarge = ref(false);
const dischargeError = ref('');
const showDischargeSummaryModal = ref(false);
const dischargedCaseId = ref<number | null>(null);

const dischargeForm = ref({
  dischargeDate: '',
  note: '',
  dischargeSummary: '',
  generateSummary: true,
});

async function fetchReport() {
  try {
    const res = await $fetch<any>(`${config.public.apiBase}/reports/admission`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    report.value = res;
  } catch (err) {
    console.error('Failed to load admission report:', err);
  }
}

async function fetchCases() {
  loadingCases.value = true;
  try {
    const params = new URLSearchParams();
    params.append('careType', 'in_patient');
    params.append('stage', 'in_treatment');
    params.append('page', page.value.toString());
    params.append('pageSize', pageSize.value.toString());
    if (searchQuery.value.trim()) {
      params.append('search', searchQuery.value.trim());
    }

    const res = await $fetch<{ cases: any[]; total?: number; totalPages?: number }>(
      `${config.public.apiBase}/cases?${params.toString()}`,
      {
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
      }
    );
    if (res) {
      cases.value = res.cases || [];
      total.value = res.total ?? cases.value.length;
      totalPages.value = res.totalPages || Math.ceil(total.value / pageSize.value) || 1;
    }
  } catch (err) {
    console.error('Failed to load admitted IPD cases:', err);
  } finally {
    loadingCases.value = false;
  }
}

function openDischargeModal(c: any) {
  activeCase.value = c;
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  dischargeForm.value = {
    dischargeDate: now.toISOString().slice(0, 16),
    note: '',
    dischargeSummary: c.dischargeSummary || '',
    generateSummary: true,
  };
  dischargeError.value = '';
  showDischargeModal.value = true;
}

async function submitDischarge() {
  if (!activeCase.value) return;
  submittingDischarge.value = true;
  dischargeError.value = '';
  const targetCaseId = activeCase.value.id;
  const shouldOpenSummary = dischargeForm.value.generateSummary;
  try {
    const dtIso = dischargeForm.value.dischargeDate
      ? new Date(dischargeForm.value.dischargeDate).toISOString()
      : new Date().toISOString();

    await $fetch(`${config.public.apiBase}/cases/${targetCaseId}/treatment-completed`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        treatmentCompletedAt: dtIso,
        dischargeDate: dtIso,
        note: dischargeForm.value.note || 'Discharged from IPD.',
        dischargeSummary: dischargeForm.value.dischargeSummary?.trim() || null,
      },
    });

    showDischargeModal.value = false;
    await Promise.all([fetchReport(), fetchCases()]);
    if (shouldOpenSummary) {
      dischargedCaseId.value = targetCaseId;
      showDischargeSummaryModal.value = true;
    }
  } catch (err: any) {
    dischargeError.value = err?.data?.error?.message || 'Failed to discharge patient';
  } finally {
    submittingDischarge.value = false;
  }
}

async function loadAllData() {
  await Promise.all([fetchReport(), fetchCases()]);
}

onMounted(() => {
  loadAllData();
});
</script>
