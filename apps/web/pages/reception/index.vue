<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Reception &amp; Front Office
        </h1>
      </div>

      <div class="flex items-center flex-wrap gap-2">
        <UButton
          v-if="canMarkVisit"
          @click="openWalkInModal"
          color="primary"
          icon="i-heroicons-user-plus"
          class="min-h-[44px]"
        >
          Walk-in Registration
        </UButton>
        <UButton
          @click="fetchQueue"
          color="gray"
          variant="soft"
          icon="i-heroicons-arrow-path"
          class="min-h-[44px]"
        >
          Refresh
        </UButton>
      </div>
    </div>

    <!-- KPI Strip -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
      <button
        type="button"
        @click="activeKpiFilter = 'all'"
        :class="[
          'text-left bg-white dark:bg-slate-800 p-4 rounded-2xl border shadow-sm transition-all cursor-pointer',
          activeKpiFilter === 'all'
            ? 'border-teal-500 ring-2 ring-teal-500/20 dark:border-teal-400'
            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
        ]"
      >
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Appointments</p>
        <p class="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{{ stats.totalAppointments }}</p>
      </button>
      <button
        type="button"
        @click="activeKpiFilter = activeKpiFilter === 'arrived' ? 'all' : 'arrived'"
        :class="[
          'text-left bg-white dark:bg-slate-800 p-4 rounded-2xl border shadow-sm transition-all cursor-pointer',
          activeKpiFilter === 'arrived'
            ? 'border-emerald-500 ring-2 ring-emerald-500/20 dark:border-emerald-400'
            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
        ]"
      >
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Arrived / Checked-In</p>
        <p class="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 mt-1">{{ stats.arrived }}</p>
      </button>
      <button
        type="button"
        @click="activeKpiFilter = activeKpiFilter === 'waiting' ? 'all' : 'waiting'"
        :class="[
          'text-left bg-white dark:bg-slate-800 p-4 rounded-2xl border shadow-sm transition-all cursor-pointer',
          activeKpiFilter === 'waiting'
            ? 'border-amber-500 ring-2 ring-amber-500/20 dark:border-amber-400'
            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
        ]"
      >
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Waiting Consultation</p>
        <p class="text-2xl font-semibold text-amber-600 dark:text-amber-400 mt-1">{{ stats.waitingConsultation }}</p>
      </button>
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Available IPD Beds</p>
        <p class="text-2xl font-semibold text-teal-600 dark:text-teal-400 mt-1">{{ stats.availableBeds }}</p>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center gap-3">
      <div class="flex items-center gap-2">
        <label class="text-xs font-semibold text-slate-500">Date:</label>
        <input
          v-model="selectedDate"
          @change="fetchQueue"
          type="date"
          class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold min-h-[40px]"
        />
      </div>

      <div class="relative flex-1 min-w-[220px]">
        <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          v-model="searchQuery"
          @keyup.enter="fetchQueue"
          type="text"
          placeholder="Search patient name, phone, UHID, or doctor..."
          class="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[40px]"
        />
      </div>

      <div class="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
        <button
          type="button"
          @click="consultationModeFilter = 'all'"
          :class="[
            'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
            consultationModeFilter === 'all'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-500 hover:text-slate-700 dark:text-slate-400',
          ]"
        >
          All
        </button>
        <button
          type="button"
          @click="consultationModeFilter = 'in_person'"
          :class="[
            'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
            consultationModeFilter === 'in_person'
              ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs'
              : 'text-slate-500 hover:text-slate-700 dark:text-slate-400',
          ]"
        >
          In-Person
        </button>
        <button
          type="button"
          @click="consultationModeFilter = 'online'"
          :class="[
            'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1',
            consultationModeFilter === 'online'
              ? 'bg-white dark:bg-slate-800 text-violet-700 dark:text-violet-300 shadow-xs'
              : 'text-slate-500 hover:text-slate-700 dark:text-slate-400',
          ]"
        >
          <UIcon name="i-heroicons-video-camera" class="w-3.5 h-3.5" />
          Online
        </button>
      </div>

      <UButton @click="fetchQueue" color="teal" class="min-h-[40px]">Search</UButton>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="py-12 flex justify-center">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
    </div>

    <!-- Empty -->
    <div v-else-if="filteredAppointments.length === 0" class="bg-white dark:bg-slate-800 rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-700 shadow-sm">
      <UIcon name="i-heroicons-clipboard-document-check" class="w-10 h-10 text-slate-300 mx-auto mb-3" />
      <h3 class="text-base font-semibold text-slate-800 dark:text-slate-200">
        {{ activeKpiFilter === 'all' ? 'No appointments scheduled for this date' : 'No matching appointments for this filter' }}
      </h3>
      <p v-if="activeKpiFilter === 'all'" class="text-xs text-slate-500 mt-1">Click <strong>Walk-in Registration</strong> above to register a patient arriving at the front desk.</p>
    </div>

    <!-- Appointments Queue -->
    <div v-else class="space-y-3">
      <div
        v-for="appt in filteredAppointments"
        :key="appt.id"
        class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div class="flex items-start gap-4">
          <div class="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 flex items-center justify-center font-semibold text-lg shrink-0">
            {{ getApptName(appt).charAt(0).toUpperCase() }}
          </div>

          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold text-base text-slate-900 dark:text-slate-100">{{ getApptName(appt) }}</span>
              <span
                v-if="appt.case?.patient?.patientCode"
                class="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
              >
                {{ appt.case.patient.patientCode }}
              </span>
              <span :class="['text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize', getStatusBadgeClass(appt.status)]">
                {{ appt.status === 'visited' ? 'Arrived / Checked-In' : appt.status }}
              </span>
              <span
                v-if="appt.consultationMode === 'online'"
                class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300"
              >
                <UIcon name="i-heroicons-video-camera" class="w-3.5 h-3.5" />
                Online
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
              <span class="flex items-center gap-1">
                <UIcon name="i-heroicons-clock" class="w-3.5 h-3.5" />
                {{ new Date(appt.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}
              </span>
              <span>•</span>
              <span class="flex items-center gap-1">
                <UIcon name="i-heroicons-phone" class="w-3.5 h-3.5" />
                {{ getApptPhone(appt) }}
              </span>
              <span>•</span>
              <span>Doctor: {{ appt.doctorName }}</span>
              <span v-if="appt.lead?.department?.labelEn || appt.case?.department?.labelEn">•</span>
              <span v-if="appt.lead?.department?.labelEn || appt.case?.department?.labelEn">
                {{ appt.case?.department?.labelEn || appt.lead?.department?.labelEn }}
              </span>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex items-center flex-wrap gap-2 self-end md:self-center">
          <UButton
            v-if="canMarkVisit && appt.status === 'booked'"
            @click="openCheckInModal(appt)"
            :loading="checkingInId === appt.id"
            :color="appt.consultationMode === 'online' ? 'violet' : 'primary'"
            :icon="appt.consultationMode === 'online' ? 'i-heroicons-video-camera' : 'i-heroicons-check-circle'"
            class="min-h-[42px]"
          >
            {{ appt.consultationMode === 'online' ? 'Start Online Consult' : 'Check-In to Consultation' }}
          </UButton>

          <button
            v-if="canMarkVisit && (appt.status === 'booked' || appt.status === 'visited')"
            type="button"
            @click="openReassignDoctorModal(appt)"
            title="Reassign Doctor"
            aria-label="Reassign Doctor"
            class="w-[42px] h-[42px] rounded-xl bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/50 dark:hover:bg-violet-900 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 flex items-center justify-center cursor-pointer transition-colors"
          >
            <UIcon name="i-heroicons-arrows-right-left" class="w-4 h-4" />
          </button>

          <NuxtLink
            v-if="appt.case?.id"
            :to="`/cases/${appt.case.id}?from=reception`"
            title="View Detail"
            aria-label="View Detail"
            class="w-[42px] h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
          >
            <UIcon name="i-heroicons-eye" class="w-4 h-4" />
          </NuxtLink>
          <NuxtLink
            v-else-if="appt.lead?.id"
            :to="`/leads/${appt.lead.id}?from=reception`"
            title="View Detail"
            aria-label="View Detail"
            class="w-[42px] h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
          >
            <UIcon name="i-heroicons-eye" class="w-4 h-4" />
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Walk-in Registration Modal -->
    <UModal v-model="showWalkInModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">Walk-in Patient Registration</h3>
            <p class="text-xs text-slate-500 mt-0.5">Registers patient &amp; checks them in directly to the Consultation queue.</p>
          </div>
          <button @click="showWalkInModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitWalkIn" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Mobile Number *</label>
              <input
                v-model="walkInForm.mobile"
                @input="onWalkInMobileInput"
                type="tel"
                required
                placeholder="+919800000000"
                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Patient Name *</label>
              <input
                v-model="walkInForm.name"
                type="text"
                required
                placeholder="Full Name"
                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
              />
            </div>
          </div>

          <div
            v-if="lookingUpPatient"
            class="text-xs text-slate-500 flex items-center gap-1.5"
          >
            <UIcon name="i-heroicons-arrow-path" class="w-3.5 h-3.5 animate-spin text-teal-600" />
            <span>Checking existing patient records...</span>
          </div>

          <div
            v-else-if="matchedWalkInPatients.length > 0"
            class="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 space-y-2"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-teal-800 dark:text-teal-300">
                Existing Patient Record Found ({{ matchedWalkInPatients.length }})
              </span>
              <button
                type="button"
                @click="walkInForm.name = ''"
                class="text-[11px] font-semibold text-teal-700 dark:text-teal-300 hover:underline"
              >
                New Family Member
              </button>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="p in matchedWalkInPatients"
                :key="p.id"
                type="button"
                @click="selectMatchedWalkInPatient(p)"
                :class="[
                  'px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors',
                  walkInForm.name.trim().toLowerCase() === String(p.name || '').trim().toLowerCase()
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-teal-200 dark:border-teal-700 hover:bg-teal-100/60',
                ]"
              >
                {{ p.name }} ({{ p.patientCode }})
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Branch *</label>
              <select
                v-model="walkInForm.branchId"
                required
                class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
              >
                <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Department *</label>
              <select
                v-model="walkInForm.departmentId"
                required
                class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
              >
                <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.labelEn }}</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Treating Doctor (Optional)</label>
            <select
              v-model="walkInForm.treatingDoctorId"
              class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            >
              <option :value="null">Any Available Doctor</option>
              <option v-for="doc in doctors" :key="doc.id" :value="doc.id">Dr. {{ doc.name }}</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Chief Complaint / Visit Note</label>
            <textarea
              v-model="walkInForm.concern"
              rows="2"
              placeholder="Reason for visit..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>

          <div v-if="walkInError" class="text-xs text-rose-600 font-medium">{{ walkInError }}</div>

          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" @click="showWalkInModal = false" color="gray" variant="ghost">Cancel</UButton>
            <UButton type="submit" color="primary" :loading="submittingWalkIn" class="min-h-[42px]">
              Register &amp; Check-In
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Check-In to Consultation Modal (Assign / Confirm Doctor) -->
    <UModal v-model="showCheckInModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">Check-In to Consultation</h3>
            <p v-if="checkInAppt" class="text-xs text-slate-500 mt-0.5">
              {{ getApptName(checkInAppt) }} · {{ new Date(checkInAppt.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}
            </p>
          </div>
          <button @click="showCheckInModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="confirmCheckIn" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Consultation Doctor</label>
            <select
              v-model="checkInDoctorId"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            >
              <option :value="null">Any Available Doctor</option>
              <option v-for="doc in doctors" :key="doc.id" :value="doc.id">
                Dr. {{ doc.name.replace(/^Dr\.?\s*/i, '') }}
              </option>
            </select>
            <p class="text-[11px] text-slate-400 mt-1">
              Pre-selected from the booking; routes this patient directly to the selected doctor's Consultation queue.
            </p>
          </div>

          <div v-if="checkInError" class="text-xs text-rose-600 font-medium">{{ checkInError }}</div>

          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" @click="showCheckInModal = false" color="gray" variant="ghost">Cancel</UButton>
            <UButton type="submit" color="primary" :loading="checkingInId === checkInAppt?.id" class="min-h-[42px]">
              Confirm Check-In
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Reassign Doctor Modal -->
    <UModal v-model="showReassignDocModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">Reassign Doctor</h3>
            <p v-if="reassignDocAppt" class="text-xs text-slate-500 mt-0.5">
              {{ getApptName(reassignDocAppt) }} · Current: {{ reassignDocAppt.doctorName || 'Not assigned' }}
            </p>
          </div>
          <button @click="showReassignDocModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="confirmReassignDoctor" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Select Doctor *</label>
            <select
              v-model="reassignDocId"
              required
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            >
              <option :value="null">-- Select Doctor --</option>
              <option v-for="doc in doctors" :key="doc.id" :value="doc.id">
                Dr. {{ doc.name.replace(/^Dr\.?\s*/i, '') }}
              </option>
            </select>
          </div>

          <div v-if="reassignDocError" class="text-xs text-rose-600 font-medium">{{ reassignDocError }}</div>

          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" @click="showReassignDocModal = false" color="gray" variant="ghost">Cancel</UButton>
            <UButton type="submit" color="violet" :loading="submittingReassignDoc" :disabled="!reassignDocId" class="min-h-[42px]">
              Save Doctor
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

const authStore = useAuthStore();
const config = useRuntimeConfig();

const appointments = ref<any[]>([]);
const stats = ref({
  totalAppointments: 0,
  booked: 0,
  arrived: 0,
  missed: 0,
  waitingConsultation: 0,
  availableBeds: 0,
});
const loading = ref(false);
const selectedDate = ref(formatLocalDateYMD());
const searchQuery = ref('');
const activeKpiFilter = ref<'all' | 'arrived' | 'waiting'>('all');
const consultationModeFilter = ref<'all' | 'in_person' | 'online'>('all');
const checkingInId = ref<number | null>(null);

const filteredAppointments = computed(() => {
  let list = appointments.value;
  if (activeKpiFilter.value === 'arrived') {
    list = list.filter((a: any) => a.status === 'visited');
  } else if (activeKpiFilter.value === 'waiting') {
    list = list.filter((a: any) => a.case?.stage === 'visited');
  }
  if (consultationModeFilter.value !== 'all') {
    list = list.filter((a: any) => (a.consultationMode || 'in_person') === consultationModeFilter.value);
  }
  return list;
});

const branches = ref<any[]>([]);
const departments = ref<any[]>([]);
const doctors = ref<any[]>([]);

const showWalkInModal = ref(false);
const submittingWalkIn = ref(false);
const walkInError = ref('');
const lookingUpPatient = ref(false);
const matchedWalkInPatients = ref<any[]>([]);
let walkInLookupTimer: ReturnType<typeof setTimeout> | null = null;
const walkInForm = ref({
  name: '',
  mobile: '',
  branchId: 0,
  departmentId: 0,
  treatingDoctorId: null as number | null,
  concern: '',
});

const showCheckInModal = ref(false);
const checkInAppt = ref<any>(null);
const checkInDoctorId = ref<number | null>(null);
const checkInError = ref('');

const canMarkVisit = computed(() => authStore.hasPermission('visit.mark'));

function getApptName(appt: any) {
  return appt.case?.patient?.name || appt.lead?.name || 'Patient';
}

function getApptPhone(appt: any) {
  return appt.case?.patient?.mobileNorm || appt.lead?.mobileNorm || '—';
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case 'visited':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    case 'booked':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300';
    case 'missed':
      return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300';
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
  }
}

async function fetchQueue() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (selectedDate.value) params.append('date', selectedDate.value);
    if (searchQuery.value.trim()) params.append('search', searchQuery.value.trim());

    const res = await $fetch<{ appointments: any[]; stats: any }>(
      `${config.public.apiBase}/reception/queue?${params.toString()}`,
      {
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
      }
    );
    appointments.value = res.appointments || [];
    if (res.stats) stats.value = res.stats;
  } catch (err) {
    console.error('Failed to load reception queue:', err);
  } finally {
    loading.value = false;
  }
}

