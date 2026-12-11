<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12">
    <!-- Header & Camp Controls -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2.5">
          <span>Camp &amp; Event Management</span>
          <span
            v-if="selectedCamp?.isActive"
            class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            ● Active Camp
          </span>
        </h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Leads with source "Camp or Event" automatically register into the Active Camp. Mark attendance on camp day and move interested attendees to Follow-up.
        </p>
      </div>

      <div class="flex items-center flex-wrap gap-2">
        <button
          v-if="canCreateCamp"
          type="button"
          @click="openCreateCampModal"
          class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UIcon name="i-heroicons-plus" class="w-4 h-4" />
          <span>New Camp</span>
        </button>

        <button
          v-if="selectedCamp && canCreateCamp && unlinkedCampLeadsCount > 0"
          type="button"
          @click="openImportModal"
          class="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" />
          <span>Import Existing Camp Leads ({{ unlinkedCampLeadsCount }})</span>
        </button>

        <button
          v-if="selectedCamp && canCreateLead"
          type="button"
          @click="openRegisterLeadModal"
          class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm shadow-teal-600/20 cursor-pointer"
        >
          <UIcon name="i-heroicons-user-plus" class="w-4 h-4" />
          <span>Register Camp Lead</span>
        </button>

        <NuxtLink
          to="/reports/camps"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <UIcon name="i-heroicons-chart-bar" class="w-4 h-4 text-sky-600" />
          <span>Camp Reports</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Camp Selector Bar -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col gap-3 shadow-2xs">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2">
            <label class="text-xs font-semibold uppercase tracking-wider text-slate-400">Year:</label>
            <select
              v-model="selectedYear"
              @change="onYearChange"
              class="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 min-w-[115px]"
            >
              <option v-if="availableYears.length === 0" :value="null">All Years</option>
              <template v-else>
                <option :value="null">All Years</option>
                <option v-for="yr in availableYears" :key="yr" :value="yr">{{ yr }}</option>
              </template>
            </select>
          </div>

          <div class="flex items-center gap-2">
            <label class="text-xs font-semibold uppercase tracking-wider text-slate-400">Select Camp:</label>
            <select
              v-model="selectedCampId"
              @change="fetchRegistrations"
              class="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 min-w-[260px]"
            >
              <option v-if="filteredCamps.length === 0" :value="null">
                {{ camps.length === 0 ? 'No camps created yet' : 'No camps in selected year' }}
              </option>
              <option v-for="c in filteredCamps" :key="c.id" :value="c.id">
                {{ c.name }} ({{ formatDate(c.campDate) }}){{ c.isActive ? ' ★ ACTIVE' : '' }}
              </option>
            </select>
          </div>

          <button
            v-if="selectedCamp && !selectedCamp.isActive && canCreateCamp"
            type="button"
            :disabled="activatingCamp"
            @click="activateSelectedCamp"
            class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold cursor-pointer"
          >
            {{ activatingCamp ? 'Activating...' : 'Set as Active Camp' }}
          </button>
        </div>

        <div v-if="selectedCamp" class="text-xs text-slate-500 flex flex-wrap items-center gap-3">
          <span v-if="selectedCamp.location">📍 {{ selectedCamp.location }}</span>
          <span v-if="selectedCamp.branch?.name">🏥 {{ selectedCamp.branch.name }}</span>
          <span>📅 {{ formatDate(selectedCamp.campDate) }}</span>
        </div>
      </div>

      <div
        v-if="selectedCamp && (selectedCamp.guest || selectedCamp.programs)"
        class="pt-2.5 border-t border-slate-100 dark:border-slate-700/70 flex flex-wrap items-start gap-x-6 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300"
      >
        <div v-if="selectedCamp.guest" class="flex items-center gap-1.5">
          <span class="font-semibold text-slate-400 uppercase text-[10px]">Guest:</span>
          <span class="font-medium">{{ selectedCamp.guest }}</span>
        </div>
        <div v-if="selectedCamp.programs" class="flex items-center gap-1.5">
          <span class="font-semibold text-slate-400 uppercase text-[10px]">Programs:</span>
          <span>{{ selectedCamp.programs }}</span>
        </div>
      </div>
    </div>

    <!-- Empty No Camps State -->
    <div v-if="!loadingCamps && camps.length === 0" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center space-y-3">
      <UIcon name="i-heroicons-megaphone" class="w-10 h-10 text-slate-300 mx-auto" />
      <h3 class="text-base font-semibold text-slate-800 dark:text-slate-200">No Camps Created Yet</h3>
      <p class="text-xs text-slate-500 max-w-md mx-auto">
        Create your first camp and mark it Active. All leads created with Source "Camp or Event" will automatically appear here under each telecaller.
      </p>
      <button
        v-if="canCreateCamp"
        type="button"
        @click="openCreateCampModal"
        class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
      >
        + Create First Camp
      </button>
    </div>

    <template v-else-if="selectedCamp">
      <!-- KPI Summary Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          @click="statusFilter = 'all'"
          :class="['bg-white dark:bg-slate-800 p-4 rounded-2xl border cursor-pointer transition-all shadow-2xs', statusFilter === 'all' ? 'border-teal-400 ring-2 ring-teal-500/20' : 'border-slate-200 dark:border-slate-700']"
        >
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Registered</p>
          <p class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ campStats.total }}</p>
        </div>

        <div
          @click="statusFilter = 'attended'"
          :class="['bg-white dark:bg-slate-800 p-4 rounded-2xl border cursor-pointer transition-all shadow-2xs', statusFilter === 'attended' ? 'border-emerald-400 ring-2 ring-emerald-500/20' : 'border-slate-200 dark:border-slate-700']"
        >
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Attended (Came)</p>
          <p class="text-2xl font-bold text-emerald-600 mt-1">{{ campStats.attended }}</p>
        </div>

        <div
          @click="statusFilter = 'not_attended'"
          :class="['bg-white dark:bg-slate-800 p-4 rounded-2xl border cursor-pointer transition-all shadow-2xs', statusFilter === 'not_attended' ? 'border-rose-400 ring-2 ring-rose-500/20' : 'border-slate-200 dark:border-slate-700']"
        >
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Did Not Attend</p>
          <p class="text-2xl font-bold text-rose-600 mt-1">{{ campStats.notAttended }}</p>
        </div>

        <div
          @click="statusFilter = 'moved_followup'"
          :class="['bg-white dark:bg-slate-800 p-4 rounded-2xl border cursor-pointer transition-all shadow-2xs', statusFilter === 'moved_followup' ? 'border-sky-400 ring-2 ring-sky-500/20' : 'border-slate-200 dark:border-slate-700']"
        >
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Moved to Follow-up</p>
          <p class="text-2xl font-bold text-sky-600 mt-1">{{ campStats.movedToFollowup }}</p>
        </div>
      </div>

      <!-- Filter Tabs & Search -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div class="flex items-center gap-1.5 flex-wrap">
          <button
            v-for="tab in filterTabs"
            :key="tab.key"
            type="button"
            @click="statusFilter = tab.key"
            :class="[
              'px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
              statusFilter === tab.key
                ? 'bg-teal-600 text-white'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            ]"
          >
            {{ tab.label }} ({{ tab.count }})
          </button>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <select
            v-model="telecallerFilter"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium"
          >
            <option :value="null">All Telecallers</option>
            <option v-for="tc in telecallerOptions" :key="tc.id" :value="tc.id">{{ tc.name }}</option>
          </select>

          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search name or mobile..."
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs w-52"
          />
        </div>
      </div>

      <!-- Registrations Table -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
                <th class="py-3 px-4">Patient / Lead</th>
                <th class="py-3 px-3.5">Mobile</th>
                <th class="py-3 px-3.5">Telecaller</th>
                <th class="py-3 px-3.5">Concern / Location</th>
                <th class="py-3 px-3.5">Attendance</th>
                <th class="py-3 px-3.5">Follow-up</th>
                <th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-if="loadingRegs">
                <td colspan="7" class="py-10 text-center text-slate-400">Loading camp registrations...</td>
              </tr>
              <tr v-else-if="filteredRegistrations.length === 0">
                <td colspan="7" class="py-10 text-center text-slate-400">
                  No registrations found in this view.
                </td>
              </tr>
              <tr
                v-else
                v-for="reg in filteredRegistrations"
                :key="reg.id"
                class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50"
              >
                <td class="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">
                  <NuxtLink :to="`/leads/${reg.lead?.id}`" class="hover:text-teal-600 hover:underline">
                    {{ reg.lead?.name }}
                  </NuxtLink>
                </td>
                <td class="py-3 px-3.5 font-mono text-slate-600 dark:text-slate-300">{{ reg.lead?.mobileNorm }}</td>
                <td class="py-3 px-3.5 font-semibold text-violet-600 dark:text-violet-400">
                  {{ reg.telecaller?.name || reg.lead?.owner?.name || 'Unassigned' }}
                </td>
                <td class="py-3 px-3.5 text-slate-500 max-w-[220px] truncate">
                  {{ reg.lead?.concern || reg.lead?.location || '-' }}
                </td>
                <td class="py-3 px-3.5">
                  <span
                    :class="[
                      'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase',
                      reg.attendanceStatus === 'attended'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : reg.attendanceStatus === 'absent'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
                    ]"
                  >
                    {{ reg.attendanceStatus === 'attended' ? 'Attended' : reg.attendanceStatus === 'absent' ? 'Absent' : 'Registered' }}
                  </span>
                </td>
                <td class="py-3 px-3.5">
                  <span
                    v-if="reg.movedToFollowup"
                    class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                  >
                    ✓ In Follow-up
                  </span>
                  <span v-else class="text-slate-400 text-[11px]">Not moved</span>
                </td>
                <td class="py-3 px-4 text-right whitespace-nowrap">
                  <div class="flex items-center justify-end gap-1.5">
                    <button
                      v-if="reg.attendanceStatus !== 'attended'"
                      type="button"
                      :disabled="updatingRegId === reg.id"
                      @click="markAttendance(reg, 'attended')"
                      class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-semibold cursor-pointer"
                    >
                      ✓ Attended
                    </button>
                    <button
                      v-if="reg.attendanceStatus !== 'absent'"
                      type="button"
                      :disabled="updatingRegId === reg.id"
                      @click="markAttendance(reg, 'absent')"
                      class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-semibold cursor-pointer"
                    >
                      ✕ Absent
                    </button>
                    <button
                      v-if="!reg.movedToFollowup"
                      type="button"
                      @click="openFollowupModal(reg)"
                      class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Move to Follow-up →
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- Create Camp Modal -->
    <UModal v-model="showCreateCampModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">Create New Camp</h3>
          <button type="button" @click="showCreateCampModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <form @submit.prevent="submitCreateCamp" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Camp Name *</label>
            <input v-model="campForm.name" type="text" required placeholder="e.g. Nilambur Mega Ayurveda Camp" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="block text-xs font-semibold uppercase text-slate-500">Camp Date *</label>
                <span v-if="derivedCampYear" class="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                  Year: {{ derivedCampYear }}
                </span>
              </div>
              <input v-model="campForm.campDate" type="date" required class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Branch</label>
              <select v-model="campForm.branchId" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
                <option :value="null">All / General</option>
                <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Location / Venue</label>
              <input v-model="campForm.location" type="text" placeholder="e.g. Town Hall, Nilambur" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Guest</label>
              <input v-model="campForm.guest" type="text" placeholder="e.g. Dr. / Chief Guest Name" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Programs in the Camp</label>
            <textarea v-model="campForm.programs" rows="2" placeholder="e.g. Free Pulse Diagnosis, Prakriti Analysis, Spine Screening..." class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"></textarea>
          </div>
          <label class="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input v-model="campForm.isActive" type="checkbox" class="rounded text-teal-600" />
            <span>Set as Active Camp (new Camp/Event leads will auto-register here)</span>
          </label>
          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" @click="showCreateCampModal = false" color="gray" variant="ghost">Cancel</UButton>
            <UButton type="submit" color="primary" :loading="savingCamp">Create Camp</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Register Camp Lead Modal -->
    <UModal v-model="showRegisterLeadModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">Register Camp Lead</h3>
            <p class="text-xs text-slate-500">Creates a lead with source "Camp or Event" under {{ selectedCamp?.name }}.</p>
          </div>
          <button type="button" @click="showRegisterLeadModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <form @submit.prevent="submitRegisterLead" class="space-y-3.5">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Patient Name *</label>
              <input v-model="regLeadForm.name" type="text" required class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Mobile *</label>
              <input v-model="regLeadForm.mobile" type="tel" required placeholder="+91..." class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Department</label>
              <select v-model="regLeadForm.departmentId" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
                <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.labelEn }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Location</label>
              <input v-model="regLeadForm.location" type="text" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Health Concern</label>
            <textarea v-model="regLeadForm.concern" rows="2" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"></textarea>
          </div>
          <div v-if="regLeadError" class="text-xs text-rose-600 font-medium">{{ regLeadError }}</div>
          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" @click="showRegisterLeadModal = false" color="gray" variant="ghost">Cancel</UButton>
            <UButton type="submit" color="primary" :loading="savingRegLead">Register</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Move to Follow-up Modal -->
    <UModal v-model="showFollowupModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">Move to Follow-up</h3>
            <p class="text-xs text-slate-500">Creates a follow-up call task for {{ activeReg?.lead?.name }}.</p>
          </div>
          <button type="button" @click="showFollowupModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <form @submit.prevent="submitMoveToFollowup" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Follow-up Date/Time</label>
            <input v-model="followupForm.dueAt" type="datetime-local" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Call Outcome</label>
            <select v-model="followupForm.outcomeId" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
              <option :value="null">Select Call Outcome (Optional)</option>
              <option v-for="o in callOutcomes" :key="o.id" :value="o.id">{{ o.labelEn }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Treatment Interest / Notes</label>
            <textarea v-model="followupForm.note" rows="3" placeholder="Interested in further treatment..." class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"></textarea>
          </div>
          <div v-if="followupError" class="text-xs text-rose-600 font-medium">{{ followupError }}</div>
          <div class="flex justify-end gap-2 pt-2">
            <button
              type="button"
              @click="showFollowupModal = false"
              class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              :disabled="movingFollowup"
              @click="submitMoveToFollowup"
              class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {{ movingFollowup ? 'Moving...' : 'Move to Follow-up' }}
            </button>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Import Existing Camp Leads Modal -->
    <UModal v-model="showImportModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">Import Existing Camp Leads</h3>
            <p class="text-xs text-slate-500">
              Bring existing leads with Source "Camp or Event" into <strong>{{ selectedCamp?.name }}</strong>.
            </p>
          </div>
          <button type="button" @click="showImportModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <form @submit.prevent="submitImportLeads" class="space-y-3.5">
          <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
            Found <strong>{{ unlinkedCampLeadsCount }}</strong> existing "Camp or Event" lead(s) not yet assigned to any camp.
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Lead Created From (Optional)</label>
              <input v-model="importForm.fromDate" type="date" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Lead Created To (Optional)</label>
              <input v-model="importForm.toDate" type="date" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            </div>
          </div>
          <label class="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input v-model="importForm.onlyUnlinked" type="checkbox" class="rounded text-teal-600" />
            <span>Only import leads not yet assigned to any camp</span>
          </label>
          <div v-if="importResultMsg" class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {{ importResultMsg }}
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" @click="showImportModal = false" color="gray" variant="ghost">Close</UButton>
            <UButton type="submit" color="primary" :loading="importingLeads">Import Leads</UButton>
          </div>
        </form>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { useApi } from '~/composables/useApi';

const authStore = useAuthStore();
const api = useApi();

const loadingCamps = ref(true);
const loadingRegs = ref(false);
const camps = ref<any[]>([]);
const unlinkedCampLeadsCount = ref(0);
const selectedYear = ref<number | null>(null);
const selectedCampId = ref<number | null>(null);
const registrations = ref<any[]>([]);
const branches = ref<any[]>([]);
const departments = ref<any[]>([]);
const callOutcomes = ref<any[]>([]);
const campEventSourceId = ref<number | null>(null);

const statusFilter = ref<'all' | 'attended' | 'not_attended' | 'moved_followup'>('all');
const telecallerFilter = ref<number | null>(null);
const searchQuery = ref('');
const activatingCamp = ref(false);
const updatingRegId = ref<number | null>(null);

const canCreateCamp = computed(() => authStore.hasPermission('lead.create') || authStore.hasPermission('settings.manage'));
const canCreateLead = computed(() => authStore.hasPermission('lead.create'));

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

const selectedCamp = computed(() => camps.value.find((c) => c.id === selectedCampId.value) || null);

const derivedCampYear = computed(() => {
  if (!campForm.value.campDate) return null;
  const yr = new Date(campForm.value.campDate).getFullYear();
  return isNaN(yr) ? null : yr;
});

const campStats = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const list = registrations.value.filter((r) => {
    const tcId = r.telecaller?.id || r.lead?.owner?.id;
    if (telecallerFilter.value && tcId !== telecallerFilter.value) return false;
    if (q) {
      const hay = `${r.lead?.name || ''} ${r.lead?.mobileNorm || ''} ${r.telecaller?.name || ''} ${r.lead?.concern || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  return {
    total: list.length,
    attended: list.filter((r) => r.attendanceStatus === 'attended').length,
    notAttended: list.filter((r) => r.attendanceStatus !== 'attended').length,
    movedToFollowup: list.filter((r) => r.movedToFollowup).length,
  };
});

const filterTabs = computed(() => [
  { key: 'all' as const, label: 'All', count: campStats.value.total },
  { key: 'attended' as const, label: 'Attended', count: campStats.value.attended },
  { key: 'not_attended' as const, label: 'Did Not Attend', count: campStats.value.notAttended },
  { key: 'moved_followup' as const, label: 'Moved to Follow-up', count: campStats.value.movedToFollowup },
]);

const telecallerOptions = computed(() => {
  const map = new Map<number, string>();
  for (const r of registrations.value) {
    const tc = r.telecaller || r.lead?.owner;
    if (tc?.id) map.set(tc.id, tc.name);
  }
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
});

const filteredRegistrations = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return registrations.value.filter((r) => {
    if (statusFilter.value === 'attended' && r.attendanceStatus !== 'attended') return false;
    if (statusFilter.value === 'not_attended' && r.attendanceStatus === 'attended') return false;
    if (statusFilter.value === 'moved_followup' && !r.movedToFollowup) return false;
    const tcId = r.telecaller?.id || r.lead?.owner?.id;
    if (telecallerFilter.value && tcId !== telecallerFilter.value) return false;
    if (q) {
      const hay = `${r.lead?.name || ''} ${r.lead?.mobileNorm || ''} ${r.telecaller?.name || ''} ${r.lead?.concern || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

function formatDate(d: string) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

async function fetchCamps() {
  loadingCamps.value = true;
  try {
    const res = await api.get('/camps');
    camps.value = res.camps || [];
    unlinkedCampLeadsCount.value = res.unlinkedCampLeadsCount || 0;
    if (!selectedCampId.value && camps.value.length > 0) {
      const active = camps.value.find((c) => c.isActive) || camps.value[0];
      if (!selectedYear.value && active.campDate) {
        const yr = new Date(active.campDate).getFullYear();
        if (!isNaN(yr)) selectedYear.value = yr;
      }
      selectedCampId.value = active.id;
    }
    if (selectedCampId.value) {
      await fetchRegistrations();
    }
  } finally {
    loadingCamps.value = false;
  }
}

async function onYearChange() {
  const list = filteredCamps.value;
  if (list.length === 0) {
    selectedCampId.value = null;
    registrations.value = [];
    return;
  }
  const activeInYear = list.find((c) => c.isActive) || list[0];
  selectedCampId.value = activeInYear.id;
  await fetchRegistrations();
}

async function fetchRegistrations() {
  if (!selectedCampId.value) return;
  loadingRegs.value = true;
  try {
    const res = await api.get(`/camps/${selectedCampId.value}/registrations`);
    registrations.value = res.registrations || [];
  } finally {
    loadingRegs.value = false;
  }
}

async function fetchLookups() {
  try {
    const [bRes, dRes, sRes, oRes] = await Promise.all([
      api.get('/branches').catch(() => ({ branches: [] })),
      api.get('/picklists/departments').catch(() => []),
      api.get('/picklists/sources').catch(() => []),
      api.get('/picklists/call-outcomes?scope=treatment').catch(() => []),
    ]);
    branches.value = bRes.branches || (Array.isArray(bRes) ? bRes : []);
    departments.value = Array.isArray(dRes) ? dRes : dRes?.data || [];
    const outcomes = Array.isArray(oRes) ? oRes : oRes?.data || [];
    callOutcomes.value = outcomes.filter((o: any) => o.isActive !== false);
    const sources = Array.isArray(sRes) ? sRes : sRes?.data || [];
    const campSrc = sources.find((s: any) => s.code === 'CAMP_EVENT' || (s.labelEn || '').toLowerCase().includes('camp'));
    if (campSrc) campEventSourceId.value = campSrc.id;
  } catch {
    // ignore
  }
}

// Create Camp
const showCreateCampModal = ref(false);
const savingCamp = ref(false);
const campForm = ref({
  name: '',
  campDate: new Date().toISOString().slice(0, 10),
  location: '',
  guest: '',
  programs: '',
  branchId: null as number | null,
  isActive: true,
});

function openCreateCampModal() {
  campForm.value = {
    name: '',
    campDate: new Date().toISOString().slice(0, 10),
    location: '',
    guest: '',
    programs: '',
    branchId: branches.value[0]?.id ?? null,
    isActive: true,
  };
  showCreateCampModal.value = true;
}

async function submitCreateCamp() {
  savingCamp.value = true;
  try {
    const created = await api.post('/camps', campForm.value);
    showCreateCampModal.value = false;
    await fetchCamps();
    if (created?.id) {
      if (created.campDate) {
        const yr = new Date(created.campDate).getFullYear();
        if (!isNaN(yr)) selectedYear.value = yr;
      }
      selectedCampId.value = created.id;
      await fetchRegistrations();
    }
  } finally {
    savingCamp.value = false;
  }
}

async function activateSelectedCamp() {
  if (!selectedCamp.value) return;
  activatingCamp.value = true;
  try {
    await api.post(`/camps/${selectedCamp.value.id}/activate`, {});
    await fetchCamps();
  } finally {
    activatingCamp.value = false;
  }
}

// Register Camp Lead
const showRegisterLeadModal = ref(false);
const savingRegLead = ref(false);
const regLeadError = ref('');
const regLeadForm = ref({
  name: '',
  mobile: '',
  departmentId: null as number | null,
  location: '',
  concern: '',
});

function openRegisterLeadModal() {
  regLeadError.value = '';
  regLeadForm.value = {
    name: '',
    mobile: '',
    departmentId: departments.value[0]?.id ?? 1,
    location: selectedCamp.value?.location || '',
    concern: '',
  };
  showRegisterLeadModal.value = true;
}

async function submitRegisterLead() {
  if (!selectedCamp.value) return;
  savingRegLead.value = true;
  regLeadError.value = '';
  try {
    const createdLead = await api.post('/leads', {
      name: regLeadForm.value.name,
      mobile: regLeadForm.value.mobile,
      departmentId: regLeadForm.value.departmentId || 1,
      sourceId: campEventSourceId.value || 7,
      branchId: selectedCamp.value.branchId || branches.value[0]?.id || 1,
      location: regLeadForm.value.location || undefined,
      concern: regLeadForm.value.concern || '',
    });
    if (createdLead?.id) {
      await api.post(`/camps/${selectedCamp.value.id}/registrations`, { leadId: createdLead.id });
    }
    showRegisterLeadModal.value = false;
    await fetchRegistrations();
  } catch (err: any) {
    regLeadError.value = err?.data?.error?.message || err?.message || 'Failed to register camp lead';
  } finally {
    savingRegLead.value = false;
  }
}

// Attendance
async function markAttendance(reg: any, status: 'attended' | 'absent') {
  updatingRegId.value = reg.id;
  try {
    await api.patch(`/camps/registrations/${reg.id}/attendance`, { attendanceStatus: status });
    reg.attendanceStatus = status;
  } finally {
    updatingRegId.value = null;
  }
}

// Move to Follow-up
const showFollowupModal = ref(false);
const movingFollowup = ref(false);
const followupError = ref('');
const activeReg = ref<any>(null);
const followupForm = ref({
  dueAt: '',
  outcomeId: null as number | null,
  note: '',
});

function openFollowupModal(reg: any) {
  activeReg.value = reg;
  followupError.value = '';
  const d = new Date(Date.now() + 60 * 60 * 1000);
  const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  followupForm.value = {
    dueAt: localIso,
    outcomeId: null,
    note: '',
  };
  showFollowupModal.value = true;
}

async function submitMoveToFollowup() {
  if (!activeReg.value) return;
  movingFollowup.value = true;
  followupError.value = '';
  try {
    await api.post(`/camps/registrations/${activeReg.value.id}/move-to-followup`, {
      dueAt: followupForm.value.dueAt ? new Date(followupForm.value.dueAt).toISOString() : undefined,
      outcomeId: followupForm.value.outcomeId || null,
      note: followupForm.value.note,
    });
    activeReg.value.movedToFollowup = true;
    showFollowupModal.value = false;
  } catch (err: any) {
    followupError.value = err?.data?.error?.message || err?.message || 'Failed to move attendee to follow-up';
  } finally {
    movingFollowup.value = false;
  }
}

// Import Existing Camp Leads
const showImportModal = ref(false);
const importingLeads = ref(false);
const importResultMsg = ref('');
const importForm = ref({
  fromDate: '',
  toDate: '',
  onlyUnlinked: true,
});

function openImportModal() {
  importResultMsg.value = '';
  importForm.value = { fromDate: '', toDate: '', onlyUnlinked: true };
  showImportModal.value = true;
}

async function submitImportLeads() {
  if (!selectedCamp.value) return;
  importingLeads.value = true;
  importResultMsg.value = '';
  try {
    const res = await api.post(`/camps/${selectedCamp.value.id}/import-leads`, {
      onlyUnlinked: importForm.value.onlyUnlinked,
      fromDate: importForm.value.fromDate || undefined,
      toDate: importForm.value.toDate || undefined,
    });
    importResultMsg.value = `Imported ${res.importedCount || 0} lead(s) into ${selectedCamp.value.name}.`;
    await fetchCamps();
    await fetchRegistrations();
  } finally {
    importingLeads.value = false;
  }
}

onMounted(async () => {
  await fetchLookups();
  await fetchCamps();
});
</script>

