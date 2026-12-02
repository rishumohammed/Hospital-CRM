<template>
  <UModal :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)">
    <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {{ initialDiagnosis ? 'Update Diagnosis' : 'Record Diagnosis' }}
          </h3>
          <p v-if="patientName" class="text-xs text-slate-500 mt-0.5">
            Patient: <span class="font-semibold text-slate-700 dark:text-slate-300">{{ patientName }}</span>
          </p>
        </div>
        <button type="button" @click="$emit('update:modelValue', false)" class="text-slate-400 hover:text-slate-600">
          <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
        </button>
      </div>

      <form @submit.prevent="submit" class="space-y-4">
        <div>
          <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
            Diagnosis Type
          </label>
          <select
            v-model="form.diagnosisType"
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold min-h-[44px]"
          >
            <option value="provisional">Provisional Diagnosis</option>
            <option value="working">Working Diagnosis</option>
            <option value="final">Final Diagnosis</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
            Diagnosis *
          </label>
          <textarea
            v-model="form.diagnosis"
            rows="3"
            required
            minlength="2"
            maxlength="2000"
            placeholder="Enter primary diagnosis (e.g., Lumbar Spondylosis / Gridhrasi, Essential Hypertension)..."
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
          ></textarea>
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
            Clinical Notes
          </label>
          <textarea
            v-model="form.clinicalNotes"
            rows="2"
            maxlength="2000"
            placeholder="Supporting symptoms, observations, or differential notes..."
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
          ></textarea>
        </div>

        <div v-if="errorMessage" class="text-xs text-rose-600 font-medium">
          {{ errorMessage }}
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <UButton type="button" @click="$emit('update:modelValue', false)" color="gray" variant="ghost">
            Cancel
          </UButton>
          <UButton type="submit" color="teal" :loading="submitting" class="min-h-[42px]">
            Save Diagnosis
          </UButton>
        </div>
      </form>
    </div>
  </UModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useAuthStore } from '~/stores/auth';

const props = defineProps<{
  modelValue: boolean;
  caseId: number | null;
  patientName?: string;
  initialDiagnosis?: string | null;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'saved', payload: { case: any; entry: any }): void;
}>();

const authStore = useAuthStore();
const config = useRuntimeConfig();

const submitting = ref(false);
const errorMessage = ref('');
const form = ref({
  diagnosis: '',
  diagnosisType: 'provisional' as 'provisional' | 'working' | 'final',
  clinicalNotes: '',
});

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      form.value = {
        diagnosis: props.initialDiagnosis || '',
        diagnosisType: 'provisional',
        clinicalNotes: '',
      };
      errorMessage.value = '';
    }
  }
);

async function submit() {
  if (!props.caseId) return;
  if (!form.value.diagnosis.trim() || form.value.diagnosis.trim().length < 2) {
    errorMessage.value = 'Please enter a valid diagnosis.';
    return;
  }

  submitting.value = true;
  errorMessage.value = '';
  try {
    const res = await $fetch<{ case: any; entry: any }>(`${config.public.apiBase}/cases/${props.caseId}/diagnosis`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        diagnosis: form.value.diagnosis.trim(),
        diagnosisType: form.value.diagnosisType,
        clinicalNotes: form.value.clinicalNotes.trim() || null,
      },
    });
    emit('saved', res);
    emit('update:modelValue', false);
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || 'Failed to record diagnosis';
  } finally {
    submitting.value = false;
  }
}
</script>

