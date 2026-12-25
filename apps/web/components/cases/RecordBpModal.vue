<template>
  <UModal :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)">
    <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Record Blood Pressure (BP)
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
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Systolic (mmHg)
            </label>
            <input
              v-model.number="form.systolic"
              type="number"
              min="40"
              max="300"
              placeholder="120"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono font-semibold min-h-[44px]"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Diastolic (mmHg)
            </label>
            <input
              v-model.number="form.diastolic"
              type="number"
              min="20"
              max="200"
              placeholder="80"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono font-semibold min-h-[44px]"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Pulse (bpm)
            </label>
            <input
              v-model.number="form.pulse"
              type="number"
              min="20"
              max="250"
              placeholder="72"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono min-h-[44px]"
            />
          </div>
        </div>

        <!-- Live BP Classification Preview -->
        <div v-if="bpPreview" class="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
          <span class="font-mono font-bold text-slate-800 dark:text-slate-200">
            {{ form.systolic }}/{{ form.diastolic }} mmHg
          </span>
          <span :class="['px-2.5 py-0.5 rounded-full font-semibold', bpPreview.badgeClass]">
            {{ bpPreview.label }}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Context</label>
            <select
              v-model="form.context"
              class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[44px]"
            >
              <option value="consultation">Consultation</option>
              <option value="inpatient_round">IPD Ward Round</option>
              <option value="periodic_visit">Periodic Treatment Session</option>
              <option value="other">General / Other</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Position</label>
            <select
              v-model="form.position"
              class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[44px]"
            >
              <option value="">Unspecified</option>
              <option value="sitting">Sitting</option>
              <option value="standing">Standing</option>
              <option value="supine">Supine (Lying)</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Notes</label>
          <input
            v-model="form.notes"
            type="text"
            maxlength="500"
            placeholder="Optional observation (e.g., resting BP, post-therapy)..."
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
          />
        </div>

        <div v-if="errorMessage" class="text-xs text-rose-600 font-medium">
          {{ errorMessage }}
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <UButton type="button" @click="$emit('update:modelValue', false)" color="gray" variant="ghost">
            Cancel
          </UButton>
          <UButton type="submit" color="teal" :loading="submitting" class="min-h-[42px]">
            Save BP Reading
          </UButton>
        </div>
      </form>
    </div>
  </UModal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { classifyBloodPressure } from '~/utils/bp-helpers';

const props = defineProps<{
  modelValue: boolean;
  caseId: number | null;
  patientName?: string;
  defaultContext?: 'consultation' | 'inpatient_round' | 'periodic_visit' | 'other';
  scheduledVisitId?: number | null;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'saved', vital: any): void;
}>();

const authStore = useAuthStore();
const config = useRuntimeConfig();

const submitting = ref(false);
const errorMessage = ref('');
const form = ref({
  systolic: undefined as number | undefined,
  diastolic: undefined as number | undefined,
  pulse: undefined as number | undefined,
  position: '' as '' | 'sitting' | 'standing' | 'supine',
  context: (props.defaultContext || 'other') as 'consultation' | 'inpatient_round' | 'periodic_visit' | 'other',
  notes: '',
});

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      form.value = {
        systolic: undefined,
        diastolic: undefined,
        pulse: undefined,
        position: '',
        context: props.defaultContext || 'other',
        notes: '',
      };
      errorMessage.value = '';
    }
  }
);

const bpPreview = computed(() => {
  if (
    typeof form.value.systolic === 'number' &&
    typeof form.value.diastolic === 'number' &&
    form.value.systolic > 0 &&
    form.value.diastolic > 0
  ) {
    return classifyBloodPressure(form.value.systolic, form.value.diastolic);
  }
  return null;
});

async function submit() {
  if (!props.caseId) return;
  const sys = typeof form.value.systolic === 'number' && !Number.isNaN(form.value.systolic) ? form.value.systolic : null;
  const dia = typeof form.value.diastolic === 'number' && !Number.isNaN(form.value.diastolic) ? form.value.diastolic : null;
  const pulse = typeof form.value.pulse === 'number' && !Number.isNaN(form.value.pulse) ? form.value.pulse : null;
  if (sys != null && dia != null && sys <= dia) {
    errorMessage.value = 'Systolic BP must be greater than diastolic BP.';
    return;
  }

  submitting.value = true;
  errorMessage.value = '';
  try {
    const res = await $fetch<{ vital: any }>(`${config.public.apiBase}/cases/${props.caseId}/vitals`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        systolic: sys,
        diastolic: dia,
        pulse,
        position: form.value.position || null,
        context: form.value.context,
        scheduledVisitId: props.scheduledVisitId || null,
        notes: form.value.notes.trim() || null,
      },
    });
    emit('saved', res.vital);
    emit('update:modelValue', false);
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || 'Failed to record blood pressure';
  } finally {
    submitting.value = false;
  }
}
</script>

