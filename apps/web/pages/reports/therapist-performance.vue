<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-16">
    <!-- Top Nav & Actions -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <NuxtLink
            to="/reports"
            class="text-xs font-semibold text-slate-500 hover:text-teal-600 transition-colors flex items-center gap-1"
          >
            <UIcon name="i-heroicons-arrow-left" class="w-3.5 h-3.5" />
            <span>Reports Hub</span>
          </NuxtLink>
        </div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
          <span class="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center text-sm font-semibold shadow-md shadow-teal-500/20">
            <UIcon name="i-heroicons-sparkles" class="w-4 h-4" />
          </span>
          <span>Therapist Productivity &amp; Rating Ledger</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Individual session attribution, patient comfort rating tracking, and clinical therapy completion metrics.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <NuxtLink
          to="/admin?tab=therapists"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-all min-h-[40px]"
        >
          <UIcon name="i-heroicons-user-group" class="w-4 h-4 text-teal-600" />
          <span>Manage Therapists</span>
        </NuxtLink>

        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || therapists.length === 0"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[40px] cursor-pointer disabled:opacity-50"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-teal-600" />
          <span>Download CSV</span>
        </button>

        <button
          type="button"
          @click="printReport"
          class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-slate-900/10 transition-all min-h-[40px] cursor-pointer"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          <span>Print / PDF</span>
        </button>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center justify-between gap-4">
      <!-- Date Presets -->
      <div class="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
        <button
          v-for="p in presetButtons"
          :key="p.key"
          type="button"
          @click="selectPreset(p.key)"
          :class="[
            'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all min-h-[36px] cursor-pointer whitespace-nowrap',
            activePreset === p.key
              ? 'bg-teal-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          ]"
        >
          {{ p.label }}
        </button>
      </div>

      <!-- Custom Date & Branch Filter -->
      <div class="flex items-center gap-3 flex-wrap">
        <div v-if="activePreset === 'custom'" class="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
          <span class="text-slate-400 font-medium">From:</span>
          <input type="date" v-model="customStart" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <span class="text-slate-400 font-medium ml-1">To:</span>
          <input type="date" v-model="customEnd" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <button @click="loadData" class="px-2.5 py-1 rounded-lg bg-teal-600 text-white text-[11px] font-semibold hover:bg-teal-700 ml-1">Apply</button>
        </div>

        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Department:</label>
          <select
            v-model="selectedCategory"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 min-h-[36px] cursor-pointer"
          >
            <option value="all">All (Therapy &amp; Physio)</option>
            <option value="therapy">Therapy</option>
            <option value="physiotherapy">Physiotherapy</option>
          </select>
        </div>

        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branch:</label>
          <select
            v-model="selectedBranchId"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 min-h-[36px] cursor-pointer"
          >
            <option :value="null">All Branches (Hospital Wide)</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Summary KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Active Therapists</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">
          {{ summary.totalTherapists }}
        </div>
        <div class="text-[11px] text-slate-500">
          Delivering Panchakarma &amp; OPD
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Delivered Sessions</div>
        <div class="text-3xl font-bold text-teal-600 dark:text-teal-400">
          {{ summary.totalSessionsDelivered }}
        </div>
        <div class="text-[11px] text-slate-500">
          From {{ summary.totalScheduled }} scheduled visits
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Attendance Rate</div>
        <div class="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
          {{ summary.completionRate }}%
        </div>
        <div class="text-[11px] text-slate-500">
          Session adherence benchmark
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Avg Patient Rating</div>
        <div class="text-3xl font-bold text-amber-500 flex items-center gap-1">
          <span>{{ summary.averageRating }}</span>
          <UIcon name="i-heroicons-star" class="w-6 h-6 fill-current" />
        </div>
        <div class="text-[11px] text-slate-500">
          Across all comfort reviews
        </div>
      </div>
    </div>

    <!-- Performance Ledger Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <span>Therapist Productivity Ledger</span>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-mono">
            {{ therapists.length }} staff
          </span>
        </h3>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Therapist / Staff</th>
              <th class="py-3 px-3.5">Designation</th>
              <th class="py-3 px-3.5 text-center">Sessions Delivered</th>
              <th class="py-3 px-3.5 text-center">Scheduled</th>
              <th class="py-3 px-3.5 text-center">Completion %</th>
              <th class="py-3 px-3.5 text-center">Patient Rating</th>
              <th class="py-3 px-3.5">Recent Feedback / Observations</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="7" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Compiling therapist records...
              </td>
            </tr>
            <tr v-else-if="therapists.length === 0">
              <td colspan="7" class="py-12 text-center text-slate-400">
                No therapist session records found for the selected timeframe.
              </td>
            </tr>
            <tr
              v-else
              v-for="t in therapists"
              :key="t.id"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5">
                <div class="font-bold text-slate-800 dark:text-slate-100">{{ t.name }}</div>
                <div class="text-[11px] text-slate-400">{{ t.email }}</div>
              </td>
              <td class="py-3 px-3.5">
                <span class="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {{ t.role }}
                </span>
              </td>
              <td class="py-3 px-3.5 text-center font-mono font-bold text-teal-700 dark:text-teal-300 text-sm">
                {{ t.sessionsDelivered }}
              </td>
              <td class="py-3 px-3.5 text-center font-mono text-slate-500">
                {{ t.sessionsScheduled }}
              </td>
              <td class="py-3 px-3.5 text-center">
                <div class="flex items-center justify-center gap-1.5">
                  <div class="w-16 bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                    <div
                      class="bg-emerald-500 h-full rounded-full"
                      :style="{ width: `${Math.min(100, t.completionRate)}%` }"
                    ></div>
                  </div>
                  <span class="font-mono font-bold text-[11px]">{{ t.completionRate }}%</span>
                </div>
              </td>
              <td class="py-3 px-3.5 text-center">
                <span v-if="t.ratingCount > 0" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-bold font-mono">
                  <span>{{ t.averageRating }}</span>
                  <UIcon name="i-heroicons-star" class="w-3.5 h-3.5 fill-current" />
                  <span class="text-[10px] text-slate-400 font-normal">({{ t.ratingCount }})</span>
                </span>
                <span v-else class="text-slate-400 text-[11px]">No ratings yet</span>
              </td>
              <td class="py-3 px-3.5 max-w-[280px]">
                <div v-if="t.recentFeedback && t.recentFeedback.length > 0" class="space-y-1">
                  <div
                    v-for="(f, idx) in t.recentFeedback.slice(0, 2)"
                    :key="idx"
                    class="text-[11px] text-slate-600 dark:text-slate-300 italic truncate"
                    :title="f.note"
                  >
                    "{{ f.note }}"
                  </div>
                </div>
                <span v-else class="text-slate-400 text-[11px]">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import { exportToCsv, printCurrentReport, getDateRangePresets } from '~/utils/export-helpers';

