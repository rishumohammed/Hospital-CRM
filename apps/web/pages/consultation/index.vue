<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Consultation
        </h1>
      </div>

      <div class="flex items-center gap-2">
        <UButton
          @click="fetchCases"
          color="gray"
          variant="soft"
          icon="i-heroicons-arrow-path"
          class="min-h-[44px]"
        >
          Refresh
        </UButton>
      </div>
    </div>

    <!-- Doctor KPI Cards -->
    <div v-if="isDoctor" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div
        @click="doctorStatusTab = 'pending'"
        :class="[
          'bg-white dark:bg-slate-800 p-5 rounded-2xl border transition-all cursor-pointer shadow-sm',
          doctorStatusTab === 'pending' ? 'border-amber-400 ring-2 ring-amber-500/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Waiting / Pending</p>
        <p class="text-2xl font-bold text-amber-600 mt-1">{{ doctorPendingCount }}</p>
      </div>
      <div
        @click="doctorStatusTab = 'completed'"
        :class="[
          'bg-white dark:bg-slate-800 p-5 rounded-2xl border transition-all cursor-pointer shadow-sm',
          doctorStatusTab === 'completed' ? 'border-emerald-400 ring-2 ring-emerald-500/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Completed</p>
        <p class="text-2xl font-bold text-emerald-600 mt-1">{{ doctorCompletedCount }}</p>
      </div>
    </div>

    <!-- Queue Tabs & Search -->
    <div class="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center justify-between gap-3">
      <div v-if="isDoctor" class="flex items-center gap-1.5 flex-wrap">
        <button
          v-for="tab in doctorTabs"
          :key="tab.key"
          type="button"
          @click="doctorStatusTab = tab.key"
          :class="[
            'px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
            doctorStatusTab === tab.key
              ? 'bg-teal-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          ]"
        >
          {{ tab.label }} ({{ tab.count }})
        </button>
      </div>
      <div v-else class="flex items-center gap-1.5 flex-wrap">
        <button
          v-for="tab in layerTabs"
          :key="tab.key"
          type="button"
          @click="selectedLayer = tab.key"
          :class="[
            'px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
            selectedLayer === tab.key
              ? 'bg-teal-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          ]"
        >
          {{ tab.label }} ({{ tab.count }})
        </button>
      </div>

      <div class="flex items-center gap-2 flex-1 min-w-[240px] max-w-md">
        <div class="relative flex-1">
          <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            v-model="searchQuery"
            @keyup.enter="page = 1; fetchCases()"
            type="text"
            placeholder="Search patient name, phone, or UHID..."
            class="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[40px]"
          />
        </div>
        <UButton @click="page = 1; fetchCases()" color="teal" class="min-h-[40px]">Search</UButton>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="py-12 flex justify-center">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
    </div>

    <!-- Empty -->
    <div v-else-if="filteredLayerCases.length === 0" class="bg-white dark:bg-slate-800 rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-700 shadow-sm">
      <UIcon name="i-heroicons-heart" class="w-10 h-10 text-slate-300 mx-auto mb-3" />
      <h3 class="text-base font-semibold text-slate-800 dark:text-slate-200">
        No patients waiting for consultation
      </h3>
      <p class="text-xs text-slate-500 mt-1">
        Check in patients from Reception to start their consultation.
      </p>
    </div>

    <!-- Cases List -->
    <div v-else class="space-y-3">
      <div
        v-for="c in filteredLayerCases"
        :key="c.id"
        class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div class="flex items-start gap-4">
          <div class="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 flex items-center justify-center font-semibold text-lg shrink-0">
            {{ c.patient?.name ? c.patient.name.charAt(0).toUpperCase() : 'P' }}
          </div>

          <div>
            <div class="flex flex-wrap items-center gap-2">
              <NuxtLink
                :to="`/cases/${c.id}?from=consultation`"
                class="font-semibold text-base text-slate-900 dark:text-slate-100 hover:text-teal-600"
              >
                {{ c.patient?.name }}
              </NuxtLink>
              <span class="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                {{ c.patient?.patientCode }}
              </span>
              <span
                :class="[
                  'text-xs font-semibold px-2.5 py-0.5 rounded-full',
                  c.stage === 'missed'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                    : c.stage === 'visited'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
                ]"
              >
                {{ c.stage === 'missed' ? 'Missed · Sent to Follow-up' : c.stage === 'visited' ? 'Waiting for Consultation' : 'Completed' }}
              </span>
              <span
                v-if="!isDoctor"
                :class="[
                  'text-[11px] font-semibold px-2.5 py-0.5 rounded-full',
                  c.consultationLayer === 'specialist'
                    ? 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
                    : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
                ]"
              >
                {{ c.consultationLayer === 'specialist' ? 'Layer 2 · Specialist' : 'Layer 1 · Normal / Duty' }}
              </span>
              <span
                v-if="c.consultationMode === 'online'"
                class="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300"
              >
                <UIcon name="i-heroicons-video-camera" class="w-3.5 h-3.5" />
                Online Consultation
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
              <span class="flex items-center gap-1">
                <UIcon name="i-heroicons-phone" class="w-3.5 h-3.5" />
                {{ c.patient?.mobileNorm }}
              </span>
              <span v-if="c.department">•</span>
              <span v-if="c.department">{{ c.department.labelEn }}</span>
              <span v-if="c.treatingDoctor">•</span>
              <span v-if="c.treatingDoctor">Dr. {{ c.treatingDoctor.name.replace(/^Dr\.?\s*/i, '') }}</span>
              <span>•</span>
              <span>
                Checked-in: {{ new Date(c.consultationCompletedAt || c.createdAt).toLocaleString() }}
              </span>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex items-center flex-wrap gap-2 self-end md:self-center">
          <NuxtLink
            :to="`/cases/${c.id}?from=consultation`"
            class="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 flex items-center gap-1 min-h-[42px]"
          >
            <span>View Details</span>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4" />
          </NuxtLink>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between text-xs">
        <span class="text-slate-500">Page {{ page }} of {{ totalPages }} ({{ total }} records)</span>
        <div class="flex items-center gap-1.5">
          <button type="button" @click="page--; fetchCases()" :disabled="page <= 1" class="px-3 py-1.5 rounded-lg border disabled:opacity-40 font-semibold">Previous</button>
          <button type="button" @click="page++; fetchCases()" :disabled="page >= totalPages" class="px-3 py-1.5 rounded-lg border disabled:opacity-40 font-semibold">Next</button>
        </div>
      </div>
    </div>

    <!-- Record Consultation Outcome Modal -->
    <UModal v-model="showOutcomeModal">
      <div class="bg-white dark:bg-slate-800 rounded-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div class="flex items-center justify-between px-6 pt-5 pb-3 border-b border-slate-100 dark:border-slate-700 shrink-0">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Consultation Outcome: {{ activeCase?.patient?.name }}
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">
              Select next clinical path for this patient.
            </p>
          </div>
          <button type="button" @click="showOutcomeModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitOutcome" class="flex flex-col flex-1 min-h-0">
          <div class="overflow-y-auto px-6 py-4 space-y-4 flex-1">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1.5">Outcome Decision *</label>
            <div class="grid grid-cols-1 gap-2">
              <button
                type="button"
                @click="outcomeForm.careType = 'consultation_only'"
                :class="[
                  'p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between',
                  outcomeForm.careType === 'consultation_only'
                    ? 'bg-blue-50 border-blue-500 text-blue-900 dark:bg-blue-950/50 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                ]"
              >
                <div>
                  <div class="text-xs font-bold flex items-center gap-1.5">
                    <UIcon name="i-heroicons-heart" class="w-4 h-4 text-blue-600" />
                    <span>Consultation Only</span>
                  </div>
                  <div class="text-[11px] opacity-75">Moves directly to Patients &amp; Consultation History</div>
                </div>
              </button>

              <button
                type="button"
                @click="outcomeForm.careType = 'in_patient'"
                :class="[
                  'p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between',
                  outcomeForm.careType === 'in_patient'
                    ? 'bg-amber-50 border-amber-500 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200 ring-2 ring-amber-500/20'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                ]"
              >
                <div>
                  <div class="text-xs font-bold flex items-center gap-1.5">
                    <UIcon name="i-heroicons-building-office-2" class="w-4 h-4 text-amber-600" />
                    <span>Advised IPD Admission</span>
                  </div>
                  <div class="text-[11px] opacity-75">Moves to Cases Kanban (Treatment Advised) for admission pipeline</div>
                </div>
              </button>

              <button
                type="button"
                @click="outcomeForm.careType = 'opd_course'"
                :class="[
                  'p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between',
                  outcomeForm.careType === 'opd_course'
                    ? 'bg-teal-50 border-teal-500 text-teal-900 dark:bg-teal-950/50 dark:text-teal-200 ring-2 ring-teal-500/20'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                ]"
              >
                <div>
                  <div class="text-xs font-bold flex items-center gap-1.5">
                    <UIcon name="i-heroicons-calendar-days" class="w-4 h-4 text-teal-600" />
                    <span>Advised Periodic Treatment</span>
                  </div>
                  <div class="text-[11px] opacity-75">Moves to Cases Kanban (Treatment Advised) for therapy scheduling</div>
                </div>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Treating Doctor</label>
              <select
                v-model="outcomeForm.treatingDoctorId"
                class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
              >
                <option :value="null">Unassigned</option>
                <option v-for="doc in doctors" :key="doc.id" :value="doc.id">Dr. {{ doc.name.replace(/^Dr\.?\s*/i, '') }}</option>
              </select>
            </div>
            <div v-if="outcomeForm.careType !== 'consultation_only'">
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Estimated Amount (₹)</label>
              <input
                v-model.number="outcomeForm.estimatedAmount"
                type="number"
                min="0"
                placeholder="e.g. 25000"
                class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono min-h-[42px]"
              />
            </div>
          </div>

          <!-- Treatment Package Selection at Consultation Time -->
          <div
            v-if="outcomeForm.careType !== 'consultation_only'"
            class="p-3.5 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200/80 dark:border-teal-800/60 space-y-2.5"
          >
            <div class="flex items-center justify-between gap-2">
              <label class="text-xs font-bold uppercase text-teal-800 dark:text-teal-300">
                Treatment Package (Optional)
              </label>
              <span v-if="selectedOutcomePackage" class="text-xs font-mono font-bold text-teal-700 dark:text-teal-300">
                ₹{{ (Number(selectedOutcomePackage.amount || 0) * Math.max(1, Number(outcomeForm.packageDays || 1))).toLocaleString('en-IN') }}
              </span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                v-model="outcomeForm.packageId"
                @change="onOutcomePackageChange"
                class="sm:col-span-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option :value="null">-- No Package Selected --</option>
                <option v-for="pkg in treatmentPackagesCatalog" :key="pkg.id" :value="pkg.id">
                  {{ pkg.name }} (₹{{ Number(pkg.amount || 0).toLocaleString('en-IN') }} / day)
                </option>
              </select>
              <input
                v-if="outcomeForm.packageId"
                v-model.number="outcomeForm.packageDays"
                @input="onOutcomePackageChange"
                type="number"
                min="1"
                placeholder="Days"
                class="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
              />
            </div>
          </div>

          <!-- Diagnosis -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Diagnosis</label>
            <input
              v-model="outcomeForm.diagnosis"
              type="text"
              maxlength="2000"
              placeholder="Primary diagnosis (e.g., Lumbar Spondylosis, Hypertension)..."
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            />
          </div>

          <!-- Blood Pressure (BP) -->
          <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase text-slate-500">Blood Pressure (BP) — Optional</span>
              <span
                v-if="outcomeBpPreview"
                :class="['text-[11px] font-semibold px-2 py-0.5 rounded-full', outcomeBpPreview.badgeClass]"
              >
                {{ outcomeBpPreview.label }}
              </span>
            </div>
            <div class="grid grid-cols-3 gap-2.5">
              <div>
                <label class="block text-[11px] font-medium text-slate-500 mb-1">Systolic (mmHg)</label>
                <input
                  v-model.number="outcomeForm.systolic"
                  type="number"
                  min="40"
                  max="300"
                  placeholder="120"
                  class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono min-h-[40px]"
                />
              </div>
              <div>
                <label class="block text-[11px] font-medium text-slate-500 mb-1">Diastolic (mmHg)</label>
                <input
                  v-model.number="outcomeForm.diastolic"
                  type="number"
                  min="20"
                  max="200"
                  placeholder="80"
                  class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono min-h-[40px]"
                />
              </div>
              <div>
                <label class="block text-[11px] font-medium text-slate-500 mb-1">Pulse (bpm)</label>
                <input
                  v-model.number="outcomeForm.pulse"
                  type="number"
                  min="20"
                  max="250"
                  placeholder="72"
                  class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono min-h-[40px]"
                />
              </div>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Clinical / Plan Note</label>
            <textarea
              v-model="outcomeForm.planNote"
              rows="2"
              placeholder="Prescription summary, or advised treatment plan..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>

            <div v-if="outcomeError" class="text-xs text-rose-600 font-medium">{{ outcomeError }}</div>
          </div>

          <div class="flex justify-end gap-2 px-6 py-3.5 border-t border-slate-100 dark:border-slate-700 shrink-0 bg-slate-50/50 dark:bg-slate-900/30">
            <UButton type="button" @click="showOutcomeModal = false" color="gray" variant="ghost">Cancel</UButton>
            <UButton type="submit" color="primary" :loading="submittingOutcome" class="min-h-[42px]">
              Save Outcome
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <CasesRecordBpModal
      v-model="showBpModal"
      :case-id="bpCase?.id || null"
      :patient-name="bpCase?.patient?.name"
      default-context="consultation"
      @saved="fetchCases"
    />

    <!-- Refer to Specialist Modal (Layer 1 -> Layer 2) -->
    <UModal v-model="showReferModal">
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">
              Refer to Specialist Doctor
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">
              Patient: {{ referCase?.patient?.name }} • Moves case to Layer 2 (Specialist Queue)
            </p>
          </div>
          <button type="button" @click="showReferModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitReferToSpecialist" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Specialist Doctor *</label>
            <select
              v-model="referForm.specialistDoctorId"
              required
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option :value="null">-- Select Specialist Doctor --</option>
              <option v-for="doc in specialistDoctors" :key="doc.id" :value="doc.id">
                Dr. {{ doc.name.replace(/^Dr\.?\s*/i, '') }}{{ doc.doctorTier === 'specialist' ? ' (Specialist)' : '' }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Preliminary Diagnosis</label>
            <input
              v-model="referForm.diagnosis"
              type="text"
              placeholder="Primary findings / provisional diagnosis..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Handover / Referral Notes</label>
            <textarea
              v-model="referForm.notes"
              rows="3"
              placeholder="Notes for the specialist doctor..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>

          <div v-if="referError" class="text-xs text-rose-600 font-medium">{{ referError }}</div>

          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" @click="showReferModal = false" color="gray" variant="ghost">Cancel</UButton>
            <UButton type="submit" color="violet" :loading="submittingRefer" :disabled="!referForm.specialistDoctorId">
              Refer to Specialist
            </UButton>
          </div>
        </form>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { classifyBloodPressure } from '~/utils/bp-helpers';

const authStore = useAuthStore();
const config = useRuntimeConfig();

const cases = ref<any[]>([]);
const loading = ref(false);
const searchQuery = ref('');
const selectedLayer = ref<'all' | 'normal' | 'specialist'>('all');
const doctorStatusTab = ref<'pending' | 'completed'>('pending');

const doctorAllCases = computed(() => cases.value.filter((c) => c.stage !== 'missed'));
const doctorPendingCount = computed(() => doctorAllCases.value.filter((c) => c.stage === 'visited').length);
const doctorCompletedCount = computed(() => doctorAllCases.value.filter((c) => c.stage !== 'visited').length);

const doctorTabs = computed(() => [
  { key: 'pending' as const, label: 'Waiting / Pending', count: doctorPendingCount.value },
  { key: 'completed' as const, label: 'Completed', count: doctorCompletedCount.value },
]);

const layerTabs = computed(() => [
  { key: 'all' as const, label: 'All Waiting', count: cases.value.length },
  {
    key: 'normal' as const,
    label: 'Normal / Duty Doctor',
    count: cases.value.filter((c) => c.consultationLayer !== 'specialist').length,
  },
  {
    key: 'specialist' as const,
    label: 'Specialist Doctor',
    count: cases.value.filter((c) => c.consultationLayer === 'specialist').length,
  },
]);

const filteredLayerCases = computed(() => {
  if (isDoctor.value) {
    if (doctorStatusTab.value === 'completed') {
      return doctorAllCases.value.filter((c) => c.stage !== 'visited');
    }
    return doctorAllCases.value.filter((c) => c.stage === 'visited');
  }
  if (selectedLayer.value === 'normal') {
    return cases.value.filter((c) => c.consultationLayer !== 'specialist');
  }
  if (selectedLayer.value === 'specialist') {
    return cases.value.filter((c) => c.consultationLayer === 'specialist');
  }
  return cases.value;
});

const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const totalPages = ref(1);

const doctors = ref<any[]>([]);

const showOutcomeModal = ref(false);
const activeCase = ref<any>(null);
const submittingOutcome = ref(false);
const outcomeError = ref('');
const treatmentPackagesCatalog = ref<any[]>([]);

const outcomeForm = ref({
  careType: 'consultation_only' as 'consultation_only' | 'in_patient' | 'opd_course',
  treatingDoctorId: null as number | null,
  estimatedAmount: undefined as number | undefined,
  packageId: null as number | null,
  packageDays: 7,
  diagnosis: '',
  diagnosisType: 'provisional' as 'provisional' | 'working' | 'final',
  systolic: undefined as number | undefined,
  diastolic: undefined as number | undefined,
  pulse: undefined as number | undefined,
  planNote: '',
});

const selectedOutcomePackage = computed(() =>
  treatmentPackagesCatalog.value.find((p) => p.id === outcomeForm.value.packageId) || null
);

function onOutcomePackageChange() {
  if (selectedOutcomePackage.value) {
    const days = Math.max(1, Number(outcomeForm.value.packageDays || 1));
    outcomeForm.value.estimatedAmount = Number((Number(selectedOutcomePackage.value.amount || 0) * days).toFixed(2));
  }
}

const showBpModal = ref(false);
const bpCase = ref<any>(null);

const isDoctor = computed(() => {
  const u = authStore.user as any;
  const code = (typeof u?.role === 'object' && u?.role?.code) ? u.role.code : (u?.roleCode || String(u?.role || ''));
  return ['doctor', 'online_consultation_doctor'].includes(String(code).toLowerCase());
});
const canEditCase = computed(() => authStore.hasPermission('case.edit'));
const canRecordBp = computed(() =>
  ['doctor', 'owner', 'admin', 'center_head', 'front_office'].includes(authStore.user?.roleCode || '') ||
  authStore.hasPermission('case.edit')
);

const outcomeBpPreview = computed(() => {
  if (
    typeof outcomeForm.value.systolic === 'number' &&
    typeof outcomeForm.value.diastolic === 'number' &&
    outcomeForm.value.systolic > 0 &&
    outcomeForm.value.diastolic > 0
  ) {
    return classifyBloodPressure(outcomeForm.value.systolic, outcomeForm.value.diastolic);
  }
  return null;
});

function openBpModal(c: any) {
  bpCase.value = c;
  showBpModal.value = true;
}

async function fetchCases() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    params.append('page', page.value.toString());
    params.append('pageSize', isDoctor.value ? '100' : pageSize.value.toString());
    if (!isDoctor.value) {
      params.append('stage', 'visited');
    }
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
    cases.value = res.cases || [];
    total.value = res.total ?? cases.value.length;
    totalPages.value = res.totalPages || Math.ceil(total.value / pageSize.value) || 1;
  } catch (err) {
    console.error('Failed to load consultation queue:', err);
  } finally {
    loading.value = false;
  }
}