async function fetchLookups() {
  const headers: Record<string, string> = authStore.token ? { authorization: `Bearer ${authStore.token}` } : {};
  try {
    const [bRes, dRes, staffDocRes] = await Promise.all([
      $fetch<any>(`${config.public.apiBase}/branches`, { headers, credentials: 'include' }),
      $fetch<any>(`${config.public.apiBase}/picklists/departments`, { headers, credentials: 'include' }),
      $fetch<any>(`${config.public.apiBase}/users/staff?roleCode=doctor`, { headers, credentials: 'include' }).catch(() => null),
    ]);
    branches.value = Array.isArray(bRes) ? bRes : bRes?.branches || bRes?.data || [];
    departments.value = Array.isArray(dRes) ? dRes : dRes?.data || [];
    const staffDocs = staffDocRes?.items || [];
    if (staffDocs.length > 0) {
      doctors.value = staffDocs;
    } else {
      const docRes = await $fetch<any>(`${config.public.apiBase}/doctors`, { headers, credentials: 'include' }).catch(() => []);
      doctors.value = Array.isArray(docRes) ? docRes : docRes?.doctors || docRes?.data || [];
    }
  } catch (err) {
    console.error('Failed to load reception lookups:', err);
  }
}

function openCheckInModal(appt: any) {
  checkInAppt.value = appt;
  checkInError.value = '';
  const cleanBooked = String(appt.doctorName || '').replace(/^Dr\.?\s*/i, '').trim().toLowerCase();
  const matched = doctors.value.find(
    (d: any) => String(d.name || '').replace(/^Dr\.?\s*/i, '').trim().toLowerCase() === cleanBooked
  );
  checkInDoctorId.value = matched ? matched.id : null;
  showCheckInModal.value = true;
}

