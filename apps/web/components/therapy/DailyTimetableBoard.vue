<template>
  <div :class="embedded ? 'space-y-5' : 'space-y-6 max-w-7xl mx-auto pb-16'">
    <!-- Header (hidden on print) -->
    <div v-if="!embedded" class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
          <span class="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-md shadow-teal-500/20">
            <UIcon name="i-heroicons-calendar-days" class="w-4 h-4" />
          </span>
          <span>Daily Therapist &amp; Physiotherapist Timetable</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Unified morning schedule for IPD courses and OPD sessions — zero overlap between Therapy &amp; Physiotherapy.
        </p>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <NuxtLink
          to="/admin?tab=therapists"
          class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 shadow-sm"
        >
          <UIcon name="i-heroicons-user-group" class="w-4 h-4 text-teal-600" />
          <span>Manage Therapists</span>
        </NuxtLink>
        <button
          type="button"
          @click="printTimetable"
          class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          <span>Print / PDF Morning Sheet</span>
        </button>
      </div>
    </div>
    <div v-else class="flex items-center justify-between gap-3 flex-wrap print:hidden">
      <p class="text-xs text-slate-500 dark:text-slate-400">
        Unified morning schedule for IPD courses and OPD sessions — zero overlap between Therapy &amp; Physiotherapy.
      </p>
      <div class="flex items-center gap-2 flex-wrap">
        <NuxtLink
          to="/admin?tab=therapists"
          class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xs"
        >
          <UIcon name="i-heroicons-user-group" class="w-4 h-4 text-teal-600" />
          <span>Manage Therapists</span>
        </NuxtLink>
        <button
          type="button"
          @click="printTimetable"
          class="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          <span>Print / PDF Morning Sheet</span>
        </button>
      </div>
    </div>

    <!-- Print-only Header -->
    <div class="hidden print:block border-b border-slate-300 pb-3 mb-4">
      <h1 class="text-xl font-bold text-slate-900">
        Daily Therapist &amp; Physiotherapist Timetable — {{ filters.date }}
      </h1>
      <p class="text-xs text-slate-600">
        Department: {{ filters.category === 'all' ? 'All (Therapy & Physiotherapy)' : filters.category }}
      </p>
    </div>

    <!-- Filter Bar (hidden on print) -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 print:hidden">
      <div class="flex flex-wrap items-center gap-3">
        <div>
          <label class="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Date</label>
          <input
            v-model="filters.date"
            type="date"
            @change="loadTimetable"
            class="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
        </div>

        <div>
          <label class="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Department</label>
          <select
            v-model="filters.category"
            @change="loadTimetable"
            class="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="all">All (Therapy &amp; Physio)</option>
            <option value="therapy">Therapy</option>
            <option value="physiotherapy">Physiotherapy</option>
          </select>
        </div>

        <div>
          <label class="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Branch</label>
          <select
            v-model="filters.branchId"
            @change="loadTimetable"
            class="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option :value="null">All Branches</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>
        </div>
      </div>

      <div class="flex items-center gap-4 text-xs text-slate-500">
        <span><strong class="text-slate-900 dark:text-white">{{ entries.length }}</strong> total sessions</span>
        <span><strong class="text-amber-600">{{ unassignedEntries.length }}</strong> unassigned</span>
      </div>
    </div>

    <!-- Unassigned Queue -->
    <div
      v-if="unassignedEntries.length > 0"
      class="bg-amber-50/70 dark:bg-amber-950/20 rounded-2xl border border-amber-200 dark:border-amber-800 p-4 space-y-3"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <UIcon name="i-heroicons-exclamation-triangle" class="w-4 h-4 text-amber-600" />
          <span>Unassigned Sessions ({{ unassignedEntries.length }}) — Allocate Therapist</span>
        </h2>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div
          v-for="item in unassignedEntries"
          :key="item.uid"
          class="bg-white dark:bg-slate-800 rounded-xl border border-amber-200 dark:border-slate-700 p-3 space-y-2 shadow-2xs"
        >
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-slate-900 dark:text-white">{{ item.startTime }} – {{ item.endTime }}</span>
            <span
              class="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase"
              :class="item.category === 'physiotherapy' ? 'bg-indigo-100 text-indigo-700' : 'bg-teal-100 text-teal-700'"
            >
              {{ item.category === 'physiotherapy' ? 'Physio' : 'Therapy' }}
            </span>
          </div>
          <div class="text-sm font-bold text-slate-900 dark:text-white">
            {{ item.patientName }}
            <span class="text-[11px] font-normal text-slate-400">({{ item.patientCode }})</span>
          </div>
          <div class="text-xs text-slate-600 dark:text-slate-300">
            {{ item.therapyName }}
            <span v-if="item.setting === 'inpatient'" class="ml-1 px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[10px] font-semibold">IPD</span>
          </div>
          <div class="pt-1 flex justify-end print:hidden">
            <button
              type="button"
              @click="openAssignModal(item)"
              class="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
            >
              Allocate Therapist
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading / Empty -->
    <div v-if="loading" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center text-sm text-slate-400">
      Loading daily timetable...
    </div>
    <div v-else-if="therapistGroups.length === 0 && unassignedEntries.length === 0" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center text-sm text-slate-400">
      No therapy or physiotherapy sessions scheduled for {{ filters.date }}.
    </div>

    <!-- Therapist Columns / Cards -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-5 print:grid-cols-1">
      <div
        v-for="group in therapistGroups"
        :key="group.therapistId"
        class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden break-inside-avoid"
      >
        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">{{ group.therapistName }}</h3>
            <p class="text-[11px] text-slate-400">{{ group.items.length }} scheduled slot(s)</p>
          </div>
        </div>

        <div class="divide-y divide-slate-100 dark:divide-slate-700/60">
          <div v-for="item in group.items" :key="item.uid" class="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div class="space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-md text-xs font-mono font-bold',
                    item.startTime === 'TBD'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100',
                  ]"
                >
                  {{ item.startTime === 'TBD' ? 'Time TBD' : `${item.startTime} – ${item.endTime}` }}
                </span>
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase"
                  :class="item.category === 'physiotherapy' ? 'bg-indigo-100 text-indigo-700' : 'bg-teal-100 text-teal-700'"
                >
                  {{ item.category === 'physiotherapy' ? 'Physio' : 'Therapy' }}
                </span>
                <span
                  v-if="item.setting === 'inpatient'"
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-700"
                >
                  IPD
                </span>
                <span
                  v-if="item.isSwitched"
                  :title="item.switchReason || 'Switched mid-treatment'"
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800"
                >
                  Switched
                </span>
              </div>

              <div class="text-sm font-bold text-slate-900 dark:text-white">
                {{ item.patientName }}
                <span class="text-xs font-normal text-slate-400">({{ item.patientCode }})</span>
              </div>
              <div class="text-xs text-slate-600 dark:text-slate-300">
                {{ item.therapyName }}
                <span v-if="item.roomLabel" class="text-slate-400"> • {{ item.roomLabel }}</span>
                <span class="ml-2 capitalize font-semibold text-slate-500">[{{ item.status.replace('_', ' ') }}]</span>
              </div>
            </div>

            <div class="flex items-center gap-1.5 flex-wrap print:hidden">
              <button
                type="button"
                @click="openAssignModal(item)"
                class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                Reassign
              </button>
              <button
                v-if="item.source === 'course'"
                type="button"
                @click="openSwitchModal(item)"
                class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer"
              >
                Switch Therapy
              </button>
              <button
                v-if="item.source === 'course'"
                type="button"
                @click="openRescheduleModal(item)"
                class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-sky-50 hover:bg-sky-100 text-sky-700 cursor-pointer"
              >
                {{ item.startTime === 'TBD' ? 'Assign Time' : 'Change Time' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Allocate / Reassign Therapist Modal -->
    <UModal v-model="showAssignModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-bold text-slate-900 dark:text-white">Allocate Therapist — {{ activeEntry?.patientName }}</h2>
          <button @click="showAssignModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div class="space-y-3 text-xs">
          <div v-if="activeEntry?.source === 'on_demand'">
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Therapist / Physiotherapist</label>
            <select v-model="assignForm.therapistId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null">Unassigned</option>
              <option v-for="u in staffList" :key="u.id" :value="u.id">{{ u.name }}</option>
            </select>
          </div>
          <div v-else>
            <div class="flex items-center justify-between mb-1">
              <label class="block font-semibold text-slate-600 dark:text-slate-300">Therapists / Physiotherapists (select 1 or more)</label>
              <button
                v-if="assignForm.therapistIds.length > 0"
                type="button"
                @click="assignForm.therapistIds = []"
                class="text-[11px] font-semibold text-rose-500 hover:underline"
              >
                Clear (Unassign)
              </button>
            </div>
            <div class="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              <label
                v-for="u in staffList"
                :key="u.id"
                class="flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-slate-100/70 dark:hover:bg-slate-800/70 text-sm"
              >
                <input
                  type="checkbox"
                  :value="u.id"
                  v-model="assignForm.therapistIds"
                  class="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span class="text-slate-800 dark:text-slate-100">{{ u.name }}</span>
              </label>
              <div v-if="staffList.length === 0" class="px-3 py-3 text-xs text-slate-400 text-center">No staff available</div>
            </div>
          </div>
          <div v-if="activeEntry?.source === 'course'">
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Apply To</label>
            <select v-model="assignForm.applyTo" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="single">This session only ({{ filters.date }})</option>
              <option value="future">This &amp; all remaining future sessions</option>
            </select>
          </div>
        </div>
        <p v-if="modalError" class="text-xs font-semibold text-rose-600">{{ modalError }}</p>
        <div class="flex justify-end gap-2">
          <button @click="showAssignModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button :disabled="saving" @click="submitAssign" class="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold disabled:opacity-50">
            {{ saving ? 'Saving...' : 'Save Allocation' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Switch Therapy Mid-Course Modal -->
    <UModal v-model="showSwitchModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-bold text-slate-900 dark:text-white">Switch Therapy — {{ activeEntry?.patientName }}</h2>
          <button @click="showSwitchModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">New Therapy / Physiotherapy *</label>
            <select v-model="switchForm.therapyId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option v-for="th in allCatalog" :key="th.id" :value="th.id">
                {{ th.labelEn }} ({{ th.category === 'physiotherapy' ? 'Physiotherapy' : 'Therapy' }})
              </option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Apply Change To</label>
            <select v-model="switchForm.applyTo" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="future">This &amp; all remaining future sessions (keeps past days intact)</option>
              <option value="single">This session only</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Clinical Reason *</label>
            <input v-model="switchForm.reason" type="text" placeholder="e.g. Patient condition improved / advised Shirodhara" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>
        <p v-if="modalError" class="text-xs font-semibold text-rose-600">{{ modalError }}</p>
        <div class="flex justify-end gap-2">
          <button @click="showSwitchModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button :disabled="saving" @click="submitSwitch" class="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold disabled:opacity-50">
            {{ saving ? 'Saving...' : 'Switch Therapy' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Reschedule Time Modal -->
    <UModal v-model="showRescheduleModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-bold text-slate-900 dark:text-white">Change Slot Time — {{ activeEntry?.patientName }}</h2>
          <button @click="showRescheduleModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Date</label>
            <input v-model="rescheduleForm.newDate" type="date" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Start Time</label>
              <input v-model="rescheduleForm.windowStart" type="time" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">End Time</label>
              <input v-model="rescheduleForm.windowEnd" type="time" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Reason</label>
            <input v-model="rescheduleForm.reason" type="text" placeholder="Avoid overlap / patient request" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>
        <p v-if="modalError" class="text-xs font-semibold text-rose-600">{{ modalError }}</p>
        <div class="flex justify-end gap-2">
          <button @click="showRescheduleModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
          <button :disabled="saving" @click="submitReschedule" class="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold disabled:opacity-50">
            {{ saving ? 'Saving...' : 'Update Time' }}
          </button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';

const props = withDefaults(
  defineProps<{
    embedded?: boolean;
    defaultCategory?: 'all' | 'therapy' | 'physiotherapy';
  }>(),
  { embedded: false, defaultCategory: 'all' }
);

const api = useApi();

const loading = ref(false);
const saving = ref(false);
const modalError = ref('');
const entries = ref<any[]>([]);
const staffList = ref<any[]>([]);
const branches = ref<any[]>([]);
const allCatalog = ref<any[]>([]);

const filters = reactive({
  date: formatLocalDateYMD(),
  category: props.defaultCategory as 'all' | 'therapy' | 'physiotherapy',
  branchId: null as number | null,
});

const unassignedEntries = computed(() =>
  entries.value.filter((e) => !e.therapistId && (!Array.isArray(e.therapistIds) || e.therapistIds.length === 0))
);

const therapistGroups = computed(() => {
  const map = new Map<number, { therapistId: number; therapistName: string; items: any[] }>();
  for (const e of entries.value) {
    const assigned: Array<{ id: number; name: string }> =
      Array.isArray(e.therapists) && e.therapists.length > 0
        ? e.therapists
        : e.therapistId
          ? [{ id: e.therapistId, name: e.therapistName || `Therapist #${e.therapistId}` }]
          : [];
    for (const t of assigned) {
      if (!map.has(t.id)) {
        map.set(t.id, {
          therapistId: t.id,
          therapistName: t.name || `Therapist #${t.id}`,
          items: [],
        });
      }
      map.get(t.id)!.items.push(e);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.therapistName.localeCompare(b.therapistName));
});

const activeEntry = ref<any>(null);
const showAssignModal = ref(false);
const assignForm = reactive({
  therapistId: null as number | null,
  therapistIds: [] as number[],
  applyTo: 'single' as 'single' | 'future',
});

const showSwitchModal = ref(false);
const switchForm = reactive({ therapyId: null as number | null, applyTo: 'future' as 'single' | 'future', reason: '' });

const showRescheduleModal = ref(false);
const rescheduleForm = reactive({ newDate: '', windowStart: '07:00', windowEnd: '08:00', reason: '' });

async function loadTimetable() {
  loading.value = true;
  try {
    const params: any = { date: filters.date };
    if (filters.category !== 'all') params.category = filters.category;
    if (filters.branchId) params.branchId = filters.branchId;
    const res = await api.get('/therapy/timetable', { params });
    entries.value = res?.entries || [];
    staffList.value = res?.staff || [];
  } catch (err) {
    console.error('Failed to load timetable:', err);
  } finally {
    loading.value = false;
  }
}

async function loadMeta() {
  try {
    const [bRes, cRes, tRes] = await Promise.all([
      api.get('/branches'),
      api.get('/therapy/catalog'),
      api.get('/therapists?activeOnly=true').catch(() => ({ data: [] })),
    ]);
    branches.value = Array.isArray(bRes) ? bRes : bRes?.data || [];
    allCatalog.value = cRes?.data || [];
    const thList = tRes?.data || [];
    if (thList.length > 0 && staffList.value.length === 0) {
      staffList.value = thList;
    }
  } catch (err) {
    console.error('Failed to load metadata:', err);
  }
}

function openAssignModal(item: any) {
  activeEntry.value = item;
  modalError.value = '';
  assignForm.therapistId = item.therapistId || null;
  assignForm.therapistIds =
    Array.isArray(item.therapistIds) && item.therapistIds.length > 0
      ? [...item.therapistIds]
      : item.therapistId
        ? [item.therapistId]
        : [];
  assignForm.applyTo = 'single';
  showAssignModal.value = true;
}

async function submitAssign() {
  if (!activeEntry.value) return;
  saving.value = true;
  modalError.value = '';
  try {
    if (activeEntry.value.source === 'on_demand') {
      await api.patch(`/therapy/sessions/${activeEntry.value.id}/status`, {
        therapistId: assignForm.therapistId,
      });
    } else {
      await api.patch(`/visits/${activeEntry.value.id}/assign-therapist`, {
        therapistId: assignForm.therapistIds[0] ?? null,
        therapistIds: assignForm.therapistIds,
        applyTo: assignForm.applyTo,
      });
    }
    showAssignModal.value = false;
    await loadTimetable();
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Time conflict or allocation failed';
  } finally {
    saving.value = false;
  }
}

function openSwitchModal(item: any) {
  activeEntry.value = item;
  modalError.value = '';
  switchForm.therapyId = item.therapyId || allCatalog.value[0]?.id || null;
  switchForm.applyTo = 'future';
  switchForm.reason = '';
  showSwitchModal.value = true;
}

async function submitSwitch() {
  if (!activeEntry.value || !switchForm.therapyId || !switchForm.reason.trim()) {
    modalError.value = 'Please select a therapy and enter a clinical reason.';
    return;
  }
  saving.value = true;
  modalError.value = '';
  try {
    await api.patch(`/visits/${activeEntry.value.id}/switch-therapy`, {
      therapyId: switchForm.therapyId,
      applyTo: switchForm.applyTo,
      reason: switchForm.reason.trim(),
    });
    showSwitchModal.value = false;
    await loadTimetable();
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Failed to switch therapy';
  } finally {
    saving.value = false;
  }
}

function openRescheduleModal(item: any) {
  activeEntry.value = item;
  modalError.value = '';
  rescheduleForm.newDate = filters.date;
  rescheduleForm.windowStart = !item.startTime || item.startTime === 'TBD' ? '07:00' : item.startTime;
  rescheduleForm.windowEnd = !item.endTime || item.endTime === 'TBD' ? '08:00' : item.endTime;
  rescheduleForm.reason = '';
  showRescheduleModal.value = true;
}

async function submitReschedule() {
  if (!activeEntry.value || !rescheduleForm.newDate) return;
  saving.value = true;
  modalError.value = '';
  try {
    await api.post(`/visits/${activeEntry.value.id}/reschedule`, {
      newDate: rescheduleForm.newDate,
      windowStart: rescheduleForm.windowStart,
      windowEnd: rescheduleForm.windowEnd,
      reason: rescheduleForm.reason || 'Timetable slot adjusted',
    });
    showRescheduleModal.value = false;
    await loadTimetable();
  } catch (err: any) {
    modalError.value = err?.data?.error?.message || err?.message || 'Time conflict or reschedule failed';
  } finally {
    saving.value = false;
  }
}

function printTimetable() {
  window.print();
}

onMounted(async () => {
  await Promise.all([loadMeta(), loadTimetable()]);
});
</script>