async function fetchDoctors() {
  const headers: Record<string, string> = authStore.token ? { authorization: `Bearer ${authStore.token}` } : {};
  try {
    const staffRes = await $fetch<any>(`${config.public.apiBase}/users/staff?roleCode=doctor`, { headers, credentials: 'include' }).catch(() => null);
    const staffList = staffRes?.items || [];
    if (staffList.length > 0) {
      doctors.value = staffList;
      return;
    }
    const docRes = await $fetch<any>(`${config.public.apiBase}/doctors`, { headers, credentials: 'include' }).catch(() => []);
    doctors.value = Array.isArray(docRes) ? docRes : docRes?.doctors || docRes?.data || [];
  } catch {
    // ignore
  }
}

const specialistDoctors = computed(() => {
  const specs = doctors.value.filter((d: any) => d.doctorTier === 'specialist');
  return specs.length > 0 ? specs : doctors.value;
});

const showReferModal = ref(false);
const referCase = ref<any>(null);
const submittingRefer = ref(false);
const referError = ref('');
const referForm = ref({
  specialistDoctorId: null as number | null,
  diagnosis: '',
  notes: '',
});

function openReferModal(c: any) {
  referCase.value = c;
  referForm.value = {
    specialistDoctorId: specialistDoctors.value[0]?.id ?? null,
    diagnosis: c.diagnosis || '',
    notes: '',
  };
  referError.value = '';
  showReferModal.value = true;
}