async function confirmCheckIn() {
  if (!checkInAppt.value) return;
  checkingInId.value = checkInAppt.value.id;
  checkInError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/reception/appointments/${checkInAppt.value.id}/check-in`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        treatingDoctorId: checkInDoctorId.value,
      },
    });
    showCheckInModal.value = false;
    checkInAppt.value = null;
    await fetchQueue();
  } catch (err: any) {
    checkInError.value = err?.data?.error?.message || 'Failed to check in patient';
  } finally {
    checkingInId.value = null;
  }
}

const showReassignDocModal = ref(false);
const reassignDocAppt = ref<any>(null);
const reassignDocId = ref<number | null>(null);
const submittingReassignDoc = ref(false);
const reassignDocError = ref('');

function openReassignDoctorModal(appt: any) {
  reassignDocAppt.value = appt;
  reassignDocError.value = '';
  const currentCaseDocId = appt.case?.treatingDoctor?.id ?? null;
  if (currentCaseDocId) {
    reassignDocId.value = currentCaseDocId;
  } else {
    const cleanBooked = String(appt.doctorName || '').replace(/^Dr\.?\s*/i, '').trim().toLowerCase();
    const matched = doctors.value.find(
      (d: any) => String(d.name || '').replace(/^Dr\.?\s*/i, '').trim().toLowerCase() === cleanBooked
    );
    reassignDocId.value = matched ? matched.id : (doctors.value[0]?.id ?? null);
  }
  showReassignDocModal.value = true;
}

async function confirmReassignDoctor() {
  if (!reassignDocAppt.value || !reassignDocId.value) return;
  submittingReassignDoc.value = true;
  reassignDocError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/reception/appointments/${reassignDocAppt.value.id}/reassign-doctor`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: { doctorId: reassignDocId.value },
    });
    showReassignDocModal.value = false;
    reassignDocAppt.value = null;
    await fetchQueue();
  } catch (err: any) {
    reassignDocError.value = err?.data?.error?.message || 'Failed to reassign doctor';
  } finally {
    submittingReassignDoc.value = false;
  }
}

