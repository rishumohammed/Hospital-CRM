<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {{ t('aftercare.title') }}
        </h1>
      </div>

      <div class="flex items-center flex-wrap gap-2">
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

    <!-- KPI Summary Cards -->
    <div class="grid grid-cols-2 md:grid-cols-5 gap-3">
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Total Cases
        </p>
        <p class="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
          {{ report?.totalCases || 0 }}
        </p>
      </div>

      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Active Follow-ups
        </p>
        <p class="text-2xl font-semibold text-teal-600 dark:text-teal-400 mt-1">
          {{ report?.activeCases || 0 }}
        </p>
      </div>

      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Call On-Time %
        </p>
        <p class="text-2xl font-semibold text-blue-600 dark:text-blue-400 mt-1">
          {{ report?.calls?.onTimeRate || 0 }}%
        </p>
      </div>

      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Meds Adherence
        </p>
        <p class="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
          {{ report?.clinical?.adherenceRate != null ? report.clinical.adherenceRate + '%' : '—' }}
        </p>
      </div>

      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Feedback Avg
        </p>
        <p class="text-2xl font-semibold text-amber-500 dark:text-amber-400 mt-1">
          {{ report?.feedback?.average != null ? report.feedback.average + ' / 10' : '—' }}
        </p>
      </div>
    </div>

    <!-- Tab Navigation -->
    <div class="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
      <button
        type="button"
        @click="activeTab = 'all'"
        :class="[
          'px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap min-h-[44px]',
          activeTab === 'all'
            ? 'bg-emerald-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        ]"
      >
        All Active Cases ({{ activeCasesCount }})
      </button>

      <button
        type="button"
        @click="activeTab = 'completed'"
        :class="[
          'px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap min-h-[44px]',
          activeTab === 'completed'
            ? 'bg-slate-800 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        ]"
      >
        Completed / Closed (Last 7 Days)
      </button>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="py-12 flex justify-center items-center">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-emerald-600 animate-spin" />
    </div>

    <!-- Cases List View -->
    <div v-else class="space-y-4">
      <div v-if="filteredCases.length === 0" class="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-3">
        <div class="w-16 h-16 mx-auto rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400">
          <UIcon name="i-heroicons-heart" class="w-8 h-8" />
        </div>
        <p class="text-slate-400 text-sm">No cases found in this view.</p>
      </div>

      <div v-else class="space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            v-for="c in paginatedCases"
            :key="c.id"
            class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <span
                :class="[
                  'text-[10px] font-semibold px-2.5 py-1 rounded-full uppercase',
                  c.stage === 'aftercare_follow_up'
                    ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                    : 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300'
                ]"
              >
                {{ formatStage(c.stage) }}
              </span>

              <span class="text-xs font-mono font-semibold text-slate-400">
                {{ c.patient?.patientCode }}
              </span>
            </div>

            <div>
              <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-emerald-600">
                <NuxtLink :to="`/cases/${c.id}?from=aftercare`">
                  {{ c.patient?.name }}
                </NuxtLink>
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                📞 {{ c.patient?.mobileNorm }} &bull; {{ c.careType?.toUpperCase() }}
              </p>
            </div>

            <div class="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-1">
              <p v-if="c.dischargeDate" class="text-slate-600 dark:text-slate-400">
                <strong>Discharged:</strong> {{ new Date(c.dischargeDate).toLocaleDateString() }}
              </p>
              <p v-else-if="c.treatmentCompletedAt" class="text-slate-600 dark:text-slate-400">
                <strong>Completed:</strong> {{ new Date(c.treatmentCompletedAt).toLocaleDateString() }}
              </p>
              <p v-if="c.planNote" class="text-slate-500 line-clamp-1 italic">
                "{{ c.planNote }}"
              </p>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <UButton
              @click="openAftercareCallModal(c)"
              color="emerald"
              variant="solid"
              icon="i-heroicons-clipboard-document-check"
              class="min-h-[44px] flex-1 justify-center text-xs"
            >
              {{ t('aftercare.log_aftercare_call') }}
            </UButton>

            <NuxtLink
              v-if="c.stage === 'completed'"
              :to="`/cases/${c.id}?from=aftercare`"
              class="min-h-[44px] px-4 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              View Details
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- Pagination Footer -->
      <div v-if="totalPages > 1" class="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between text-xs">
        <span class="text-slate-500 dark:text-slate-400">
          Page {{ currentPage }} of {{ totalPages }} ({{ filteredCases.length }} cases)
        </span>
        <div class="flex items-center space-x-1.5">
          <button
            type="button"
            @click="currentPage--"
            :disabled="currentPage <= 1"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer"
          >
            Previous
          </button>
          <button
            type="button"
            @click="currentPage++"
            :disabled="currentPage >= totalPages"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    </div>
  <!-- Log Aftercare Call Modal -->
    <UModal v-model="showCallModal" :ui="{ width: 'sm:max-w-xl' }">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {{ t('aftercare.log_aftercare_call') }}
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">
              {{ selectedCase?.patient?.name }} ({{ selectedCase?.patient?.mobileNorm }})
            </p>
          </div>
          <button @click="showCallModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitAftercareCall" class="space-y-4">
          <!-- 1. General Condition -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              {{ t('aftercare.general_condition') }} *
            </label>
            <div class="grid grid-cols-3 gap-2">
              <button
                type="button"
                @click="callForm.generalCondition = 'better'"
                :class="[
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  callForm.generalCondition === 'better'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                {{ t('aftercare.better') }}
              </button>

              <button
                type="button"
                @click="callForm.generalCondition = 'same'"
                :class="[
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  callForm.generalCondition === 'same'
                    ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                {{ t('aftercare.same') }}
              </button>

              <button
                type="button"
                @click="callForm.generalCondition = 'worse'"
                :class="[
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  callForm.generalCondition === 'worse'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                {{ t('aftercare.worse') }}
              </button>
            </div>
          </div>

          <!-- 2. Medicines Taken -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              {{ t('aftercare.medicines_taken') }} *
            </label>
            <div class="grid grid-cols-3 gap-2">
              <button
                type="button"
                @click="callForm.medicinesTaken = 'yes'"
                :class="[
                  'py-2 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  callForm.medicinesTaken === 'yes'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                {{ t('aftercare.yes') }}
              </button>

              <button
                type="button"
                @click="callForm.medicinesTaken = 'partly'"
                :class="[
                  'py-2 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  callForm.medicinesTaken === 'partly'
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                {{ t('aftercare.partly') }}
              </button>

              <button
                type="button"
                @click="callForm.medicinesTaken = 'no'"
                :class="[
                  'py-2 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  callForm.medicinesTaken === 'no'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                {{ t('aftercare.no') }}
              </button>
            </div>
          </div>

          <!-- 3. New / Worsening Symptoms -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              {{ t('aftercare.symptoms') }}
            </label>
            <input
              v-model="callForm.symptoms"
              type="text"
              placeholder="e.g. none, or mild nausea, pain at incision"
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs min-h-[44px]"
            />
          </div>

          <!-- 4. Diet & Rest Followed -->
          <div class="flex items-center space-x-2">
            <input
              id="dietRestCheck"
              v-model="callForm.dietRestFollowed"
              type="checkbox"
              class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
            />
            <label for="dietRestCheck" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {{ t('aftercare.diet_rest_followed') }}
            </label>
          </div>

          <!-- 5. Feedback Rating (0 - 10) -->
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="text-xs font-semibold uppercase text-slate-500">
                {{ t('aftercare.feedback_score') }}
              </label>
              <span class="text-xs font-mono font-semibold text-emerald-600">
                {{ callForm.feedbackScore != null ? callForm.feedbackScore + ' / 10' : 'Not rated' }}
              </span>
            </div>
            <input
              v-model.number="callForm.feedbackScore"
              type="range"
              min="0"
              max="10"
              class="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
            <p v-if="callForm.feedbackScore != null && callForm.feedbackScore <= 6" class="mt-1 text-[11px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
              <UIcon name="i-heroicons-exclamation-triangle" class="w-3.5 h-3.5" />
              <span>{{ t('aftercare.low_feedback_warning') }}</span>
            </p>
          </div>

          <!-- 6. Review Visit Booking -->
          <div class="space-y-2">
            <div class="flex items-center space-x-2">
              <input
                id="reviewVisitCheck"
                v-model="callForm.reviewVisitBooked"
                type="checkbox"
                class="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
              />
              <label for="reviewVisitCheck" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {{ t('aftercare.review_visit') }}
              </label>
            </div>

            <div v-if="callForm.reviewVisitBooked">
              <input
                v-model="callForm.reviewVisitDate"
                type="datetime-local"
                required
                class="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs min-h-[44px]"
              />
            </div>
          </div>

          <!-- 7. Cured Completely / Close Case Outcome -->
          <div class="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 space-y-3">
            <label class="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                :checked="isCuredCompletelySelected"
                @change="toggleCuredCompletely(($event.target as HTMLInputElement).checked)"
                class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span class="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                Cured Completely (Mark Case Completed &amp; Close)
              </span>
            </label>

            <div>
              <label class="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                Or Close Case With Outcome (Optional)
              </label>
              <select
                v-model="callForm.closureCodeId"
                class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs min-h-[40px]"
              >
                <option :value="null">Keep Active in After Care</option>
                <option v-for="cc in closureCodes" :key="cc.id" :value="cc.id">
                  {{ cc.labelEn }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                Call / Closure Note (Optional)
              </label>
              <textarea
                v-model="callForm.note"
                rows="2"
                placeholder="e.g. Patient recovered fully, no further follow-up needed..."
                class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              ></textarea>
            </div>
          </div>

          <div class="flex items-center justify-end space-x-2 pt-3">
            <UButton
              type="button"
              @click="showCallModal = false"
              color="gray"
              variant="soft"
              class="min-h-[44px]"
            >
              Cancel
            </UButton>
            <UButton
              type="submit"
              :loading="submittingCall"
              color="emerald"
              class="min-h-[44px]"
            >
              {{ callForm.closureCodeId ? 'Save Log & Close Case' : 'Save After Care Call' }}
            </UButton>
          </div>
        </form>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '~/stores/auth';

const { t } = useI18n();
const authStore = useAuthStore();
const config = useRuntimeConfig();

const activeTab = ref<'all' | 'completed'>('all');
const cases = ref<any[]>([]);
const report = ref<any>(null);
const closureCodes = ref<any[]>([]);
const loading = ref(true);

const showCallModal = ref(false);
const submittingCall = ref(false);
const selectedCase = ref<any>(null);

const callForm = ref({
  generalCondition: 'better' as 'better' | 'same' | 'worse',
  medicinesTaken: 'yes' as 'yes' | 'partly' | 'no',
  symptoms: 'none',
  dietRestFollowed: true,
  reviewVisitBooked: false,
  reviewVisitDate: '',
  feedbackScore: null as number | null,
  closureCodeId: null as number | null,
  note: '',
});

const curedCompletelyCodeId = computed(() => {
  const found = closureCodes.value.find(
    (cc: any) => cc.code === 'CURED_COMPLETELY' || String(cc.labelEn || '').toLowerCase().includes('cured')
  );
  return found?.id ?? null;
});

const isCuredCompletelySelected = computed(
  () => curedCompletelyCodeId.value != null && callForm.value.closureCodeId === curedCompletelyCodeId.value
);

function toggleCuredCompletely(checked: boolean) {
  if (checked && curedCompletelyCodeId.value != null) {
    callForm.value.closureCodeId = curedCompletelyCodeId.value;
  } else if (!checked && isCuredCompletelySelected.value) {
    callForm.value.closureCodeId = null;
  }
}

const activeCasesCount = computed(() =>
  (Array.isArray(cases.value) ? cases.value : []).filter((c: any) => c.stage === 'aftercare_follow_up').length
);

const filteredCases = computed(() => {
  const list = Array.isArray(cases.value) ? cases.value : [];
  if (activeTab.value === 'completed') {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return list.filter((c: any) => {
      if (c.stage !== 'completed') return false;
      const closedAt = new Date(c.updatedAt || c.treatmentCompletedAt || c.createdAt).getTime();
      return !Number.isNaN(closedAt) && closedAt >= sevenDaysAgo;
    });
  }
  return list.filter((c: any) => c.stage === 'aftercare_follow_up');
});

const currentPage = ref(1);
const pageSize = ref(15);
const totalPages = computed(() => Math.ceil(filteredCases.value.length / pageSize.value) || 1);
const paginatedCases = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return filteredCases.value.slice(start, start + pageSize.value);
});

