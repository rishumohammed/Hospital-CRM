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
          <div class="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
            <UIcon name="i-heroicons-megaphone" class="w-5 h-5" />
          </div>
          <div>
            <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Camp &amp; Event Attendance Report
            </h1>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Export attendance for each camp and search by mobile number to find repeat camp attendees.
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
          <span>{{ activeView === 'repeat' ? 'Export Repeat Attendees CSV' : 'Export Camp CSV' }}</span>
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
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs print:hidden">
      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="activeView = 'ledger'"
          :class="[
            'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
            activeView === 'ledger' ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
          ]"
        >
          Camp Attendance Ledger ({{ registrations.length }})
        </button>
        <button
          type="button"
          @click="activeView = 'repeat'"
          :class="[
            'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
            activeView === 'repeat' ? 'bg-violet-600 text-white' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
          ]"
        >
          Repeat Camp Attendees ({{ repeatAttendees.length }})
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <select
          v-if="branches.length > 1"
          v-model="selectedBranchId"
          @change="fetchReport"
          class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200"
        >
          <option :value="null">All Branches</option>
          <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
        </select>
        <div v-if="activeView === 'ledger'" class="flex items-center gap-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Year:</label>
          <select
            v-model="selectedYear"
            @change="onYearChange"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium"
          >
            <option :value="null">All Years</option>
            <option v-for="yr in availableYears" :key="yr" :value="yr">{{ yr }}</option>
          </select>
        </div>

        <div v-if="activeView === 'ledger'" class="flex items-center gap-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Camp:</label>
          <select
            v-model="selectedCampId"
            @change="fetchReport"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium"
          >
            <option :value="null">All Camps</option>
            <option v-for="c in filteredCamps" :key="c.id" :value="c.id">
              {{ c.name }} ({{ formatDate(c.campDate) }})
            </option>
          </select>
        </div>

        <div v-if="activeView === 'ledger'" class="flex items-center gap-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Attendance:</label>
          <select
            v-model="selectedAttendance"
            @change="fetchReport"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium"
          >
            <option value="all">All</option>
            <option value="attended">Attended</option>
            <option value="absent">Absent</option>
            <option value="registered">Registered (Pending)</option>
          </select>
        </div>

        <div class="flex items-center gap-2">
          <input
            v-model="searchQuery"
            @keyup.enter="fetchReport"
            type="text"
            placeholder="Search mobile number or name..."
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs w-56"
          />
          <button
            type="button"
            @click="fetchReport"
            class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
          >
            Search
          </button>
        </div>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Registered</p>
        <p class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ summary.totalRegistered }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Attended</p>
        <p class="text-2xl font-bold text-emerald-600 mt-1">{{ summary.attendedCount }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Absent / Pending</p>
        <p class="text-2xl font-bold text-rose-600 mt-1">{{ summary.absentCount + summary.pendingCount }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Moved to Follow-up</p>
        <p class="text-2xl font-bold text-sky-600 mt-1">{{ summary.movedToFollowupCount }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Multi-Camp Attendees</p>
        <p class="text-2xl font-bold text-violet-600 mt-1">{{ summary.repeatAttendeesCount }}</p>
      </div>
    </div>

    <!-- View A: Camp Attendance Ledger -->
    <div v-if="activeView === 'ledger'" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-4">Camp</th>
              <th class="py-3 px-3.5">Patient / Lead</th>
              <th class="py-3 px-3.5">Mobile</th>
              <th class="py-3 px-3.5">Telecaller</th>
              <th class="py-3 px-3.5">Attendance</th>
              <th class="py-3 px-3.5">Follow-up</th>
              <th class="py-3 px-3.5">Attended At</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="7" class="py-10 text-center text-slate-400">Loading camp report...</td>
            </tr>
            <tr v-else-if="registrations.length === 0">
              <td colspan="7" class="py-10 text-center text-slate-400">No camp registrations match your filter.</td>
            </tr>
            <tr v-else v-for="r in registrations" :key="r.id" class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50">
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-800 dark:text-slate-200">{{ r.campName }}</div>
                <div class="text-[10px] text-slate-400">{{ r.campDate }}</div>
              </td>
              <td class="py-3 px-3.5 font-bold text-slate-900 dark:text-slate-100">
                <NuxtLink :to="`/leads/${r.leadId}`" class="hover:text-teal-600 hover:underline">{{ r.patientName }}</NuxtLink>
              </td>
              <td class="py-3 px-3.5 font-mono text-slate-600 dark:text-slate-300">{{ r.phone }}</td>
              <td class="py-3 px-3.5 font-semibold text-violet-600 dark:text-violet-400">{{ r.telecallerName }}</td>
              <td class="py-3 px-3.5">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase',
                    r.attendanceStatus === 'attended' ? 'bg-emerald-100 text-emerald-800' :
                    r.attendanceStatus === 'absent' ? 'bg-rose-100 text-rose-800' :
                    'bg-amber-100 text-amber-800'
                  ]"
                >
                  {{ r.attendanceStatus }}
                </span>
              </td>
              <td class="py-3 px-3.5">
                <span v-if="r.movedToFollowup" class="text-sky-600 font-semibold">Yes</span>
                <span v-else class="text-slate-400">No</span>
              </td>
              <td class="py-3 px-3.5 text-slate-500 whitespace-nowrap">{{ r.attendedAt }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- View B: Repeat Camp Attendees (Grouped by Mobile Number) -->
    <div v-else class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          People Who Attended Multiple Camps (by Mobile Number)
        </h3>
        <p class="text-[11px] text-slate-400 mt-0.5">
          Shows anyone who attended 2+ camps (or enter any mobile number in Search to see every camp that person attended).
        </p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-4">Mobile Number</th>
              <th class="py-3 px-3.5">Patient Name</th>
              <th class="py-3 px-3.5 text-center">Camps Attended</th>
              <th class="py-3 px-4">Camps List</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="4" class="py-10 text-center text-slate-400">Searching repeat attendees...</td>
            </tr>
            <tr v-else-if="repeatAttendees.length === 0">
              <td colspan="4" class="py-10 text-center text-slate-400">No multi-camp attendees found for this query.</td>
            </tr>
            <tr v-else v-for="rep in repeatAttendees" :key="rep.phone" class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50">
              <td class="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">{{ rep.phone }}</td>
              <td class="py-3 px-3.5 font-semibold text-slate-800 dark:text-slate-200">{{ rep.patientName }}</td>
              <td class="py-3 px-3.5 text-center">
                <span class="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 font-bold">
                  {{ rep.campsAttendedCount }}
                </span>
              </td>
              <td class="py-3 px-4">
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="c in rep.camps"
                    :key="c.campId"
                    class="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px]"
                  >
                    {{ c.campName }} ({{ c.campDate }})
                  </span>
                </div>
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
const activeView = ref<'ledger' | 'repeat'>('ledger');
const camps = ref<any[]>([]);
const selectedYear = ref<number | null>(null);
const selectedCampId = ref<number | null>(null);
const selectedAttendance = ref('all');
const searchQuery = ref('');

const summary = ref({
  totalRegistered: 0,
  attendedCount: 0,
  absentCount: 0,
  pendingCount: 0,
  movedToFollowupCount: 0,
  repeatAttendeesCount: 0,
});
const registrations = ref<any[]>([]);
const repeatAttendees = ref<any[]>([]);

const availableYears = computed(() => {
  const set = new Set<number>();
  for (const c of camps.value) {
    if (c.campDate) {
      const yr = new Date(c.campDate).getFullYear();
      if (!isNaN(yr)) set.add(yr);
    }
  }
  return Array.from(set).sort((a, b) => b - a);
});

const filteredCamps = computed(() => {
  if (!selectedYear.value) return camps.value;
  return camps.value.filter((c) => c.campDate && new Date(c.campDate).getFullYear() === selectedYear.value);
});

function onYearChange() {
  if (selectedCampId.value && !filteredCamps.value.some((c) => c.id === selectedCampId.value)) {
    selectedCampId.value = null;
  }
  fetchReport();
}

function formatDate(d: string) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

async function fetchReport() {
  loading.value = true;
  try {
    const params: Record<string, any> = {};
    if (selectedBranchId.value) params.branchId = selectedBranchId.value;
    if (selectedCampId.value) params.campId = selectedCampId.value;
    if (selectedAttendance.value !== 'all') params.attendanceStatus = selectedAttendance.value;
    if (searchQuery.value.trim()) params.search = searchQuery.value.trim();

    const res = await api.get('/reports/business/camps', { params });
    camps.value = res.camps || [];
    summary.value = res.summary || summary.value;
    registrations.value = res.registrations || [];
    repeatAttendees.value = res.repeatAttendees || [];
  } finally {
    loading.value = false;
  }
}

function handleExportCsv() {
  if (activeView.value === 'repeat') {
    const headers = ['Mobile Number', 'Patient Name', 'Camps Attended Count', 'Camps Attended'];
    const rows = repeatAttendees.value.map((r: any) => [
      r.phone,
      r.patientName,
      r.campsAttendedCount,
      r.campsSummary,
    ]);
    exportToCsv('repeat_camp_attendees.csv', headers, rows);
    return;
  }

  const headers = [
    'Camp Name',
    'Camp Date',
    'Patient / Lead Name',
    'Mobile Number',
    'Telecaller',
    'Attendance Status',
    'Attended At',
    'Moved to Follow-up',
  ];
  const rows = registrations.value.map((r: any) => [
    r.campName,
    r.campDate,
    r.patientName,
    r.phone,
    r.telecallerName,
    r.attendanceStatus,
    r.attendedAt,
    r.movedToFollowup ? 'Yes' : 'No',
  ]);
  exportToCsv(`camp_attendance_${selectedCampId.value || 'all'}.csv`, headers, rows);
}

const branches = ref<any[]>([]);
const selectedBranchId = ref<number | null>(null);

async function fetchBranches() {
  try {
    const res: any = await api.get('/branches');
    branches.value = res?.branches || res?.data || (Array.isArray(res) ? res : []);
  } catch {}
}

onMounted(async () => {
  await fetchBranches();
  await fetchReport();
});
</script>