function selectMatchedWalkInPatient(p: any) {
  walkInForm.value.name = p.name || '';
  if (p.branchId) {
    walkInForm.value.branchId = p.branchId;
  }
}

function onWalkInMobileInput() {
  if (walkInLookupTimer) clearTimeout(walkInLookupTimer);
  const digits = walkInForm.value.mobile.replace(/\D/g, '');
  if (digits.length < 10) {
    matchedWalkInPatients.value = [];
    lookingUpPatient.value = false;
    return;
  }
  const searchTerm = digits.slice(-10);
  walkInLookupTimer = setTimeout(async () => {
    lookingUpPatient.value = true;
    try {
      const res = await $fetch<{ data?: any[]; patients?: any[] }>(
        `${config.public.apiBase}/patients?search=${encodeURIComponent(searchTerm)}&pageSize=5`,
        {
          headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
          credentials: 'include',
        }
      );
      const list = res.data || res.patients || [];
      matchedWalkInPatients.value = list;
      if (list.length === 1 && !walkInForm.value.name.trim()) {
        selectMatchedWalkInPatient(list[0]);
      }
    } catch {
      matchedWalkInPatients.value = [];
    } finally {
      lookingUpPatient.value = false;
    }
  }, 300);
}

function openWalkInModal() {
  walkInError.value = '';
  matchedWalkInPatients.value = [];
  lookingUpPatient.value = false;
  walkInForm.value = {
    name: '',
    mobile: '',
    branchId: branches.value[0]?.id || 1,
    departmentId: departments.value[0]?.id || 1,
    treatingDoctorId: null,
    concern: '',
  };
  showWalkInModal.value = true;
}

async function submitWalkIn() {
  submittingWalkIn.value = true;
  walkInError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/reception/walk-in`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: walkInForm.value,
    });
    showWalkInModal.value = false;
    await fetchQueue();
  } catch (err: any) {
    walkInError.value = err?.data?.error?.message || 'Failed to register walk-in patient';
  } finally {
    submittingWalkIn.value = false;
  }
}

onMounted(() => {
  fetchQueue();
  fetchLookups();
});
</script>

