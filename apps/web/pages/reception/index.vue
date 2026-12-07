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
            @click="checkInAppointment(appt)"
            :loading="checkingInId === appt.id"
            color="primary"
            icon="i-heroicons-check-circle"
            class="min-h-[42px]"
          >
            Check-In to Consultation
          </UButton>

          <UButton
            v-if="canMarkVisit && appt.status === 'booked'"
            @click="markMissed(appt)"
            color="rose"
            variant="soft"
            class="min-h-[42px]"
          >
            Missed
          </UButton>

          <UButton
            v-if="canMarkVisit && appt.status === 'booked'"
            @click="openCancelModal(appt)"
            color="gray"
            variant="soft"
            class="min-h-[42px]"
          >
            Cancel
          </UButton>

          <NuxtLink
            v-if="appt.case?.id"
            :to="`/cases/${appt.case.id}?from=reception`"
            class="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 flex items-center gap-1 min-h-[42px]"
          >
            <span>View Detail</span>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4" />
          </NuxtLink>
          <NuxtLink
            v-else-if="appt.lead?.id"
            :to="`/leads/${appt.lead.id}?from=reception`"
            class="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 flex items-center gap-1 min-h-[42px]"
          >
            <span>View Detail</span>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4" />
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
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Patient Name *</label>
              <input
                v-model="walkInForm.name"
                type="text"
                required
                placeholder="Full Name"
                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Mobile Number *</label>
              <input
                v-model="walkInForm.mobile"
                type="tel"
                required
                placeholder="+919800000000"
                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
              />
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

    <!-- Cancel Booking & Move to Follow-up Modal -->
    <UModal v-model="showCancelModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">Cancel Booking &amp; Move to Follow-up</h3>
            <p v-if="cancellingAppt" class="text-xs text-slate-500 mt-0.5">
              {{ getApptName(cancellingAppt) }} · {{ new Date(cancellingAppt.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}
            </p>
          </div>
          <button @click="showCancelModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitCancelBooking" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Next Follow-up Date &amp; Time</label>
            <input
              v-model="cancelForm.followUpAt"
              type="datetime-local"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            />
            <p class="text-[11px] text-slate-400 mt-1">
              {{ cancellingAppt?.leadId ? 'Creates an open follow-up task and reverts the lead back to Contacted.' : 'Walk-in/patient booking without a lead will be marked cancelled.' }}
            </p>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Reason / Note (Optional)</label>
            <textarea
              v-model="cancelForm.reason"
              rows="2"
              placeholder="Patient requested to reschedule / could not make it..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>

          <div v-if="cancelError" class="text-xs text-rose-600 font-medium">{{ cancelError }}</div>

          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" @click="showCancelModal = false" color="gray" variant="ghost">Keep Booking</UButton>
            <UButton type="submit" color="rose" :loading="submittingCancel" class="min-h-[42px]">
              Cancel &amp; Move to Follow-up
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
const selectedDate = ref(new Date().toISOString().slice(0, 10));
const searchQuery = ref('');
const activeKpiFilter = ref<'all' | 'arrived' | 'waiting'>('all');
const checkingInId = ref<number | null>(null);

const filteredAppointments = computed(() => {
  if (activeKpiFilter.value === 'arrived') {
    return appointments.value.filter((a: any) => a.status === 'visited');
  }
  if (activeKpiFilter.value === 'waiting') {
    return appointments.value.filter((a: any) => a.case?.stage === 'visited');
  }
  return appointments.value;
});

const branches = ref<any[]>([]);
const departments = ref<any[]>([]);
const doctors = ref<any[]>([]);

const showWalkInModal = ref(false);
const submittingWalkIn = ref(false);
const walkInError = ref('');
const walkInForm = ref({
  name: '',
  mobile: '',
  branchId: 0,
  departmentId: 0,
  treatingDoctorId: null as number | null,
  concern: '',
});

const showCancelModal = ref(false);
const submittingCancel = ref(false);
const cancelError = ref('');
const cancellingAppt = ref<any>(null);
const cancelForm = ref({
  reason: '',
  followUpAt: '',
});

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
    const [bRes, dRes, docRes] = await Promise.all([
      $fetch<any>(`${config.public.apiBase}/branches`, { headers, credentials: 'include' }),
      $fetch<any>(`${config.public.apiBase}/picklists/departments`, { headers, credentials: 'include' }),
      $fetch<any>(`${config.public.apiBase}/doctors`, { headers, credentials: 'include' }).catch(() => []),
    ]);
    branches.value = Array.isArray(bRes) ? bRes : bRes?.branches || bRes?.data || [];
    departments.value = Array.isArray(dRes) ? dRes : dRes?.data || [];
    doctors.value = Array.isArray(docRes) ? docRes : docRes?.doctors || docRes?.data || [];
  } catch (err) {
    console.error('Failed to load reception lookups:', err);
  }
}

async function checkInAppointment(appt: any) {
  checkingInId.value = appt.id;
  try {
    await $fetch(`${config.public.apiBase}/reception/appointments/${appt.id}/check-in`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    await fetchQueue();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to check in patient');
  } finally {
    checkingInId.value = null;
  }
}

async function markMissed(appt: any) {
  try {
    await $fetch(`${config.public.apiBase}/reception/appointments/${appt.id}/status`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: { status: 'missed' },
    });
    await fetchQueue();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to update appointment');
  }
}

function toLocalDateTimeInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function openCancelModal(appt: any) {
  cancellingAppt.value = appt;
  cancelError.value = '';
  cancelForm.value = {
    reason: '',
    followUpAt: toLocalDateTimeInput(new Date()),
  };
  showCancelModal.value = true;
}

async function submitCancelBooking() {
  if (!cancellingAppt.value) return;
  submittingCancel.value = true;
  cancelError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/reception/appointments/${cancellingAppt.value.id}/cancel`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        reason: cancelForm.value.reason.trim() || undefined,
        followUpAt: cancelForm.value.followUpAt ? new Date(cancelForm.value.followUpAt).toISOString() : undefined,
      },
    });
    showCancelModal.value = false;
    cancellingAppt.value = null;
    await fetchQueue();
  } catch (err: any) {
    cancelError.value = err?.data?.error?.message || 'Failed to cancel appointment';
  } finally {
    submittingCancel.value = false;
  }
}

function openWalkInModal() {
  walkInError.value = '';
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

