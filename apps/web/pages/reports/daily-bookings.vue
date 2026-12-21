<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12">
    <!-- Breadcrumb & Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <NuxtLink
          to="/reports"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-600 dark:hover:text-teal-400 mb-2 transition-colors"
        >
          <UIcon name="i-heroicons-arrow-left" class="w-3.5 h-3.5" />
          <span>Reports Hub</span>
        </NuxtLink>
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 flex items-center justify-center">
            <UIcon name="i-heroicons-calendar-days" class="w-5 h-5" />
          </div>
          <div>
            <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Upcoming &amp; Daily Bookings Schedule
            </h1>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              See all patients booked to visit today and on upcoming dates, with phone, telecaller, and appointment schedule.
            </p>
          </div>
        </div>
      </div>

      <!-- Export Actions -->
      <div class="flex items-center gap-2 print:hidden">
        <button
          type="button"
          @click="handleExportCsv"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" />
          <span>Download CSV</span>
        </button>
        <button
          type="button"
          @click="printCurrentReport"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          <span>Print / PDF</span>
        </button>
      </div>
    </div>

    <!-- Filters Bar -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs print:hidden">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="preset in presetButtons"
          :key="preset.key"
          type="button"
          @click="applyPreset(preset.key)"
          :class="[
            'px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
            activePreset === preset.key
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
          ]"
        >
          {{ preset.label }}
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <div v-if="activePreset === 'custom'" class="flex items-center gap-2">
          <input
            v-model="customStart"
            type="date"
            class="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium outline-none focus:ring-2 focus:ring-sky-500"
          />
          <span class="text-xs text-slate-400">to</span>
          <input
            v-model="customEnd"
            type="date"
            class="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium outline-none focus:ring-2 focus:ring-sky-500"
          />
          <button
            type="button"
            @click="fetchReport"
            class="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 cursor-pointer"
          >
            Apply
          </button>
        </div>

        <div class="flex items-center gap-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Telecaller:</label>
          <select
            v-model="selectedTelecallerId"
            @change="fetchReport"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option :value="null">All Telecallers</option>
            <option v-for="tc in telecallers" :key="tc.id" :value="tc.id">
              {{ tc.name }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Status:</label>
          <select
            v-model="selectedStatus"
            @change="fetchReport"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="booked">Booked (Pending Visit)</option>
            <option value="active">Active (Booked + Visited)</option>
            <option value="visited">Visited</option>
            <option value="missed">Missed</option>
            <option value="cancelled">Cancelled</option>
            <option value="all">All Statuses</option>
          </select>
        </div>

        <div v-if="branches.length > 0" class="flex items-center gap-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branch:</label>
          <select
            v-model="selectedBranchId"
            @change="fetchReport"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option :value="null">All Branches</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">
              {{ b.name }}
            </option>
          </select>
        </div>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Patients Booked to Visit</p>
        <p class="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2">{{ summary.totalBookings }}</p>
        <p class="text-[11px] text-slate-500 mt-1">Across {{ dailySummary.length }} visit day(s) • {{ summary.uniqueTelecallers }} telecaller(s)</p>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Booked (Awaiting Arrival)</p>
        <p class="text-2xl font-bold text-sky-600 mt-2">{{ summary.bookedCount }}</p>
        <p class="text-[11px] text-slate-500 mt-1">Scheduled upcoming visits</p>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Visited / Checked In</p>
        <p class="text-2xl font-bold text-emerald-600 mt-2">{{ summary.visitedCount }}</p>
        <p class="text-[11px] text-slate-500 mt-1">Already arrived at reception</p>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Missed / Cancelled</p>
        <p class="text-2xl font-bold text-amber-600 mt-2">{{ summary.missedCount + summary.cancelledCount }}</p>
        <p class="text-[11px] text-slate-500 mt-1">{{ summary.missedCount }} missed • {{ summary.cancelledCount }} cancelled</p>
      </div>
    </div>

    <!-- Day-by-Day & Telecaller Summaries -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Day-by-Day Summary -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">Patients Booked Per Visit Date</h3>
            <p class="text-[11px] text-slate-400">Click any date to see who is booked to visit on that day.</p>
          </div>
          <button
            v-if="selectedDateKey"
            type="button"
            @click="selectedDateKey = null"
            class="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
          >
            Clear Day Filter
          </button>
        </div>
        <div class="overflow-x-auto max-h-80 overflow-y-auto">
          <table class="w-full text-left text-xs">
            <thead class="sticky top-0 bg-slate-50 dark:bg-slate-900">
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold">
                <th class="py-2.5 px-4">Visit Date</th>
                <th class="py-2.5 px-3 text-center">Total</th>
                <th class="py-2.5 px-3 text-center">Booked</th>
                <th class="py-2.5 px-3 text-center">Visited</th>
                <th class="py-2.5 px-3 text-center">Cancelled</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-if="dailySummary.length === 0">
                <td colspan="5" class="py-8 text-center text-slate-400">No upcoming bookings in selected range.</td>
              </tr>
              <tr
                v-for="d in dailySummary"
                :key="d.dateKey"
                @click="selectedDateKey = selectedDateKey === d.dateKey ? null : d.dateKey"
                :class="[
                  'cursor-pointer transition-colors',
                  selectedDateKey === d.dateKey
                    ? 'bg-sky-50 dark:bg-sky-950/40'
                    : 'hover:bg-slate-50/70 dark:hover:bg-slate-750/50'
                ]"
              >
                <td class="py-2.5 px-4 font-semibold text-slate-800 dark:text-slate-200">{{ d.dateLabel }}</td>
                <td class="py-2.5 px-3 text-center font-bold text-slate-900 dark:text-white">{{ d.totalBookings }}</td>
                <td class="py-2.5 px-3 text-center text-blue-600 font-semibold">{{ d.booked }}</td>
                <td class="py-2.5 px-3 text-center text-emerald-600 font-semibold">{{ d.visited }}</td>
                <td class="py-2.5 px-3 text-center text-slate-500">{{ d.cancelled }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Telecaller Summary -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">Bookings by Telecaller</h3>
            <p class="text-[11px] text-slate-400">Who booked how many upcoming visits.</p>
          </div>
          <button
            v-if="selectedTelecallerFilterName"
            type="button"
            @click="selectedTelecallerFilterName = null"
            class="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
          >
            Clear Filter
          </button>
        </div>
        <div class="overflow-x-auto max-h-80 overflow-y-auto">
          <table class="w-full text-left text-xs">
            <thead class="sticky top-0 bg-slate-50 dark:bg-slate-900">
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold">
                <th class="py-2.5 px-4">Telecaller</th>
                <th class="py-2.5 px-3 text-center">Total</th>
                <th class="py-2.5 px-3 text-center">Booked</th>
                <th class="py-2.5 px-3 text-center">Visited</th>
                <th class="py-2.5 px-3 text-center">Cancelled</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-if="telecallerSummary.length === 0">
                <td colspan="5" class="py-8 text-center text-slate-400">No telecaller bookings found.</td>
              </tr>
              <tr
                v-for="t in telecallerSummary"
                :key="`${t.telecallerId}-${t.telecallerName}`"
                @click="selectedTelecallerFilterName = selectedTelecallerFilterName === t.telecallerName ? null : t.telecallerName"
                :class="[
                  'cursor-pointer transition-colors',
                  selectedTelecallerFilterName === t.telecallerName
                    ? 'bg-sky-50 dark:bg-sky-950/40'
                    : 'hover:bg-slate-50/70 dark:hover:bg-slate-750/50'
                ]"
              >
                <td class="py-2.5 px-4 font-semibold text-slate-800 dark:text-slate-200">{{ t.telecallerName }}</td>
                <td class="py-2.5 px-3 text-center font-bold text-slate-900 dark:text-white">{{ t.totalBookings }}</td>
                <td class="py-2.5 px-3 text-center text-blue-600 font-semibold">{{ t.booked }}</td>
                <td class="py-2.5 px-3 text-center text-emerald-600 font-semibold">{{ t.visited }}</td>
                <td class="py-2.5 px-3 text-center text-slate-500">{{ t.cancelled }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Detailed Bookings Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2 flex-wrap">
          <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
            Scheduled Patient Visits
          </h3>
          <span
            v-if="selectedDateKey"
            class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300 text-[11px] font-semibold"
          >
            Visit Date: {{ selectedDateKey }}
          </span>
          <span
            v-if="selectedTelecallerFilterName"
            class="px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-300 text-[11px] font-semibold"
          >
            Telecaller: {{ selectedTelecallerFilterName }}
          </span>
        </div>

        <div class="flex items-center gap-3">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search patient, phone, telecaller..."
            class="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-sky-500 w-56 print:hidden"
          />
          <span class="text-xs text-slate-400">
            {{ filteredBookings.length }} records
          </span>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Visit Date &amp; Time</th>
              <th class="py-3 px-3.5">Patient Name</th>
              <th class="py-3 px-3.5">Phone</th>
              <th class="py-3 px-3.5">Telecaller</th>
              <th class="py-3 px-3.5">Booked On</th>
              <th class="py-3 px-3.5">Doctor</th>
              <th class="py-3 px-3.5">Mode</th>
              <th class="py-3 px-3.5">Source</th>
              <th class="py-3 px-3.5">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="9" class="py-10 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Loading scheduled bookings...
              </td>
            </tr>
            <tr v-else-if="filteredBookings.length === 0">
              <td colspan="9" class="py-10 text-center text-slate-400">
                No bookings found for this selection.
              </td>
            </tr>
            <tr
              v-else
              v-for="b in filteredBookings"
              :key="b.id"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5 font-semibold whitespace-nowrap text-sky-700 dark:text-sky-300">{{ b.appointmentDate }}</td>
              <td class="py-3 px-3.5 font-bold text-slate-800 dark:text-slate-200">
                <NuxtLink v-if="b.leadId" :to="`/leads/${b.leadId}`" class="hover:text-teal-600 hover:underline">
                  {{ b.patientName }}
                </NuxtLink>
                <span v-else>{{ b.patientName }}</span>
                <span v-if="b.patientCode" class="text-[10px] block font-mono text-slate-400">{{ b.patientCode }}</span>
              </td>
              <td class="py-3 px-3.5 font-mono text-slate-500">{{ b.phone }}</td>
              <td class="py-3 px-3.5 font-semibold text-violet-600 dark:text-violet-400">{{ b.telecallerName }}</td>
              <td class="py-3 px-3.5 font-medium whitespace-nowrap text-slate-500">{{ b.bookedAt }}</td>
              <td class="py-3 px-3.5 font-medium text-blue-600 dark:text-blue-400">{{ b.doctorName }}</td>
              <td class="py-3 px-3.5">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                    b.consultationMode === 'online'
                      ? 'bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
                  ]"
                >
                  {{ b.consultationMode === 'online' ? 'Online' : 'In-Person' }}
                </span>
              </td>
              <td class="py-3 px-3.5 text-slate-500">{{ b.source }}</td>
              <td class="py-3 px-3.5">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                    b.status === 'visited' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300' :
                    b.status === 'booked' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300' :
                    b.status === 'missed' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300' :
                    'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300'
                  ]"
                >
                  {{ b.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import { exportToCsv, printCurrentReport } from '~/utils/export-helpers';

const api = useApi();

const loading = ref(false);
const activePreset = ref('upcoming');
const customStart = ref('');
const customEnd = ref('');
const selectedBranchId = ref<number | null>(null);
const selectedTelecallerId = ref<number | null>(null);
const selectedStatus = ref('booked');
const selectedDateKey = ref<string | null>(null);
const selectedTelecallerFilterName = ref<string | null>(null);
const searchQuery = ref('');
const branches = ref<any[]>([]);
const telecallers = ref<any[]>([]);

const presetButtons = [
  { key: 'upcoming', label: 'All Upcoming (Today & Future)' },
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'next_7d', label: 'Next 7 Days' },
  { key: 'next_30d', label: 'Next 30 Days' },
  { key: 'custom', label: 'Custom' },
];

const summary = ref({
  totalBookings: 0,
  activeBookings: 0,
  bookedCount: 0,
  visitedCount: 0,
  missedCount: 0,
  cancelledCount: 0,
  uniqueTelecallers: 0,
});
const dailySummary = ref<any[]>([]);
const telecallerSummary = ref<any[]>([]);
const bookings = ref<any[]>([]);

const filteredBookings = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return bookings.value.filter((b: any) => {
    if (selectedDateKey.value && b.bookedDateKey !== selectedDateKey.value) return false;
    if (selectedTelecallerFilterName.value && b.telecallerName !== selectedTelecallerFilterName.value) return false;
    if (q) {
      const hay = `${b.patientName} ${b.phone} ${b.telecallerName} ${b.doctorName} ${b.patientCode || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

function formatYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function applyPreset(presetKey: string) {
  activePreset.value = presetKey;
  selectedDateKey.value = null;
  if (presetKey === 'custom') return;

  const today = new Date();
  if (presetKey === 'upcoming') {
    customStart.value = formatYmd(today);
    customEnd.value = '';
  } else if (presetKey === 'today') {
    const s = formatYmd(today);
    customStart.value = s;
    customEnd.value = s;
  } else if (presetKey === 'tomorrow') {
    const s = formatYmd(addDays(today, 1));
    customStart.value = s;
    customEnd.value = s;
  } else if (presetKey === 'next_7d') {
    customStart.value = formatYmd(today);
    customEnd.value = formatYmd(addDays(today, 7));
  } else if (presetKey === 'next_30d') {
    customStart.value = formatYmd(today);
    customEnd.value = formatYmd(addDays(today, 30));
  }
  fetchReport();
}

async function fetchBranches() {
  try {
    const res = await api.get('/branches');
    branches.value = res.branches || (Array.isArray(res) ? res : []);
  } catch (e) {
    console.warn('Could not load branches', e);
  }
}

async function fetchReport() {
  loading.value = true;
  try {
    const query: Record<string, any> = {};
    if (customStart.value) query.startDate = customStart.value;
    if (customEnd.value) query.endDate = customEnd.value;
    if (selectedBranchId.value) query.branchId = selectedBranchId.value;
    if (selectedTelecallerId.value) query.telecallerId = selectedTelecallerId.value;
    if (selectedStatus.value) query.status = selectedStatus.value;

    const res = await api.get('/reports/business/daily-bookings', { params: query });
    summary.value = res.summary || summary.value;
    dailySummary.value = res.dailySummary || [];
    telecallerSummary.value = res.telecallerSummary || [];
    telecallers.value = res.telecallers || [];
    bookings.value = res.bookings || [];
  } catch (err) {
    console.error('Failed to fetch daily bookings report:', err);
  } finally {
    loading.value = false;
  }
}

function handleExportCsv() {
  const headers = [
    'Visit Date & Time',
    'Patient Name',
    'UHID / MRN',
    'Phone',
    'Telecaller Name',
    'Booked On',
    'Doctor',
    'Mode',
    'Lead Source',
    'Status',
  ];
  const rows = filteredBookings.value.map((b: any) => [
    b.appointmentDate,
    b.patientName,
    b.patientCode || '',
    b.phone,
    b.telecallerName,
    b.bookedAt,
    b.doctorName,
    b.consultationMode === 'online' ? 'Online' : 'In-Person',
    b.source,
    b.status,
  ]);
  exportToCsv(`upcoming_bookings_${customStart.value || 'report'}.csv`, headers, rows);
}

onMounted(async () => {
  customStart.value = formatYmd(new Date());
  customEnd.value = '';
  await fetchBranches();
  await fetchReport();
});
</script>
