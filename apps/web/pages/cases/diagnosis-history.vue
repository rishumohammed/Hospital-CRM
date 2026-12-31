<template>
  <div class="space-y-6">
    <!-- Top Bar -->
    <div class="flex items-center justify-between gap-3">
      <NuxtLink
        :to="caseId ? `/cases/${caseId}` : '/cases'"
        class="inline-flex items-center text-sm font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors gap-1.5 min-h-[44px]"
      >
        <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
        <span>Back to Case #{{ caseId }}</span>
      </NuxtLink>

      <UButton
        @click="fetchHistory"
        color="gray"
        variant="soft"
        icon="i-heroicons-arrow-path"
        class="min-h-[40px]"
      >
        Refresh
      </UButton>
    </div>

    <div v-if="loading" class="py-12 flex justify-center">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
    </div>

    <div v-else-if="!caseData" class="bg-white dark:bg-slate-800 rounded-2xl p-10 text-center border border-slate-200 dark:border-slate-700">
      <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">Case not found.</p>
    </div>

    <template v-else>
      <!-- Header Card -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Diagnosis History
          </p>
          <h1 class="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            {{ caseData.patient?.name || 'Patient' }}
            <span v-if="caseData.patient?.patientCode" class="text-xs font-mono font-normal px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 ml-1">
              {{ caseData.patient.patientCode }}
            </span>
          </h1>
          <p class="text-xs text-slate-500 mt-1">
            Case #{{ caseData.id }} &bull; {{ caseData.department?.labelEn || 'General' }}
          </p>
        </div>

        <div class="text-left sm:text-right">
          <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Entries</span>
          <span class="text-2xl font-bold text-slate-900 dark:text-slate-100">{{ diagnoses.length }}</span>
        </div>
      </div>

      <!-- Current Primary Diagnosis -->
      <div class="bg-indigo-50/60 dark:bg-indigo-950/30 rounded-2xl p-5 border border-indigo-200/70 dark:border-indigo-800/60 space-y-2">
        <span class="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
          Current Primary Diagnosis
        </span>
        <p v-if="caseData.diagnosis" class="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-pre-line">
          {{ caseData.diagnosis }}
        </p>
        <p v-else class="text-xs text-slate-500 italic">No primary diagnosis recorded yet.</p>
        <p
          v-if="diagnoses[0]?.clinicalNotes"
          class="text-xs text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-900/60 p-3 rounded-xl border border-indigo-100 dark:border-indigo-900/60 whitespace-pre-line"
        >
          {{ diagnoses[0].clinicalNotes }}
        </p>
        <p v-if="caseData.diagnosisUpdatedAt" class="text-xs text-slate-500">
          Updated {{ new Date(caseData.diagnosisUpdatedAt).toLocaleString() }}
          <span v-if="caseData.diagnosisUpdatedBy"> by {{ caseData.diagnosisUpdatedBy.name }}</span>
        </p>
      </div>

      <!-- Previous History List (skip latest entry already shown above) -->
      <div v-if="previousDiagnoses.length > 0" class="space-y-3">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Previous Diagnoses
        </p>
        <div
          v-for="d in previousDiagnoses"
          :key="d.id"
          class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-2"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="px-2.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold text-xs">
              {{ formatDiagnosisType(d.diagnosisType) }}
            </span>
            <span class="text-xs text-slate-400">
              {{ new Date(d.recordedAt).toLocaleString() }}
            </span>
          </div>

          <p class="text-sm font-medium text-slate-900 dark:text-slate-100 whitespace-pre-line">
            {{ d.diagnosis }}
          </p>

          <p v-if="d.clinicalNotes" class="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-slate-800 whitespace-pre-line">
            {{ d.clinicalNotes }}
          </p>

          <p v-if="d.recordedBy" class="text-xs text-slate-400">
            Recorded by {{ d.recordedBy.name }}
          </p>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '~/stores/auth';

const route = useRoute();
const authStore = useAuthStore();
const config = useRuntimeConfig();

const caseId = computed(() => Number(route.query.caseId || 0));
const loading = ref(true);
const caseData = ref<any>(null);

const diagnoses = computed(() => caseData.value?.diagnoses || []);
const previousDiagnoses = computed(() => diagnoses.value.slice(1));

function formatDiagnosisType(type: string) {
  if (!type) return 'Provisional';
  return type.charAt(0).toUpperCase() + type.slice(1);
}

async function fetchHistory() {
  if (!caseId.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  try {
    const res = await $fetch<any>(`${config.public.apiBase}/cases/${caseId.value}`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    caseData.value = res;
  } catch (err) {
    console.error('Failed to load diagnosis history:', err);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  fetchHistory();
});
</script>

