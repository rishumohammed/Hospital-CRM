<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{{ title }}</h1>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap">
        <button
          v-if="!isPhysio && authStore.hasPermission('therapy.manage')"
          @click="openBookModal"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm shadow-teal-600/20 transition"
        >
          <UIcon name="i-heroicons-plus" class="w-4 h-4" />
          Book {{ singularLabel }} Session
        </button>
      </div>
    </div>

    <!-- Unified Module Tabs: Sessions/Queue vs Daily Timetable -->
    <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2 print:hidden">
      <button
        type="button"
        @click="activeTab = 'sessions'"
        :class="[
          'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer',
          activeTab === 'sessions'
            ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/20'
            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50'
        ]"
      >
        <UIcon :name="emptyIcon" class="w-4 h-4" />
        <span>{{ isPhysio ? 'Daily Prescribed Queue' : `${title} Sessions` }}</span>
      </button>
      <button
        type="button"
        @click="activeTab = 'timetable'"
        :class="[
          'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer',
          activeTab === 'timetable'
            ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/20'
            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50'
        ]"
      >
        <UIcon name="i-heroicons-calendar-days" class="w-4 h-4" />
        <span>Daily Timetable</span>
      </button>
    </div>

    <div v-if="activeTab === 'timetable'">
      <DailyTimetableBoard :embedded="true" :default-category="isPhysio ? 'physiotherapy' : 'all'" />
    </div>

    <div v-show="activeTab === 'sessions'" class="space-y-6">
    <!-- Status KPI Cards (Therapy walk-ins only) -->
    <div v-if="!isPhysio" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      <div
        v-for="kpi in kpiCards"
        :key="kpi.value"
        @click="filters.executionStatus = kpi.value; fetchSessions()"
        :class="[
          'p-3.5 rounded-2xl border transition-all cursor-pointer shadow-sm',
          filters.executionStatus === kpi.value
            ? 'bg-teal-50/70 dark:bg-teal-950/40 border-teal-500 ring-2 ring-teal-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <div class="text-[11px] font-semibold uppercase tracking-wider" :class="kpi.labelClass">{{ kpi.label }}</div>
        <div class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ counters[kpi.countKey] || 0 }}</div>
      </div>
    </div>

    <!-- Daily Prescribed Physiotherapy Queue (Time Allocation) -->
    <div
      v-if="isPhysio"
      class="bg-white dark:bg-slate-800 rounded-2xl border border-violet-200 dark:border-violet-800/60 shadow-sm overflow-hidden"
    >
      <div class="px-5 py-3.5 bg-violet-50/60 dark:bg-violet-950/30 border-b border-violet-100 dark:border-violet-800/50 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UIcon name="i-heroicons-clock" class="w-4 h-4 text-violet-600" />
            <span>Daily Prescribed Physiotherapy Queue</span>
            <span v-if="pendingTimeCount > 0" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-600 text-white">
              {{ pendingTimeCount }} Pending Time
            </span>
          </h2>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">
            Doctor-prescribed patients for {{ dailyQueueDate }}. Allocate daily time slots and physiotherapist for each patient.
          </p>
        </div>
        <div class="flex items-center gap-2">
          <input
            v-model="dailyQueueDate"
            type="date"
            @change="fetchDailyQueue"
            class="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
      </div>

      <div v-if="loadingDailyQueue" class="p-6 text-center text-xs text-slate-400">Loading daily prescribed patients...</div>
      <div v-else-if="dailyQueueItems.length === 0" class="p-6 text-center text-xs text-slate-400">
        No prescribed physiotherapy sessions scheduled for {{ dailyQueueDate }}.
      </div>
      <div v-else class="divide-y divide-slate-100 dark:divide-slate-700/60">
        <div
          v-for="item in dailyQueueItems"
          :key="`${item.kind}-${item.id}`"
          class="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-700/30"
        >
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 flex-wrap">
              <NuxtLink :to="`/cases/${item.caseId}`" class="font-bold text-slate-900 dark:text-white hover:text-violet-600 hover:underline">
                {{ item.patient?.name || 'Patient' }}
              </NuxtLink>
              <span class="font-mono text-[11px] text-slate-400">{{ item.patient?.patientCode }}</span>
              <span
                v-if="item.startTime === 'TBD'"
                class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
              >
                Time Pending
              </span>
              <span
                v-else
                class="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              >
                {{ item.startTime }} – {{ item.endTime }}
              </span>
            </div>
            <div class="text-[11px] text-slate-500 mt-0.5">
              {{ item.therapy?.labelEn || 'Physiotherapy' }}
              <span v-if="item.sessionNo"> • Day #{{ item.sessionNo }}</span>
              <span> • Physio: <strong>{{ item.therapist?.name || 'Unassigned' }}</strong></span>
              <span v-if="item.room?.name"> • {{ item.room.name }}</span>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <button
              v-if="item.kind === 'visit' && (authStore.hasPermission('therapy.manage') || authStore.hasPermission('schedule.manage') || authStore.hasPermission('visit.mark'))"
              type="button"
              @click="openAllocateTimeModal(item)"
              :class="item.startTime === 'TBD' ? 'bg-violet-600 hover:bg-violet-700 text-white' : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'"
              class="px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              {{ item.startTime === 'TBD' ? 'Allocate Time' : 'Change Time' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Filters & Sessions Table (Therapy walk-ins only) -->
    <template v-if="!isPhysio">
    <!-- Filters -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm flex flex-col md:flex-row gap-3">
      <div class="flex-1 relative">
        <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          v-model="filters.search"
          type="text"
          :placeholder="`Search session #, patient name, UHID, ${singularLabel.toLowerCase()}...`"
          class="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          @keyup.enter="fetchSessions"
        />
      </div>

      <input v-model="filters.date" type="date" @change="fetchSessions" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />

      <select v-model="filters.therapyId" @change="fetchSessions" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
        <option value="">All {{ pluralServicesLabel }}</option>
        <option v-for="th in therapies" :key="th.id" :value="th.id">{{ th.labelEn }}</option>
      </select>

      <select v-model="filters.therapistId" @change="fetchSessions" class="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
        <option value="">All {{ staffPluralLabel }}</option>
        <option v-for="t in therapists" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
    </div>

    <!-- Sessions Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div v-if="isLoading" class="p-10 text-center text-sm text-slate-500">Loading {{ singularLabel.toLowerCase() }} sessions...</div>
      <div v-else-if="sessions.length === 0" class="p-12 text-center space-y-2">
        <UIcon :name="emptyIcon" class="w-10 h-10 text-slate-300 mx-auto" />
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">No {{ singularLabel.toLowerCase() }} sessions found</p>
        <p class="text-xs text-slate-500">Click Book {{ singularLabel }} Session to schedule a session for a patient.</p>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Session #</th>
              <th class="px-4 py-3">Patient</th>
              <th class="px-4 py-3">{{ singularLabel }}</th>
              <th class="px-4 py-3">{{ staffLabel }} &amp; Room</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Fee</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-for="s in sessions" :key="s.id" class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition">
              <td class="px-4 py-3">
                <div class="font-semibold text-slate-900 dark:text-white">{{ s.sessionNumber }}</div>
                <div class="text-xs text-slate-400">{{ formatDateTime(s.scheduledDate) }}</div>
              </td>
              <td class="px-4 py-3">
                <div class="font-medium text-slate-900 dark:text-white">{{ s.patient?.name }}</div>
                <div class="text-xs text-slate-500">
                  {{ s.patient?.patientCode }}
                  <span v-if="s.caseId"> • Case #{{ s.caseId }}</span>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="font-medium text-slate-800 dark:text-slate-200">{{ s.therapy?.labelEn }}</div>
                <div class="text-xs text-slate-400">{{ s.durationMinutes }} mins</div>
              </td>
              <td class="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                <div>{{ s.therapist?.name || 'Unassigned' }}</div>
                <div v-if="s.room" class="text-[11px] text-slate-400">Room {{ s.room.roomNumber }}</div>
              </td>
              <td class="px-4 py-3">
                <span :class="statusBadgeClass(s.executionStatus)" class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize">
                  {{ s.executionStatus.replace('_', ' ') }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <div class="font-semibold text-slate-900 dark:text-white">₹{{ formatMoney(s.billingAmount) }}</div>
                <div class="text-[11px] font-semibold" :class="s.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'">
                  {{ s.paymentStatus === 'paid' ? `Paid (${s.paymentMethod || ''})` : 'Pending' }}
                </div>
              </td>
              <td class="px-4 py-3 text-right">
                <div class="inline-flex items-center gap-1.5 flex-wrap justify-end">
                  <button
                    v-if="authStore.hasPermission('therapy.manage') && s.executionStatus === 'queued'"
                    @click="updateStatus(s.id, 'in_progress')"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-50 text-sky-700 hover:bg-sky-100"
                  >
                    Start
                  </button>
                  <button
                    v-if="authStore.hasPermission('therapy.manage') && (s.executionStatus === 'queued' || s.executionStatus === 'in_progress')"
                    @click="updateStatus(s.id, 'completed')"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  >
                    Complete
                  </button>
                  <button
                    v-if="authStore.hasPermission('therapy.manage') && s.paymentStatus !== 'paid' && s.executionStatus !== 'cancelled'"
                    @click="openPaymentModal(s)"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-50 text-teal-700 hover:bg-teal-100"
                  >
                    Collect Pay
                  </button>
                  <NuxtLink
                    v-if="s.invoiceId"
                    :to="`/invoices/${s.invoiceId}`"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    Invoice
                  </NuxtLink>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    </template>
    </div>

    <!-- Book Session Modal -->
    <UModal v-model="showBookModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Book {{ singularLabel }} Session</h2>
          <button @click="showBookModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Patient *</label>
            <select v-model="bookForm.patientId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null" disabled>Select patient...</option>
              <option v-for="p in patients" :key="p.id" :value="p.id">{{ p.name }} ({{ p.patientCode }})</option>
            </select>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">{{ singularLabel }} *</label>
            <select v-model="bookForm.therapyId" @change="onSelectTherapy" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null" disabled>Select {{ singularLabel.toLowerCase() }}...</option>
              <option v-for="th in therapies" :key="th.id" :value="th.id">
                {{ th.labelEn }} ({{ th.durationMinutes }}m • ₹{{ Number(th.price || 0).toFixed(2) }})
              </option>
            </select>
            <p v-if="therapies.length === 0" class="text-[11px] text-amber-600 mt-1">
              No {{ singularLabel.toLowerCase() }} services configured yet. Add them in Admin → Therapy Catalog.
            </p>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">{{ staffLabel }}</label>
              <select v-model="bookForm.therapistId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option :value="null">Assign later</option>
                <option v-for="t in therapists" :key="t.id" :value="t.id">{{ t.name }}</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Fee (₹)</label>
              <input v-model.number="bookForm.billingAmount" type="number" step="0.01" min="0" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Scheduled Date &amp; Time</label>
            <input v-model="bookForm.scheduledDate" type="datetime-local" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="bookForm.notes" type="text" placeholder="Optional clinical or preparation notes" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="bookError" class="text-xs font-semibold text-rose-600">{{ bookError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button @click="showBookModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
          <button :disabled="isSubmitting" @click="submitBooking" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ isSubmitting ? 'Booking...' : 'Book Session' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Collect Payment / Generate Invoice Modal -->
    <UModal v-model="showPaymentModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Collect Payment — {{ activeSession?.sessionNumber }}</h2>
          <button @click="showPaymentModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs flex justify-between">
          <span class="text-slate-500">Session Fee:</span>
          <span class="font-bold text-slate-900 dark:text-white">₹{{ formatMoney(activeSession?.billingAmount) }}</span>
        </div>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Method</label>
            <select v-model="paymentForm.paymentMethod" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
            </select>
          </div>
          <label class="inline-flex items-center gap-2 cursor-pointer">
            <input v-model="paymentForm.generateInvoice" type="checkbox" class="rounded text-teal-600" />
            <span class="font-semibold text-slate-700 dark:text-slate-300">Also generate Tax Invoice in Finance → Invoices</span>
          </label>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button @click="showPaymentModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
          <button :disabled="isSubmitting" @click="submitPayment" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ isSubmitting ? 'Saving...' : 'Confirm Payment' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Allocate Daily Time Modal (Physiotherapy) -->
    <UModal v-model="showAllocateTimeModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900 dark:text-white">
              Allocate Daily Time — {{ allocateTarget?.patient?.name }}
            </h2>
            <p class="text-[11px] text-slate-500">
              {{ allocateTarget?.therapy?.labelEn }} • {{ dailyQueueDate }}
            </p>
          </div>
          <button @click="showAllocateTimeModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Start Time *</label>
              <input v-model="allocateForm.windowStart" type="time" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">End Time *</label>
              <input v-model="allocateForm.windowEnd" type="time" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Physiotherapist</label>
            <select v-model="allocateForm.therapistId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null">Unassigned</option>
              <option v-for="t in therapists" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
          </div>
        </div>

        <p v-if="allocateError" class="text-xs font-semibold text-rose-600">{{ allocateError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button @click="showAllocateTimeModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
          <button :disabled="allocatingTime" @click="submitAllocateTime" class="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ allocatingTime ? 'Saving...' : 'Save Time Slot' }}
          </button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';
import DailyTimetableBoard from './DailyTimetableBoard.vue';

const props = withDefaults(
  defineProps<{
    category?: 'therapy' | 'physiotherapy';
  }>(),
  { category: 'therapy' }
);

const route = useRoute();
const activeTab = ref<'sessions' | 'timetable'>(
  route.query.tab === 'timetable' ? 'timetable' : 'sessions'
);

const isPhysio = computed(() => props.category === 'physiotherapy');
const title = computed(() => (isPhysio.value ? 'Physiotherapy' : 'Therapy'));
const singularLabel = computed(() => (isPhysio.value ? 'Physiotherapy' : 'Therapy'));
const pluralServicesLabel = computed(() => (isPhysio.value ? 'Physiotherapy Services' : 'Therapies'));
const staffLabel = computed(() => (isPhysio.value ? 'Physiotherapist' : 'Therapist'));
const staffPluralLabel = computed(() => (isPhysio.value ? 'Physiotherapists' : 'Therapists'));
const emptyIcon = computed(() => (isPhysio.value ? 'i-heroicons-bolt' : 'i-heroicons-sparkles'));

const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const isLoading = ref(false);
const isSubmitting = ref(false);
const sessions = ref<any[]>([]);
const therapies = ref<any[]>([]);
const therapists = ref<any[]>([]);
const patients = ref<any[]>([]);
const counters = ref<Record<string, number>>({ all: 0, queued: 0, in_progress: 0, completed: 0, unpaid: 0 });

const kpiCards = [
  { label: 'All Sessions', value: 'all', countKey: 'all', labelClass: 'text-slate-500' },
  { label: 'Queued', value: 'queued', countKey: 'queued', labelClass: 'text-amber-600' },
  { label: 'In Progress', value: 'in_progress', countKey: 'in_progress', labelClass: 'text-sky-600' },
  { label: 'Completed', value: 'completed', countKey: 'completed', labelClass: 'text-emerald-600' },
  { label: 'Pending Pay', value: 'unpaid', countKey: 'unpaid', labelClass: 'text-rose-600' },
];

const filters = reactive({
  date: '',
  executionStatus: 'all',
  therapyId: '' as string | number,
  therapistId: '' as string | number,
  search: '',
});

const showBookModal = ref(false);
const bookError = ref('');
const bookForm = reactive({
  patientId: null as number | null,
  therapyId: null as number | null,
  therapistId: null as number | null,
  billingAmount: 0,
  scheduledDate: new Date().toISOString().slice(0, 16),
  notes: '',
});

const showPaymentModal = ref(false);
const activeSession = ref<any>(null);
const paymentForm = reactive({
  paymentMethod: 'upi',
  generateInvoice: true,
});

const authHeaders = (): Record<string, string> => {
  const token = authStore.token || authStore.accessToken;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const formatMoney = (val: any) => Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDateTime = (d: string) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

const statusBadgeClass = (st: string) => {
  const map: Record<string, string> = {
    queued: 'bg-amber-100 text-amber-700',
    in_progress: 'bg-sky-100 text-sky-700',
    completed: 'bg-emerald-100 text-emerald-700',
    missed: 'bg-rose-100 text-rose-700',
    cancelled: 'bg-slate-200 text-slate-500',
  };
  return map[st] || 'bg-slate-100 text-slate-600';
};

const fetchSessions = async () => {
  isLoading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('category', props.category);
    if (filters.date) params.set('date', filters.date);
    if (filters.executionStatus !== 'all') params.set('executionStatus', filters.executionStatus);
    if (filters.therapyId) params.set('therapyId', String(filters.therapyId));
    if (filters.therapistId) params.set('therapistId', String(filters.therapistId));
    if (filters.search.trim()) params.set('search', filters.search.trim());

    const res = await fetch(`${apiBase}/therapy/sessions?${params.toString()}`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      const json = await res.json();
      sessions.value = json.data || [];
      counters.value = json.counters || counters.value;
    }
  } finally {
    isLoading.value = false;
  }
};

const fetchMeta = async () => {
  const [catRes, usersRes, patRes] = await Promise.all([
    fetch(`${apiBase}/therapy/catalog?category=${props.category}`, { headers: authHeaders(), credentials: 'include' }),
    fetch(`${apiBase}/users?pageSize=100`, { headers: authHeaders(), credentials: 'include' }),
    fetch(`${apiBase}/patients?pageSize=100`, { headers: authHeaders(), credentials: 'include' }),
  ]);
  if (catRes.ok) {
    const json = await catRes.json();
    therapies.value = json.data || [];
  }
  if (usersRes.ok) {
    const json = await usersRes.json();
    const list = json.data || json.users || [];
    therapists.value = list;
  }
  if (patRes.ok) {
    const json = await patRes.json();
    patients.value = json.data || json.patients || [];
  }
};

const openBookModal = () => {
  bookError.value = '';
  bookForm.patientId = patients.value[0]?.id || null;
  bookForm.therapyId = therapies.value[0]?.id || null;
  bookForm.therapistId = null;
  bookForm.billingAmount = Number(therapies.value[0]?.price || 0);
  bookForm.scheduledDate = new Date().toISOString().slice(0, 16);
  bookForm.notes = '';
  showBookModal.value = true;
};

const onSelectTherapy = () => {
  const th = therapies.value.find((t) => t.id === bookForm.therapyId);
  if (th) bookForm.billingAmount = Number(th.price || 0);
};

const submitBooking = async () => {
  bookError.value = '';
  if (!bookForm.patientId || !bookForm.therapyId) {
    bookError.value = `Patient and ${singularLabel.value} are required`;
    return;
  }
  isSubmitting.value = true;
  try {
    const res = await fetch(`${apiBase}/therapy/sessions`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(bookForm),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      bookError.value = err?.error?.message || 'Failed to book session';
      return;
    }
    showBookModal.value = false;
    await fetchSessions();
  } finally {
    isSubmitting.value = false;
  }
};

const updateStatus = async (id: number, executionStatus: string) => {
  const res = await fetch(`${apiBase}/therapy/sessions/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(),
    credentials: 'include',
    body: JSON.stringify({ executionStatus }),
  });
  if (res.ok) await fetchSessions();
};

const openPaymentModal = (s: any) => {
  activeSession.value = s;
  paymentForm.paymentMethod = 'upi';
  paymentForm.generateInvoice = true;
  showPaymentModal.value = true;
};

const submitPayment = async () => {
  if (!activeSession.value) return;
  isSubmitting.value = true;
  try {
    const res = await fetch(`${apiBase}/therapy/sessions/${activeSession.value.id}/payment`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(paymentForm),
    });
    if (res.ok) {
      showPaymentModal.value = false;
      await fetchSessions();
    }
  } finally {
    isSubmitting.value = false;
  }
};

const dailyQueueDate = ref(new Date().toLocaleDateString('en-CA'));
const loadingDailyQueue = ref(false);
const dailyQueueItems = ref<any[]>([]);
const pendingTimeCount = computed(() => dailyQueueItems.value.filter((i) => i.startTime === 'TBD').length);

const showAllocateTimeModal = ref(false);
const allocateTarget = ref<any | null>(null);
const allocatingTime = ref(false);
const allocateError = ref('');
const allocateForm = reactive({
  windowStart: '07:00',
  windowEnd: '07:45',
  therapistId: null as number | null,
});

async function fetchDailyQueue() {
  if (!isPhysio.value) return;
  loadingDailyQueue.value = true;
  try {
    const res = await fetch(
      `${apiBase}/therapy/timetable?date=${encodeURIComponent(dailyQueueDate.value)}&category=physiotherapy`,
      { headers: authHeaders(), credentials: 'include' }
    );
    if (res.ok) {
      const json = await res.json();
      const raw: any[] = json?.entries || [];
      dailyQueueItems.value = raw.sort((a, b) => {
        if (a.startTime === 'TBD' && b.startTime !== 'TBD') return -1;
        if (a.startTime !== 'TBD' && b.startTime === 'TBD') return 1;
        return String(a.startTime || '').localeCompare(String(b.startTime || ''));
      });
    }
  } finally {
    loadingDailyQueue.value = false;
  }
}

function openAllocateTimeModal(item: any) {
  allocateTarget.value = item;
  allocateError.value = '';
  allocateForm.windowStart = !item.startTime || item.startTime === 'TBD' ? '07:00' : item.startTime;
  allocateForm.windowEnd = !item.endTime || item.endTime === 'TBD' ? '07:45' : item.endTime;
  allocateForm.therapistId = item.therapistId || item.therapist?.id || null;
  showAllocateTimeModal.value = true;
}

async function submitAllocateTime() {
  if (!allocateTarget.value) return;
  allocatingTime.value = true;
  allocateError.value = '';
  try {
    const res = await fetch(`${apiBase}/visits/${allocateTarget.value.id}/allocate-time`, {
      method: 'PATCH',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        windowStart: allocateForm.windowStart,
        windowEnd: allocateForm.windowEnd,
        therapistId: allocateForm.therapistId,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      allocateError.value = err?.error?.message || 'Failed to allocate time slot';
      return;
    }
    showAllocateTimeModal.value = false;
    await fetchDailyQueue();
  } finally {
    allocatingTime.value = false;
  }
}

onMounted(async () => {
  await fetchMeta();
  await Promise.all([fetchSessions(), fetchDailyQueue()]);
});
</script>