async function submitReferToSpecialist() {
  if (!referCase.value || !referForm.value.specialistDoctorId) return;
  submittingRefer.value = true;
  referError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/cases/${referCase.value.id}/refer-specialist`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        specialistDoctorId: referForm.value.specialistDoctorId,
        diagnosis: referForm.value.diagnosis.trim() || null,
        notes: referForm.value.notes.trim() || null,
      },
    });
    showReferModal.value = false;
    await fetchCases();
  } catch (err: any) {
    referError.value = err?.data?.error?.message || 'Failed to refer to specialist';
  } finally {
    submittingRefer.value = false;
  }
}

async function openOutcomeModal(c: any) {
  activeCase.value = c;
  if (treatmentPackagesCatalog.value.length === 0) {
    try {
      const pkgRes = await $fetch<any>(`${config.public.apiBase}/treatment-packages?activeOnly=true`, {
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
      });
      treatmentPackagesCatalog.value = Array.isArray(pkgRes?.data) ? pkgRes.data : Array.isArray(pkgRes) ? pkgRes : [];
    } catch {}
  }
  const latestVital = c.vitals?.[0] || c.latestVital || null;
  outcomeForm.value = {
    careType: 'consultation_only',
    treatingDoctorId: c.treatingDoctorId || null,
    estimatedAmount: c.estimatedAmount ? Number(c.estimatedAmount) : undefined,
    packageId: null,
    packageDays: 7,
    diagnosis: c.diagnosis || '',
    diagnosisType: 'provisional',
    systolic: latestVital?.systolic ?? undefined,
    diastolic: latestVital?.diastolic ?? undefined,
    pulse: latestVital?.pulse ?? undefined,
    planNote: '',
  };
  outcomeError.value = '';
  showOutcomeModal.value = true;
}

async function submitOutcome() {
  if (!activeCase.value) return;
  const hasSys = typeof outcomeForm.value.systolic === 'number' && !isNaN(outcomeForm.value.systolic);
  const hasDia = typeof outcomeForm.value.diastolic === 'number' && !isNaN(outcomeForm.value.diastolic);
  if (hasSys !== hasDia) {
    outcomeError.value = 'Please enter both systolic and diastolic BP values.';
    return;
  }
  if (hasSys && hasDia && outcomeForm.value.systolic! <= outcomeForm.value.diastolic!) {
    outcomeError.value = 'Systolic BP must be greater than diastolic BP.';
    return;
  }

  submittingOutcome.value = true;
  outcomeError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/cases/${activeCase.value.id}/consultation-outcome`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        careType: outcomeForm.value.careType,
        departmentId: activeCase.value.departmentId,
        treatingDoctorId: outcomeForm.value.treatingDoctorId || null,
        estimatedAmount: outcomeForm.value.careType !== 'consultation_only' ? (outcomeForm.value.estimatedAmount || null) : null,
        diagnosis: outcomeForm.value.diagnosis.trim() || null,
        diagnosisType: outcomeForm.value.diagnosisType,
        systolic: hasSys ? outcomeForm.value.systolic : null,
        diastolic: hasDia ? outcomeForm.value.diastolic : null,
        pulse: typeof outcomeForm.value.pulse === 'number' && !isNaN(outcomeForm.value.pulse) ? outcomeForm.value.pulse : null,
        planNote: outcomeForm.value.planNote || '',
      },
    });

    if (
      outcomeForm.value.careType !== 'consultation_only' &&
      outcomeForm.value.packageId &&
      Number(outcomeForm.value.packageDays) >= 1
    ) {
      await $fetch(`${config.public.apiBase}/cases/${activeCase.value.id}/packages`, {
        method: 'POST',
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
        body: {
          packageId: outcomeForm.value.packageId,
          days: Number(outcomeForm.value.packageDays),
          notes: 'Suggested during consultation',
        },
      });
    }
    showOutcomeModal.value = false;
    await fetchCases();
  } catch (err: any) {
    outcomeError.value = err?.data?.error?.message || 'Failed to save consultation outcome';
  } finally {
    submittingOutcome.value = false;
  }
}

onMounted(() => {
  fetchCases();
  fetchDoctors();
});
</script>