const api = useApi();

const loading = ref(false);
const activePreset = ref('today');
const customStart = ref('');
const customEnd = ref('');
const selectedBranchId = ref<number | null>(null);
const branches = ref<any[]>([]);

const presetButtons = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'custom', label: 'Custom Range' },
];

const route = useRoute();
const selectedCategory = ref<'all' | 'therapy' | 'physiotherapy'>(
  route.query.category === 'physiotherapy'
    ? 'physiotherapy'
    : route.query.category === 'therapy'
    ? 'therapy'
    : 'all'
);

const summary = ref({
  totalTherapists: 0,
  totalSessionsDelivered: 0,
  totalScheduled: 0,
  averageRating: 0,
  completionRate: 0,
});

const therapists = ref<any[]>([]);

async function loadBranches() {
  try {
    const res = await api.get('/branches');
    branches.value = Array.isArray(res) ? res : res?.data || [];
  } catch (err) {
    console.error('Failed to load branches:', err);
  }
}

function selectPreset(key: string) {
  activePreset.value = key;
  if (key !== 'custom') {
    const presets = getDateRangePresets() as any;
    if (presets[key]) {
      customStart.value = presets[key].start;
      customEnd.value = presets[key].end;
    }
    loadData();
  }
}

async function loadData() {
  loading.value = true;
  try {
    const query: any = {};
    if (activePreset.value === 'custom') {
      if (customStart.value) query.startDate = customStart.value;
      if (customEnd.value) query.endDate = customEnd.value;
    } else {
      const presets = getDateRangePresets() as any;
      if (presets[activePreset.value]) {
        query.startDate = presets[activePreset.value].start;
        query.endDate = presets[activePreset.value].end;
      }
    }

    if (selectedBranchId.value) {
      query.branchId = selectedBranchId.value;
    }
    if (selectedCategory.value !== 'all') {
      query.category = selectedCategory.value;
    }

    const res: any = await api.get('/reports/business/therapist-performance', { params: query });
    if (res) {
      summary.value = res.summary || {
        totalTherapists: 0,
        totalSessionsDelivered: 0,
        totalScheduled: 0,
        averageRating: 0,
        completionRate: 0,
      };
      therapists.value = res.therapists || [];
    }
  } catch (err) {
    console.error('Failed to load therapist performance report:', err);
  } finally {
    loading.value = false;
  }
}

function downloadCsv() {
  const headers = [
    'Therapist Name',
    'Email',
    'Designation',
    'Sessions Delivered',
    'Sessions Scheduled',
    'Completion Rate (%)',
    'Average Rating',
    'Rating Count',
  ];

  const rows = therapists.value.map((t) => [
    t.name,
    t.email,
    t.role,
    t.sessionsDelivered,
    t.sessionsScheduled,
    t.completionRate,
    t.averageRating,
    t.ratingCount,
  ]);

  exportToCsv(`Samads_Elements_Therapist_Performance_${activePreset.value}.csv`, headers, rows);
}

function printReport() {
  printCurrentReport();
}

onMounted(() => {
  loadBranches();
  selectPreset('this_month');
});
</script>