watch(activeTab, () => {
  currentPage.value = 1;
});

function formatStage(stage: string) {
  return t(`cases.stages.${stage}`, stage);
}

function openAftercareCallModal(c: any) {
  selectedCase.value = c;
  callForm.value = {
    generalCondition: 'better',
    medicinesTaken: 'yes',
    symptoms: 'none',
    dietRestFollowed: true,
    reviewVisitBooked: false,
    reviewVisitDate: '',
    feedbackScore: 8,
    closureCodeId: null,
    note: '',
  };
  showCallModal.value = true;
}

async function loadAllData() {
  if (!authStore.token) {
    loading.value = false;
    return;
  }
  loading.value = true;
  try {
    const [casesRes, repRes, ccRes] = await Promise.all([
      $fetch<any>(`${config.public.apiBase}/cases?stages=aftercare_follow_up,completed&pageSize=100`, {
        headers: { authorization: `Bearer ${authStore.token}` },
      }),
      $fetch<any>(`${config.public.apiBase}/reports/aftercare`, {
        headers: { authorization: `Bearer ${authStore.token}` },
      }),
      $fetch<any>(`${config.public.apiBase}/picklists/closure-codes`, {
        headers: { authorization: `Bearer ${authStore.token}` },
      }),
    ]);

    cases.value = Array.isArray(casesRes?.cases)
      ? casesRes.cases
      : Array.isArray(casesRes?.data)
        ? casesRes.data
        : Array.isArray(casesRes)
          ? casesRes
          : [];
    report.value = repRes;
    closureCodes.value = Array.isArray(ccRes?.items)
      ? ccRes.items
      : Array.isArray(ccRes?.data)
        ? ccRes.data
        : Array.isArray(ccRes)
          ? ccRes
          : [];
  } catch (err) {
    console.error('Failed to load aftercare data:', err);
  } finally {
    loading.value = false;
  }
}

async function submitAftercareCall() {
  if (!selectedCase.value) return;
  submittingCall.value = true;
  try {
    const payload = {
      caseId: selectedCase.value.id,
      durationSeconds: 90,
      details: {
        generalCondition: callForm.value.generalCondition,
        medicinesTaken: callForm.value.medicinesTaken,
        symptoms: callForm.value.symptoms || 'none',
        dietRestFollowed: callForm.value.dietRestFollowed,
        reviewVisitBooked: callForm.value.reviewVisitBooked,
        reviewVisitDate: callForm.value.reviewVisitBooked && callForm.value.reviewVisitDate
          ? new Date(callForm.value.reviewVisitDate).toISOString()
          : null,
        feedbackScore: callForm.value.feedbackScore,
        escalateToDoctor: false,
        escalationReason: null,
      },
      closureCodeId: callForm.value.closureCodeId || null,
      note: callForm.value.note?.trim() || '',
      escalateToDoctor: false,
      escalationReason: null,
    };

    await $fetch(`${config.public.apiBase}/interactions/aftercare-call`, {
      method: 'POST',
      headers: { authorization: `Bearer ${authStore.token}` },
      body: payload,
    });

    showCallModal.value = false;
    await loadAllData();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to record aftercare call');
  } finally {
    submittingCall.value = false;
  }
}

onMounted(() => {
  loadAllData();
});
</script>
