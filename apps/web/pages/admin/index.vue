<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div class="flex items-center gap-3">
        <button
          v-if="activeTab !== null"
          type="button"
          @click="closeTab"
          class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
        >
          <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
          <span>Settings</span>
        </button>
        <h1 class="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          {{ activeTab ? (currentTabMeta?.label || t('nav.settings')) : t('nav.settings') }}
        </h1>
      </div>

      <!-- Quick Action Buttons -->
      <div class="flex items-center space-x-2">
        <button
          v-if="activeTab === 'users' && canManageUsers"
          @click="openCreateUserModal"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add New User
        </button>
        <button
          v-if="activeTab === 'roles' && canManageRoles"
          @click="openCreateRoleModal"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add New Role
        </button>
        <button
          v-if="activeTab === 'therapists' && canManageTherapists"
          @click="openCreateTherapistModal"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add New Therapist
        </button>
        <button
          v-if="activeTab === 'doctors' && canManageDoctors"
          @click="openCreateDoctorModal"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add New Doctor
        </button>
        <button
          v-if="activeTab === 'branches' && canManageBranches"
          @click="openCreateBranchModal"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add New Branch
        </button>
        <button
          v-if="activeTab === 'settings' && canManageSettings"
          @click="saveSettings"
          :disabled="savingSettings"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition-all shadow-emerald-600/20 active:scale-95 disabled:opacity-50"
        >
          {{ savingSettings ? 'Saving...' : 'Save Settings' }}
        </button>
        <button
          v-if="activeTab === 'couriers' && canManageCouriers"
          @click="openCreateCourierModal"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add Courier Partner
        </button>
        <button
          v-if="activeTab === 'expense_headers' && canManageExpenseHeaders"
          @click="openCreateExpenseHeader"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add Expense Header
        </button>
        <button
          v-if="activeTab === 'therapy_catalog' && canManageTherapyCatalog"
          @click="openCreateTherapy"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add Therapy
        </button>
        <button
          v-if="activeTab === 'treatment_packages' && canManagePackages"
          @click="openCreatePackage"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add Package
        </button>
        <button
          v-if="activeTab === 'lab_tests' && canManageLabTests"
          @click="openCreateLabTest"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95"
        >
          + Add Lab Test
        </button>
        <button
          v-if="activeTab === 'backups' && canManageBackups"
          @click="triggerBackup"
          :disabled="creatingBackup"
          class="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-all shadow-teal-600/20 active:scale-95 disabled:opacity-50"
        >
          <UIcon v-if="creatingBackup" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin mr-1.5" />
          <UIcon v-else name="i-heroicons-circle-stack" class="w-4 h-4 mr-1.5" />
          {{ creatingBackup ? 'Creating Snapshot...' : 'Create Backup Now' }}
        </button>
      </div>
    </div>

    <!-- Settings Cards Overview (when no section is selected) -->
    <div v-if="activeTab === null" class="space-y-8">
      <div v-for="group in settingsCardGroups" :key="group.title" class="space-y-3">
        <h2 class="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
          {{ group.title }}
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            v-for="card in group.items"
            :key="card.id"
            type="button"
            @click="switchTab(card.id)"
            class="group text-left bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-2xs hover:shadow-md hover:border-teal-300 dark:hover:border-teal-700 transition-all cursor-pointer flex items-start gap-4"
          >
            <div class="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 group-hover:bg-teal-600 group-hover:text-white transition-colors">
              <UIcon :name="card.icon" class="w-5 h-5" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300 truncate">
                  {{ card.label }}
                </h3>
                <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-slate-300 group-hover:text-teal-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                {{ card.description }}
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- TAB 1: USERS DIRECTORY -->
    <div v-if="activeTab === 'users' && canManageUsers" class="space-y-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="flex items-center gap-3 flex-wrap flex-1">
            <input
              v-model="userSearch"
              type="text"
              placeholder="Filter users by name or email..."
              class="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm max-w-sm w-full focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                @click="userRoleFilter = 'all'"
                :class="['px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors', userRoleFilter === 'all' ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200']"
              >
                All Staff
              </button>
              <button
                type="button"
                @click="userRoleFilter = 'therapists'"
                :class="['px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1', userRoleFilter === 'therapists' ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200']"
              >
                <span>Therapists</span>
                <span class="text-[10px] opacity-80">({{ therapistOnlyUsers.length }})</span>
              </button>
              <button
                type="button"
                @click="userRoleFilter = 'physiotherapists'"
                :class="['px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1', userRoleFilter === 'physiotherapists' ? 'bg-violet-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200']"
              >
                <span>Physiotherapists</span>
                <span class="text-[10px] opacity-80">({{ physiotherapistUsers.length }})</span>
              </button>
              <button
                type="button"
                @click="userRoleFilter = 'doctors'"
                :class="['px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors', userRoleFilter === 'doctors' ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200']"
              >
                Doctors
              </button>
              <button
                type="button"
                @click="userRoleFilter = 'telecallers'"
                :class="['px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors', userRoleFilter === 'telecallers' ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200']"
              >
                Telecallers
              </button>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <button
              v-if="userRoleFilter === 'therapists' || userRoleFilter === 'physiotherapists'"
              type="button"
              @click="therapistCategoryFilter = userRoleFilter === 'physiotherapists' ? 'physiotherapist' : 'therapist'; switchTab('therapists')"
              class="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Open Dedicated {{ userRoleFilter === 'physiotherapists' ? 'Physiotherapists' : 'Therapists' }} Tab →</span>
            </button>
            <span class="text-xs text-slate-500 font-medium">{{ filteredUsers.length }} users shown</span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold">
                <th class="py-3.5 px-4">Name & Email</th>
                <th class="py-3.5 px-4">Role</th>
                <th class="py-3.5 px-4">Teams</th>
                <th class="py-3.5 px-4">Branch</th>
                <th class="py-3.5 px-4">Status</th>
                <th class="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
              <tr v-for="u in filteredUsers" :key="u.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/40 transition-colors">
                <td class="py-3.5 px-4">
                  <div class="font-semibold text-slate-900 dark:text-slate-100">{{ u.name }}</div>
                  <div class="text-xs text-slate-500">{{ u.email }} • {{ u.mobile }}</div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                    {{ u.role?.name || u.role?.code }}
                  </span>
                </td>
                <td class="py-3.5 px-4">
                  <div class="flex flex-wrap gap-1">
                    <span
                      v-for="t in u.teams"
                      :key="t.id"
                      class="inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                    >
                      {{ t.name }}
                    </span>
                    <span v-if="!u.teams || u.teams.length === 0" class="text-xs text-slate-400">—</span>
                  </div>
                </td>
                <td class="py-3.5 px-4 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span v-for="b in u.branches" :key="b.id">{{ b.code }}</span>
                </td>
                <td class="py-3.5 px-4">
                  <span
                    :class="[
                      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold',
                      u.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
                    ]"
                  >
                    ● {{ u.status }}
                  </span>
                </td>
                <td class="py-3.5 px-4 text-right">
                  <div class="flex items-center justify-end gap-1.5">
                    <!-- Edit User Button -->
                    <button
                      type="button"
                      @click="openEditUserModal(u)"
                      class="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/50 transition-colors"
                      title="Edit User"
                    >
                      <UIcon name="i-heroicons-pencil-square" class="w-4 h-4" />
                    </button>

                    <!-- Deactivate / Reactivate Button -->
                    <button
                      v-if="u.status === 'active'"
                      type="button"
                      :disabled="isSoleManagingDirector(u)"
                      @click="initiateDeactivation(u)"
                      :class="[
                        'p-1.5 rounded-lg transition-colors',
                        isSoleManagingDirector(u)
                          ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                          : 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                      ]"
                      :title="isSoleManagingDirector(u) ? 'Required: Organization must retain at least one active Managing Director' : 'Deactivate with Reassignment'"
                    >
                      <UIcon name="i-heroicons-pause-circle" class="w-4 h-4" />
                    </button>
                    <button
                      v-else
                      type="button"
                      @click="reactivateUser(u)"
                      class="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
                      title="Reactivate User"
                    >
                      <UIcon name="i-heroicons-play-circle" class="w-4 h-4" />
                    </button>

                    <!-- Soft Delete Button -->
                    <button
                      type="button"
                      :disabled="isSoleManagingDirector(u)"
                      @click="initiateSoftDelete(u)"
                      :class="[
                        'p-1.5 rounded-lg transition-colors',
                        isSoleManagingDirector(u)
                          ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                          : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50'
                      ]"
                      :title="isSoleManagingDirector(u) ? 'Required: Organization must retain at least one active Managing Director' : 'Soft Delete User'"
                    >
                      <UIcon name="i-heroicons-trash" class="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB: THERAPISTS DIRECTORY -->
    <div v-if="activeTab === 'therapists' && canManageTherapists" class="space-y-4">
      <!-- KPI Metrics & Direct Link to Performance Ledger Banner -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Therapists</div>
          <div class="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{{ therapistUsers.length }}</div>
          <div class="text-[10px] text-slate-500 mt-0.5">Therapy &amp; Panchakarma Staff</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Active Status</div>
          <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {{ therapistUsers.filter((t: any) => t.status === 'active').length }} Active
          </div>
          <div class="text-[10px] text-slate-500 mt-0.5">Available for session allocation</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Branches Covered</div>
          <div class="text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1">
            {{ branches.length }} Branches
          </div>
          <div class="text-[10px] text-slate-500 mt-0.5">Hospital Wide Coverage</div>
        </div>

        <div class="bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-950/40 dark:to-emerald-950/30 p-4 rounded-2xl border border-teal-200 dark:border-teal-800/60 shadow-2xs flex flex-col justify-between">
          <div>
            <div class="text-[11px] font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider flex items-center gap-1">
              <span>⭐ Productivity Ledger</span>
            </div>
            <p class="text-xs text-teal-700 dark:text-teal-300 mt-1">
              Track session counts, adherence &amp; comfort ratings
            </p>
          </div>
          <NuxtLink
            to="/reports/therapist-performance"
            class="mt-2 text-xs font-bold text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-teal-100 flex items-center gap-1"
          >
            <span>View Performance Ledger</span>
            <UIcon name="i-heroicons-arrow-top-right-on-square" class="w-3.5 h-3.5" />
          </NuxtLink>
        </div>
      </div>

      <!-- Filter and Search Toolbar -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 flex-1 flex-wrap">
          <input
            v-model="therapistSearch"
            type="text"
            placeholder="Search therapists by name, mobile, email..."
            class="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm max-w-sm w-full focus:outline-none focus:ring-2 focus:ring-teal-500"
          />

          <select
            v-model="therapistBranchFilter"
            class="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            <option :value="null">All Branches</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>

          <select
            v-model="therapistCategoryFilter"
            class="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            <option value="all">Category: All ({{ therapistUsers.length }})</option>
            <option value="therapist">Therapists Only ({{ therapistOnlyCount }})</option>
            <option value="physiotherapist">Physiotherapists Only ({{ physiotherapistCount }})</option>
          </select>

          <select
            v-model="therapistStatusFilter"
            class="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            <option value="all">Status: All</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        <div class="text-xs text-slate-500 font-medium">
          {{ filteredTherapists.length }} therapists found
        </div>
      </div>

      <!-- Table Container -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold">
                <th class="py-3.5 px-4">Therapist Name &amp; Contact</th>
                <th class="py-3.5 px-4">Role &amp; Team</th>
                <th class="py-3.5 px-4">Branch Allocation</th>
                <th class="py-3.5 px-4">Status</th>
                <th class="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
              <tr v-if="filteredTherapists.length === 0">
                <td colspan="5" class="py-12 text-center text-slate-400">
                  <div class="max-w-sm mx-auto space-y-2">
                    <p class="font-medium text-slate-600 dark:text-slate-300">No therapist accounts match criteria.</p>
                    <p class="text-xs text-slate-400">
                      Add a therapist or assign existing staff to Treatment Follow-up team.
                    </p>
                    <button
                      type="button"
                      @click="openCreateTherapistModal"
                      class="mt-2 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-semibold text-xs hover:bg-teal-700 cursor-pointer"
                    >
                      + Add New Therapist
                    </button>
                  </div>
                </td>
              </tr>
              <tr
                v-else
                v-for="t in filteredTherapists"
                :key="t.id"
                class="hover:bg-slate-50/60 dark:hover:bg-slate-700/40 transition-colors"
              >
                <td class="py-3.5 px-4">
                  <div class="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span>{{ t.name }}</span>
                    <span class="text-[10px] px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 font-semibold uppercase">
                      ID #{{ t.id }}
                    </span>
                  </div>
                  <div v-if="t.email || t.mobile" class="text-xs text-slate-500 mt-0.5">
                    <span v-if="t.email">{{ t.email }}</span>
                    <span v-if="t.email && t.mobile"> • </span>
                    <span v-if="t.mobile">{{ t.mobile }}</span>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                    {{ t.role?.name || t.role?.code || 'Therapist' }}
                  </span>
                  <div class="mt-1 flex flex-wrap gap-1">
                    <span
                      v-for="tm in t.teams"
                      :key="tm.id"
                      class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                    >
                      {{ tm.name || tm.code }}
                    </span>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="flex flex-wrap gap-1">
                    <span
                      v-for="b in t.branches"
                      :key="b.id"
                      class="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                    >
                      {{ b.name || b.code }}
                    </span>
                    <span v-if="!t.branches || t.branches.length === 0" class="text-xs text-slate-400">
                      Unassigned
                    </span>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <span
                    :class="[
                      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold',
                      t.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
                    ]"
                  >
                    ● {{ t.status }}
                  </span>
                </td>
                <td class="py-3.5 px-4 text-right">
                  <div class="flex items-center justify-end gap-1.5">
                    <NuxtLink
                      :to="`/reports/therapist-performance?branchId=${t.branches?.[0]?.id || ''}`"
                      class="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                      title="View Ratings &amp; Performance Report"
                    >
                      <UIcon name="i-heroicons-chart-bar" class="w-4 h-4" />
                    </NuxtLink>
                    <button
                      type="button"
                      @click="openEditTherapistModal(t)"
                      class="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      title="Edit therapist details or branch allocation"
                    >
                      <UIcon name="i-heroicons-pencil-square" class="w-4 h-4" />
                    </button>
                    <button
                      v-if="t.status === 'active'"
                      type="button"
                      @click="initiateDeactivation(t)"
                      class="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer"
                      title="Deactivate therapist"
                    >
                      <UIcon name="i-heroicons-no-symbol" class="w-4 h-4" />
                    </button>
                    <button
                      v-else
                      type="button"
                      @click="reactivateUser(t)"
                      class="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                      title="Reactivate therapist"
                    >
                      <UIcon name="i-heroicons-arrow-path" class="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB: DOCTORS DIRECTORY (AGAINST DEPARTMENTS) -->
    <div v-if="activeTab === 'doctors' && canManageDoctors" class="space-y-4">
      <!-- Search, Department Filter, and Metrics -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 space-y-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <!-- Search -->
            <div class="relative flex-1 max-w-sm">
              <input
                v-model="doctorSearch"
                type="text"
                placeholder="Search by doctor name, qualification, room..."
                class="w-full min-h-[40px] pl-3 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <!-- Department Filter -->
            <select
              v-model="doctorDeptFilter"
              class="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option :value="0">All Departments ({{ doctors.length }})</option>
              <option v-for="dept in adminDepartments" :key="dept.id" :value="dept.id">
                {{ dept.labelEn }}
              </option>
            </select>

            <!-- Status Filter -->
            <select
              v-model="doctorStatusFilter"
              class="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <!-- Quick Stats Pill -->
          <div class="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span class="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-semibold border border-teal-200/50">
              {{ activeDoctorsCount }} Active
            </span>
            <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
              {{ filteredDoctors.length }} Shown
            </span>
          </div>
        </div>
      </div>

      <!-- Doctors Table -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold">
                <th class="py-3.5 px-4">Doctor Details</th>
                <th class="py-3.5 px-4">Assigned Department</th>
                <th class="py-3.5 px-4">OPD Schedule & Room</th>
                <th class="py-3.5 px-4">Consultation Fee</th>
                <th class="py-3.5 px-4">Status</th>
                <th class="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
              <tr
                v-for="doc in filteredDoctors"
                :key="doc.id"
                class="hover:bg-slate-50/60 dark:hover:bg-slate-700/40 transition-colors"
              >
                <td class="py-3.5 px-4">
                  <div class="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <UIcon name="i-heroicons-user" class="w-4 h-4 text-slate-400" />
                    <span>{{ doc.name }}</span>
                  </div>
                  <div class="text-xs text-slate-500 mt-0.5">
                    {{ doc.qualification }}
                    <span v-if="doc.designation" class="text-slate-400">&bull; {{ doc.designation }}</span>
                  </div>
                  <div v-if="doc.phone || doc.email" class="text-[11px] text-slate-400 mt-0.5">
                    {{ [doc.phone, doc.email].filter(Boolean).join(' • ') }}
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 border border-teal-200/50 dark:border-teal-900/50">
                    {{ doc.departmentName || 'Department #' + doc.departmentId }}
                  </span>
                </td>
                <td class="py-3.5 px-4">
                  <div class="text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <UIcon name="i-heroicons-clock" class="w-3.5 h-3.5 text-slate-400" />
                    <span>{{ doc.opdTiming || '09:00 AM - 01:00 PM' }}</span>
                  </div>
                  <div v-if="doc.roomNo" class="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <UIcon name="i-heroicons-map-pin" class="w-3.5 h-3.5 text-slate-400" />
                    <span>{{ doc.roomNo }}</span>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {{ doc.consultationFee ? `₹${doc.consultationFee}` : 'Free' }}
                  </span>
                </td>
                <td class="py-3.5 px-4">
                  <button
                    type="button"
                    @click="toggleDoctorActive(doc)"
                    :class="[
                      'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold transition-colors',
                      doc.active !== false
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'
                    ]"
                  >
                    <span class="w-1.5 h-1.5 rounded-full mr-1.5" :class="doc.active !== false ? 'bg-emerald-500' : 'bg-slate-400'"></span>
                    {{ doc.active !== false ? 'Active' : 'Inactive' }}
                  </button>
                </td>
                <td class="py-3.5 px-4 text-right">
                  <div class="flex items-center justify-end space-x-2">
                    <button
                      @click="openEditDoctorModal(doc)"
                      class="px-3 py-1 rounded-lg text-xs font-semibold text-teal-600 hover:bg-teal-50 dark:hover:bg-slate-700 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      @click="deleteDoctorConfirm(doc)"
                      class="px-3 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="filteredDoctors.length === 0">
                <td colspan="6" class="py-12 text-center text-sm text-slate-400">
                  No doctors found matching the selected filters.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB: HOSPITAL BRANCHES -->
    <div v-if="activeTab === 'branches' && canManageBranches" class="space-y-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="relative max-w-sm w-full">
            <input
              v-model="branchSearch"
              type="text"
              placeholder="Filter branches by name or code..."
              class="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>
          <span class="text-xs text-slate-500 font-medium font-mono">{{ filteredBranches.length }} branches configured</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-700">
                <th class="py-3.5 px-4">Campus &amp; Code</th>
                <th class="py-3.5 px-4">Facility Type</th>
                <th class="py-3.5 px-4">Timezone</th>
                <th class="py-3.5 px-4">Business Hours</th>
                <th class="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
              <tr v-for="b in filteredBranches" :key="b.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/40 transition-colors">
                <td class="py-3.5 px-4">
                  <div class="flex items-center gap-2.5">
                    <span class="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 flex items-center justify-center">
                      <UIcon name="i-heroicons-building-office-2" class="w-4 h-4" />
                    </span>
                    <div>
                      <div class="font-semibold text-slate-900 dark:text-slate-100">{{ b.name }}</div>
                      <div class="font-mono text-xs text-slate-400 font-semibold">{{ b.code }}</div>
                    </div>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <span
                    :class="[
                      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold',
                      b.type === 'own'
                        ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                    ]"
                  >
                    {{ b.type === 'own' ? 'Own Campus / Centre' : 'Partner / Franchise' }}
                  </span>
                </td>
                <td class="py-3.5 px-4 text-xs font-mono text-slate-600 dark:text-slate-400">
                  {{ b.timezone || 'Asia/Kolkata' }}
                </td>
                <td class="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                  <span class="font-mono font-semibold">{{ b.businessHours?.open || '09:00' }} - {{ b.businessHours?.close || '20:00' }}</span>
                  <span class="text-slate-400 text-[11px] block">Mon - Sat</span>
                </td>
                <td class="py-3.5 px-4 text-right">
                  <div class="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      @click="openEditBranchModal(b)"
                      class="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                      title="Edit Branch"
                    >
                      <UIcon name="i-heroicons-pencil-square" class="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      v-if="b.code !== 'MAIN'"
                      @click="archiveBranch(b)"
                      class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      title="Archive Branch"
                    >
                      <UIcon name="i-heroicons-trash" class="w-4 h-4" />
                    </button>
                    <span v-else class="text-[11px] font-semibold text-slate-400 italic px-2">Primary</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB 2: MASTER PICKLISTS -->
    <div v-if="activeTab === 'picklists'" class="space-y-4">
      <!-- Picklist Type Selector Tabs -->
      <div class="flex items-center space-x-2 overflow-x-auto pb-1">
        <button
          v-for="pt in picklistTypes"
          :key="pt.id"
          @click="selectPicklistType(pt.id)"
          :class="[
            'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all min-h-[38px] whitespace-nowrap',
            selectedPicklistType === pt.id
              ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/30'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60'
          ]"
        >
          {{ pt.label }}
        </button>
      </div>

      <!-- Picklist Items Card -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <!-- Card Header with Search, Filter & Add Button -->
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">
              {{ currentPicklistMeta?.label }}
            </h2>
            <p class="text-xs text-slate-500">Configured options for system-wide picklists</p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <!-- Search Filter -->
            <div class="relative">
              <input
                v-model="picklistSearch"
                type="text"
                placeholder="Search code or label..."
                class="min-h-[38px] pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 w-44 sm:w-56 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <UIcon name="i-heroicons-magnifying-glass" class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
            </div>

            <!-- Status Filter -->
            <select
              v-model="picklistStatusFilter"
              class="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <!-- Add Option Button -->
            <button
              v-if="canManagePicklists"
              @click="openCreatePicklistModal"
              class="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-xs transition-colors active:scale-95"
            >
              <UIcon name="i-heroicons-plus" class="w-3.5 h-3.5" />
              <span>Add Option</span>
            </button>

            <span class="text-xs text-slate-400 font-mono hidden md:inline">{{ filteredPicklistItems.length }} options</span>
          </div>
        </div>

        <!-- Table Loading State -->
        <div v-if="picklistLoading" class="py-12 flex justify-center items-center">
          <UIcon name="i-heroicons-arrow-path" class="w-7 h-7 text-teal-600 animate-spin" />
        </div>

        <!-- Empty State -->
        <div v-else-if="filteredPicklistItems.length === 0" class="p-12 text-center text-slate-400">
          <div class="w-10 h-10 mx-auto mb-2 rounded-full bg-slate-100 dark:bg-slate-700/60 flex items-center justify-center text-slate-400">
            <UIcon name="i-heroicons-list-bullet" class="w-5 h-5" />
          </div>
          <p class="text-sm font-semibold text-slate-700 dark:text-slate-200">No picklist options found</p>
          <p class="text-xs text-slate-400 mt-1">Try adjusting search criteria or add a new option above</p>
        </div>

        <!-- Data Table -->
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-700">
                <th class="py-3 px-4">Code</th>
                <th class="py-3 px-4">Label</th>
                <th v-if="selectedPicklistType === 'call-outcomes'" class="py-3 px-4">Scope</th>
                <th class="py-3 px-4">Sort</th>
                <th class="py-3 px-4">Status</th>
                <th v-if="canManagePicklists" class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
              <tr
                v-for="item in filteredPicklistItems"
                :key="item.id"
                class="hover:bg-slate-50/60 dark:hover:bg-slate-700/40 transition-colors"
              >
                <td class="py-3 px-4 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {{ item.code }}
                </td>
                <td class="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                  {{ item.labelEn }}
                </td>
                <td v-if="selectedPicklistType === 'call-outcomes'" class="py-3 px-4">
                  <span
                    :class="[
                      'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold',
                      item.scope === 'treatment'
                        ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300'
                        : item.scope === 'product'
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                    ]"
                  >
                    {{ item.scope === 'treatment' ? 'Treatment Only' : item.scope === 'product' ? 'Product Only' : 'Both (All Leads)' }}
                  </span>
                </td>
                <td class="py-3 px-4 text-xs text-slate-500 font-mono">
                  {{ item.sort || 0 }}
                </td>
                <td class="py-3 px-4">
                  <button
                    type="button"
                    @click="togglePicklistActive(item)"
                    :disabled="!canManagePicklists || togglingId === item.id"
                    :class="[
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all',
                      canManagePicklists ? 'cursor-pointer hover:shadow-xs active:scale-95' : 'cursor-default',
                      item.active
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-400 border border-slate-200 dark:border-slate-600'
                    ]"
                    :title="canManagePicklists ? 'Click to toggle status' : undefined"
                  >
                    <span class="w-1.5 h-1.5 rounded-full" :class="item.active ? 'bg-emerald-500' : 'bg-slate-400'" />
                    <span>{{ togglingId === item.id ? 'Saving...' : (item.active ? 'Active' : 'Inactive') }}</span>
                  </button>
                </td>
                <td v-if="canManagePicklists" class="py-3 px-4 text-right">
                  <div class="flex items-center justify-end space-x-1.5">
                    <button
                      type="button"
                      @click="openEditPicklistModal(item)"
                      class="px-2.5 py-1 rounded-lg text-xs font-semibold text-teal-600 hover:text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/40 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      @click="confirmDeletePicklistItem(item)"
                      class="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB: COURIER PARTNERS -->
    <div v-if="activeTab === 'couriers' && canManageCouriers" class="space-y-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">
              Courier Delivery Partners
            </h2>
            <p class="text-xs text-slate-500">
              Manage fulfillment carriers and live package tracking templates
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <div class="relative">
              <input
                v-model="courierSearch"
                type="text"
                placeholder="Search couriers..."
                class="min-h-[38px] pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 w-44 sm:w-56 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <UIcon name="i-heroicons-magnifying-glass" class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
            </div>

            <span class="text-xs text-slate-400 font-mono hidden md:inline">{{ filteredCouriers.length }} partners</span>
          </div>
        </div>

        <!-- Table Loading State -->
        <div v-if="couriersLoading" class="py-12 flex justify-center items-center">
          <UIcon name="i-heroicons-arrow-path" class="w-7 h-7 text-teal-600 animate-spin" />
        </div>

        <!-- Couriers Table -->
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-sm">
            <thead>
              <tr class="bg-slate-50/80 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-700">
                <th class="py-3 px-4">Courier Name & Code</th>
                <th class="py-3 px-4">Tracking URL Template</th>
                <th class="py-3 px-4">Display Order</th>
                <th class="py-3 px-4">Status</th>
                <th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
              <tr v-for="c in filteredCouriers" :key="c.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/30 transition-colors">
                <td class="py-3.5 px-4">
                  <div class="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <span>{{ c.name }}</span>
                    <span class="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      {{ c.code }}
                    </span>
                  </div>
                </td>
                <td class="py-3.5 px-4 max-w-md">
                  <div v-if="c.trackingUrlTemplate" class="text-xs text-slate-600 dark:text-slate-300 truncate font-mono bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700">
                    {{ c.trackingUrlTemplate }}
                  </div>
                  <span v-else class="text-xs text-slate-400 italic">No tracking template configured</span>
                </td>
                <td class="py-3.5 px-4 text-xs font-mono text-slate-500">
                  {{ c.sort ?? 0 }}
                </td>
                <td class="py-3.5 px-4">
                  <button
                    type="button"
                    @click="toggleCourierActive(c)"
                    :class="[
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer hover:shadow-xs active:scale-95',
                      c.active
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-400 border border-slate-200'
                    ]"
                  >
                    <span class="w-1.5 h-1.5 rounded-full" :class="c.active ? 'bg-emerald-500' : 'bg-slate-400'" />
                    <span>{{ c.active ? 'Active' : 'Inactive' }}</span>
                  </button>
                </td>
                <td class="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    @click="openEditCourierModal(c)"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold text-teal-600 hover:text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/40 transition-colors"
                  >
                    Edit
                  </button>
                </td>
              </tr>
              <tr v-if="filteredCouriers.length === 0">
                <td colspan="5" class="py-12 text-center text-sm text-slate-400">
                  No courier partners found.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB: EXPENSE HEADERS -->
    <div v-if="activeTab === 'expense_headers' && canManageExpenseHeaders" class="space-y-4">
      <div v-if="showExpenseHeaderForm" class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">{{ editingExpenseHeaderId ? 'Edit Expense Header' : 'New Expense Header' }}</h3>
          <button @click="showExpenseHeaderForm = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Header Name *</label>
            <input v-model="expenseHeaderForm.name" type="text" placeholder="e.g. Lab Outsourcing" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Description</label>
            <input v-model="expenseHeaderForm.description" type="text" placeholder="Optional description" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Sort Order</label>
            <input v-model.number="expenseHeaderForm.sortOrder" type="number" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>
        <div class="flex items-center justify-between pt-2">
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input v-model="expenseHeaderForm.active" type="checkbox" class="rounded text-teal-600" />
            Active (available in Expenses)
          </label>
          <div class="flex gap-2">
            <button @click="showExpenseHeaderForm = false" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">Cancel</button>
            <button @click="saveExpenseHeader" class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">Save Header</button>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Header Name</th>
              <th class="px-4 py-3">Description</th>
              <th class="px-4 py-3 text-center">Expenses</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-for="h in expenseHeaders" :key="h.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/30">
              <td class="px-4 py-3 font-semibold text-slate-900 dark:text-white">{{ h.name }}</td>
              <td class="px-4 py-3 text-xs text-slate-500">{{ h.description || '—' }}</td>
              <td class="px-4 py-3 text-center text-xs font-mono text-slate-600 dark:text-slate-300">{{ h._count?.expenses || 0 }}</td>
              <td class="px-4 py-3">
                <span :class="h.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'" class="px-2 py-0.5 rounded-full text-[11px] font-semibold">
                  {{ h.active ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right space-x-2">
                <button @click="openEditExpenseHeader(h)" class="text-xs font-semibold text-teal-600 hover:underline">Edit</button>
                <button @click="toggleExpenseHeaderActive(h)" class="text-xs font-semibold text-slate-500 hover:underline">
                  {{ h.active ? 'Disable' : 'Enable' }}
                </button>
                <button v-if="(h._count?.expenses || 0) === 0" @click="removeExpenseHeader(h.id)" class="text-xs font-semibold text-rose-500 hover:underline">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TAB: THERAPY CATALOG -->
    <div v-if="activeTab === 'therapy_catalog' && canManageTherapyCatalog" class="space-y-4">
      <div v-if="showTherapyForm" class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">{{ editingTherapyId ? 'Edit Therapy' : 'New Therapy Service' }}</h3>
          <button @click="showTherapyForm = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Service Name *</label>
            <input v-model="therapyForm.labelEn" type="text" placeholder="e.g. Abhyanga / Ultrasound" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Department</label>
            <select v-model="therapyForm.category" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="therapy">Therapy</option>
              <option value="physiotherapy">Physiotherapy</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Duration (mins)</label>
            <input v-model.number="therapyForm.durationMinutes" type="number" min="5" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Fee / Price (₹)</label>
            <input v-model.number="therapyForm.price" type="number" step="0.01" min="0" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">GST Rate (%)</label>
            <select v-model.number="therapyForm.gstRate" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="0">0% (Exempt)</option>
              <option :value="5">5%</option>
              <option :value="12">12%</option>
              <option :value="18">18%</option>
            </select>
          </div>
        </div>
        <div class="flex items-center justify-between pt-2">
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input v-model="therapyForm.active" type="checkbox" class="rounded text-teal-600" />
            Active
          </label>
          <div class="flex gap-2">
            <button @click="showTherapyForm = false" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">Cancel</button>
            <button @click="saveTherapyCatalog" class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">Save Therapy</button>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Service</th>
              <th class="px-4 py-3">Department</th>
              <th class="px-4 py-3">Duration</th>
              <th class="px-4 py-3 text-right">Fee</th>
              <th class="px-4 py-3 text-right">GST</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-for="th in therapyCatalog" :key="th.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/30">
              <td class="px-4 py-3 font-semibold text-slate-900 dark:text-white">{{ th.labelEn }}</td>
              <td class="px-4 py-3">
                <span :class="th.category === 'physiotherapy' ? 'bg-indigo-100 text-indigo-700' : 'bg-teal-100 text-teal-700'" class="px-2 py-0.5 rounded-full text-[11px] font-semibold">
                  {{ th.category === 'physiotherapy' ? 'Physiotherapy' : 'Therapy' }}
                </span>
              </td>
              <td class="px-4 py-3 text-xs text-slate-500">{{ th.durationMinutes || 60 }} mins</td>
              <td class="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">₹{{ Number(th.price || 0).toFixed(2) }}</td>
              <td class="px-4 py-3 text-right text-xs text-slate-500">{{ Number(th.gstRate || 0) }}%</td>
              <td class="px-4 py-3">
                <span :class="th.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'" class="px-2 py-0.5 rounded-full text-[11px] font-semibold">
                  {{ th.active ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <button @click="openEditTherapy(th)" class="text-xs font-semibold text-teal-600 hover:underline">Edit</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TAB: TREATMENT PACKAGES -->
    <div v-if="activeTab === 'treatment_packages' && canManagePackages" class="space-y-4">
      <div v-if="showPackageForm" class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">{{ editingPackageId ? 'Edit Treatment Package' : 'New Treatment Package' }}</h3>
          <button @click="showPackageForm = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div class="md:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Package Name *</label>
            <input v-model="packageForm.name" type="text" placeholder="e.g. 7-Day Panchakarma Detox" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Duration (Days)</label>
            <input v-model.number="packageForm.durationDays" type="number" min="1" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">SAC Code</label>
            <input v-model="packageForm.sacCode" type="text" placeholder="999311" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">GST Rate (%)</label>
            <select v-model.number="packageForm.gstRate" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="0">0% (Exempt)</option>
              <option :value="5">5%</option>
              <option :value="12">12%</option>
              <option :value="18">18%</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div class="md:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Description</label>
            <input v-model="packageForm.description" type="text" placeholder="Optional package summary..." class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Per-Day Amount (₹ / Day)</label>
            <input
              v-model.number="packageForm.totalPrice"
              type="number"
              step="0.01"
              min="0"
              :disabled="packageForm.items.length > 0"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono disabled:opacity-60"
            />
          </div>
        </div>

        <!-- Included Line Items (optional) -->
        <div class="space-y-2 border-t border-slate-100 dark:border-slate-700 pt-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Included Line Items (Optional — auto-fills invoice rows)</span>
            <button type="button" @click="addPackageItem" class="text-xs font-semibold text-teal-600 hover:underline">+ Add Item</button>
          </div>
          <div v-for="(it, idx) in packageForm.items" :key="idx" class="grid grid-cols-12 gap-2 items-center">
            <input v-model="it.description" placeholder="Item / therapy description *" class="col-span-5 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            <input v-model="it.hsnSac" placeholder="SAC" class="col-span-2 px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            <input v-model.number="it.quantity" type="number" min="1" placeholder="Qty" class="col-span-1 px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-center" />
            <input v-model.number="it.unitPrice" type="number" min="0" step="0.01" placeholder="Price" class="col-span-2 px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-right font-mono" />
            <select v-model.number="it.gstRate" class="col-span-1 px-1 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="0">0%</option>
              <option :value="5">5%</option>
              <option :value="12">12%</option>
              <option :value="18">18%</option>
            </select>
            <button type="button" @click="packageForm.items.splice(idx, 1)" class="col-span-1 text-rose-500 text-xs font-bold">×</button>
          </div>
        </div>

        <div class="flex items-center justify-between pt-2">
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input v-model="packageForm.isActive" type="checkbox" class="rounded text-teal-600" />
            Active
          </label>
          <div class="flex gap-2">
            <button @click="showPackageForm = false" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">Cancel</button>
            <button @click="saveTreatmentPackage" class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">Save Package</button>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Package</th>
              <th class="px-4 py-3">Duration</th>
              <th class="px-4 py-3">Items</th>
              <th class="px-4 py-3 text-right">Per-Day Rate (₹)</th>
              <th class="px-4 py-3 text-right">GST</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-if="treatmentPackages.length === 0">
              <td colspan="7" class="px-4 py-8 text-center text-xs text-slate-400">No treatment packages configured yet. Click + Add Package to create one.</td>
            </tr>
            <tr v-for="pkg in treatmentPackages" :key="pkg.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/30">
              <td class="px-4 py-3">
                <div class="font-semibold text-slate-900 dark:text-white">{{ pkg.name }}</div>
                <div v-if="pkg.description" class="text-xs text-slate-500">{{ pkg.description }}</div>
              </td>
              <td class="px-4 py-3 text-xs text-slate-500">{{ pkg.durationDays }} {{ pkg.durationDays === 1 ? 'day' : 'days' }}</td>
              <td class="px-4 py-3 text-xs text-slate-500">{{ pkg.items?.length || 0 }} items</td>
              <td class="px-4 py-3 text-right font-semibold font-mono text-slate-900 dark:text-white">₹{{ Number(pkg.totalPrice || 0).toFixed(2) }}</td>
              <td class="px-4 py-3 text-right text-xs text-slate-500">{{ Number(pkg.gstRate || 0) }}%</td>
              <td class="px-4 py-3">
                <span :class="pkg.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'" class="px-2 py-0.5 rounded-full text-[11px] font-semibold">
                  {{ pkg.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right space-x-3">
                <button @click="openEditPackage(pkg)" class="text-xs font-semibold text-teal-600 hover:underline">Edit</button>
                <button @click="deleteTreatmentPackage(pkg.id)" class="text-xs font-semibold text-rose-500 hover:underline">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TAB: LAB TESTS CATALOG -->
    <div v-if="activeTab === 'lab_tests' && canManageLabTests" class="space-y-4">
      <div v-if="showLabTestForm" class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">{{ editingLabTestId ? 'Edit Lab Test' : 'New Lab Test / Scan' }}</h3>
          <button @click="showLabTestForm = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-6 gap-3">
          <div class="md:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Test / Scan Name *</label>
            <input v-model="labTestForm.name" type="text" placeholder="e.g. Complete Blood Count (CBC)" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Category</label>
            <select v-model="labTestForm.category" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="blood_test">Blood Test</option>
              <option value="scan">Scan / MRI / CT</option>
              <option value="x_ray">X-Ray</option>
              <option value="urine">Urine Analysis</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Unit</label>
            <input v-model="labTestForm.unit" type="text" placeholder="e.g. mg/dL, g/dL, %" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Ref. Range</label>
            <input v-model="labTestForm.referenceRange" type="text" placeholder="e.g. 13.0 - 17.0" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Default Fee (₹)</label>
            <input v-model.number="labTestForm.price" type="number" step="0.01" min="0" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Parent Panels (Optional — can select multiple)
            </label>
            <div class="max-h-36 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 space-y-1">
              <p v-if="labTestParentOptions.length === 0" class="text-xs text-slate-400 px-1 py-1">No other tests available.</p>
              <label
                v-for="parentOpt in labTestParentOptions"
                :key="parentOpt.id"
                class="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-xs cursor-pointer"
              >
                <input
                  v-model="labTestForm.parentIds"
                  type="checkbox"
                  :value="parentOpt.id"
                  class="rounded text-teal-600"
                />
                <span class="text-slate-800 dark:text-slate-200">{{ parentOpt.name }}</span>
              </label>
            </div>
          </div>

          <div class="space-y-3">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Sort Order</label>
                <input v-model.number="labTestForm.sortOrder" type="number" min="0" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">GST Rate (%)</label>
                <select v-model.number="labTestForm.gstRate" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                  <option :value="0">0% (Exempt)</option>
                  <option :value="5">5%</option>
                  <option :value="12">12%</option>
                  <option :value="18">18%</option>
                </select>
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Child Sub-Tests ({{ labTestForm.childIds.length }})
              </label>
              <div class="flex gap-2">
                <select
                  v-model="formSelectedChildToAdd"
                  class="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                >
                  <option :value="null">-- Select test to add as child --</option>
                  <option
                    v-for="cand in labTestFormChildCandidates"
                    :key="cand.id"
                    :value="cand.id"
                  >
                    {{ cand.name }}{{ cand.unit ? ` (${cand.unit})` : '' }}
                  </option>
                </select>
                <button
                  type="button"
                  @click="addChildToForm"
                  :disabled="!formSelectedChildToAdd"
                  class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold"
                >
                  + Add
                </button>
              </div>
              <div v-if="labTestFormSelectedChildren.length > 0" class="mt-2 flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                <span
                  v-for="child in labTestFormSelectedChildren"
                  :key="child.id"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                >
                  <span>{{ child.name }}</span>
                  <button
                    type="button"
                    @click="removeChildFromForm(child.id)"
                    class="text-indigo-500 hover:text-rose-600 font-bold leading-none"
                    title="Remove sub-test"
                  >
                    ×
                  </button>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between pt-2">
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input v-model="labTestForm.isActive" type="checkbox" class="rounded text-teal-600" />
            Active
          </label>
          <div class="flex gap-2">
            <button @click="showLabTestForm = false" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">Cancel</button>
            <button @click="saveLabTest" class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">Save Lab Test</button>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Test / Scan Name</th>
              <th class="px-4 py-3">Category</th>
              <th class="px-4 py-3">Unit / Ref. Range</th>
              <th class="px-4 py-3 text-right">Fee</th>
              <th class="px-4 py-3 text-right">GST</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
            <tr v-if="labTestsCatalog.length === 0">
              <td colspan="7" class="px-4 py-8 text-center text-xs text-slate-400">No lab tests configured yet.</td>
            </tr>
            <tr v-for="lt in labTestsCatalog" :key="lt.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/30">
              <td class="px-4 py-3">
                <div class="font-semibold text-slate-900 dark:text-white flex flex-wrap items-center gap-1.5">
                  <span>{{ lt.name }}</span>
                  <button
                    v-if="lt.subTests && lt.subTests.length > 0"
                    type="button"
                    @click="openManageSubTestsModal(lt)"
                    class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 hover:bg-indigo-200 dark:hover:bg-indigo-900 cursor-pointer"
                    title="Click to manage child sub-tests"
                  >
                    Panel ({{ lt.subTests.length }} sub-tests)
                  </button>
                  <span
                    v-for="p in (lt.parents && lt.parents.length ? lt.parents : (lt.parent ? [lt.parent] : []))"
                    :key="p.id"
                    class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300"
                  >
                    Under: {{ p.name }}
                  </span>
                </div>
              </td>
              <td class="px-4 py-3 text-xs text-slate-500 capitalize">{{ String(lt.category || '').replace('_', ' ') }}</td>
              <td class="px-4 py-3 text-xs text-slate-500">
                <span v-if="lt.unit || lt.referenceRange">
                  {{ lt.unit || '—' }}
                  <span v-if="lt.referenceRange" class="text-slate-400"> • {{ lt.referenceRange }}</span>
                </span>
                <span v-else class="text-slate-400">—</span>
              </td>
              <td class="px-4 py-3 text-right font-semibold font-mono text-slate-900 dark:text-white">₹{{ Number(lt.price || 0).toFixed(2) }}</td>
              <td class="px-4 py-3 text-right text-xs text-slate-500">{{ Number(lt.gstRate || 0) }}%</td>
              <td class="px-4 py-3">
                <span :class="lt.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'" class="px-2 py-0.5 rounded-full text-[11px] font-semibold">
                  {{ lt.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right space-x-3">
                <button @click="openManageSubTestsModal(lt)" class="text-xs font-semibold text-indigo-600 hover:underline">Sub-Tests</button>
                <button @click="openEditLabTest(lt)" class="text-xs font-semibold text-teal-600 hover:underline">Edit</button>
                <button @click="deleteLabTest(lt.id)" class="text-xs font-semibold text-rose-500 hover:underline">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Manage Sub-Tests Modal -->
      <div
        v-if="manageSubTestsParent"
        class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
        @click.self="manageSubTestsParent = null"
      >
        <div class="w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-sm font-bold text-slate-900 dark:text-white">
                Manage Sub-Tests — {{ manageSubTestsParent.name }}
              </h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">
                Add or remove child tests under this parent panel. The same child test can belong to multiple parents.
              </p>
            </div>
            <button @click="manageSubTestsParent = null" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
          </div>

          <div class="flex gap-2">
            <select
              v-model="modalSelectedChildToAdd"
              class="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option :value="null">-- Select existing test to add --</option>
              <option
                v-for="cand in manageModalChildCandidates"
                :key="cand.id"
                :value="cand.id"
              >
                {{ cand.name }}{{ cand.unit ? ` (${cand.unit})` : '' }}
              </option>
            </select>
            <button
              type="button"
              @click="addChildToManageModal"
              :disabled="!modalSelectedChildToAdd"
              class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold"
            >
              + Add Child
            </button>
          </div>

          <div class="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/60 border border-slate-200 dark:border-slate-700 rounded-xl">
            <div v-if="manageModalSelectedChildren.length === 0" class="px-4 py-6 text-center text-xs text-slate-400">
              No child sub-tests linked to this panel yet.
            </div>
            <div
              v-for="child in manageModalSelectedChildren"
              :key="child.id"
              class="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
            >
              <div class="min-w-0">
                <div class="font-semibold text-slate-800 dark:text-slate-200 truncate">{{ child.name }}</div>
                <div v-if="child.unit || child.referenceRange" class="text-[11px] text-slate-500 truncate">
                  {{ [child.unit, child.referenceRange].filter(Boolean).join(' • ') }}
                </div>
              </div>
              <button
                type="button"
                @click="removeChildFromManageModal(child.id)"
                class="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
              >
                Remove
              </button>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              @click="manageSubTestsParent = null"
              class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              @click="saveManageSubTests"
              :disabled="savingSubTestsModal"
              class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold"
            >
              {{ savingSubTestsModal ? 'Saving...' : 'Save Sub-Tests' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 3: SYSTEM SETTINGS -->
    <div v-if="activeTab === 'settings' && canManageSettings" class="space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Calling Hours Card -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div class="flex items-center space-x-3 pb-3 border-b border-slate-100 dark:border-slate-700">
            <UIcon name="i-heroicons-clock" class="w-5 h-5 text-slate-500" />
            <div>
              <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Calling Hours</h2>
              <p class="text-xs text-slate-500">Permitted calling window for patient communications</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Window Start</label>
              <input
                v-model="settingsForm.calling_hours.start"
                type="time"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Window End</label>
              <input
                v-model="settingsForm.calling_hours.end"
                type="time"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
          <p class="text-xs text-slate-400">Timezone: {{ settingsForm.calling_hours.timezone }} (Calls outside require override reason)</p>
        </div>

        <!-- First-Response SLA Card -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div class="flex items-center space-x-3 pb-3 border-b border-slate-100 dark:border-slate-700">
            <UIcon name="i-heroicons-bolt" class="w-5 h-5 text-slate-500" />
            <div>
              <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">First-Response SLA</h2>
              <p class="text-xs text-slate-500">Response target time within business hours</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Meta & Google Ads (Mins)</label>
              <input
                v-model.number="settingsForm.sla_minutes.meta_ads"
                type="number"
                min="1"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Other Sources (Mins)</label>
              <input
                v-model.number="settingsForm.sla_minutes.default"
                type="number"
                min="1"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
          <p class="text-xs text-slate-400">Timers count during branch opening hours; breach alerts Telecaller Manager</p>
        </div>

        <!-- Contact Rules Soft Limits Card -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div class="flex items-center space-x-3 pb-3 border-b border-slate-100 dark:border-slate-700">
            <UIcon name="i-heroicons-phone" class="w-5 h-5 text-slate-500" />
            <div>
              <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Contact Rules (Soft Limits)</h2>
              <p class="text-xs text-slate-500">Call frequency guards and warning triggers</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Max Calls / Same Day</label>
              <input
                v-model.number="settingsForm.contact_rules.max_calls_per_day"
                type="number"
                min="1"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Max Attempts / Cadence</label>
              <input
                v-model.number="settingsForm.contact_rules.max_attempts_per_cycle"
                type="number"
                min="1"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
          <p class="text-xs text-slate-400">Exceeding limits requires mandatory override reason saved in interaction</p>
        </div>

        <!-- Quiet Hours & Retention Card -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div class="flex items-center space-x-3 pb-3 border-b border-slate-100 dark:border-slate-700">
            <UIcon name="i-heroicons-shield-check" class="w-5 h-5 text-slate-500" />
            <div>
              <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Quiet Hours & Data Retention</h2>
              <p class="text-xs text-slate-500">Patient privacy and automated retention limits</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Leads Retention (Days)</label>
              <input
                v-model.number="settingsForm.retention_policies.leads_days"
                type="number"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Audit Log Retention (Days)</label>
              <input
                v-model.number="settingsForm.retention_policies.audit_days"
                type="number"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
          <p class="text-xs text-slate-400">Default: 5 years for customer records, 7 years for compliance audit logs</p>
        </div>

        <!-- Invoice Numbering Card -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div class="flex items-center space-x-3 pb-3 border-b border-slate-100 dark:border-slate-700">
            <UIcon name="i-heroicons-document-text" class="w-5 h-5 text-slate-500" />
            <div>
              <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Invoice Numbering</h2>
              <p class="text-xs text-slate-500">Configure invoice number format and starting/next sequence number</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="sm:col-span-1">
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Invoice Number Format</label>
              <input
                v-model="settingsForm.invoice_numbering.format"
                type="text"
                placeholder="INV-{YYYY}{MM}-{SEQ}"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Next Invoice Number</label>
              <input
                v-model.number="settingsForm.invoice_numbering.nextNumber"
                type="number"
                min="1"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Number Padding (Digits)</label>
              <select
                v-model.number="settingsForm.invoice_numbering.padLength"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              >
                <option :value="3">3 digits (001)</option>
                <option :value="4">4 digits (0001)</option>
                <option :value="5">5 digits (00001)</option>
                <option :value="6">6 digits (000001)</option>
              </select>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Tokens: <code>{YYYY}</code>, <code>{YY}</code>, <code>{MM}</code>, <code>{DD}</code>, <code>{SEQ}</code></span>
            <span class="font-mono font-semibold text-teal-600 dark:text-teal-400">Preview: {{ invoiceNumberPreview }}</span>
          </div>
        </div>

        <!-- Financial Year Settings -->
        <div class="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div class="flex items-center space-x-3 pb-3 border-b border-slate-100 dark:border-slate-700">
            <UIcon name="i-heroicons-calendar-days" class="w-5 h-5 text-slate-500" />
            <div>
              <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">Financial Year Configuration</h3>
              <p class="text-xs text-slate-500">Configure the financial year cycle, default active year, and dropdown history for Accounts, Invoices, Expenses &amp; Reports</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">FY Start Month</label>
              <select
                v-model.number="settingsForm.financial_year.startMonth"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              >
                <option :value="4">April (Apr–Mar)</option>
                <option :value="1">January (Jan–Dec)</option>
                <option :value="7">July (Jul–Jun)</option>
                <option :value="10">October (Oct–Sep)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Default Active FY</label>
              <select
                v-model="settingsForm.financial_year.activeStartYear"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              >
                <option :value="null">Auto (Current Financial Year)</option>
                <option v-for="y in [2027, 2026, 2025, 2024, 2023, 2022]" :key="y" :value="y">
                  FY {{ y }}{{ settingsForm.financial_year.startMonth === 1 ? '' : '-' + String(y + 1).slice(-2) }}
                </option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Years in Dropdown</label>
              <input
                v-model.number="settingsForm.financial_year.historyYears"
                type="number"
                min="1"
                max="10"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        <!-- Shipping & Address Sticker Settings -->
        <div class="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div class="flex items-center space-x-3 pb-3 border-b border-slate-100 dark:border-slate-700">
            <UIcon name="i-heroicons-truck" class="w-5 h-5 text-slate-500" />
            <div>
              <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Shipping &amp; Address Sticker (From Address)</h2>
              <p class="text-xs text-slate-500">Sender details and Post Office ID printed on every order address sticker</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">From Name / Organization</label>
              <input
                v-model="settingsForm.shipping_label.senderName"
                type="text"
                placeholder="Samad's Elements Traditional Treatment Centre & Research Institute Private Limited"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">From Address</label>
              <textarea
                v-model="settingsForm.shipping_label.senderAddress"
                rows="2"
                placeholder="Karimpurvila, Poonthura P.O, Thiruvananthapuram"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              ></textarea>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">From PIN Code</label>
              <input
                v-model="settingsForm.shipping_label.senderPin"
                type="text"
                placeholder="695026"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">From Mobile / Phone</label>
              <input
                v-model="settingsForm.shipping_label.senderPhone"
                type="text"
                placeholder="9740056005"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Post Office ID (Printed on Every Slip)</label>
              <input
                v-model="settingsForm.shipping_label.postOfficeId"
                type="text"
                placeholder="1942804804"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Default Shipping Fee (₹)</label>
              <input
                v-model.number="settingsForm.shipping_label.defaultShippingCharge"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        <!-- Shiprocket Integration Card -->
        <div class="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4 md:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-700">
            <div class="flex items-center space-x-3">
              <UIcon name="i-heroicons-rocket-launch" class="w-5 h-5 text-indigo-600" />
              <div>
                <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Shiprocket Integration</h2>
                <p class="text-xs text-slate-500">Connect Shiprocket API user credentials to push product orders, assign AWB, and sync tracking.</p>
              </div>
            </div>
            <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input v-model="shiprocketForm.enabled" type="checkbox" class="rounded text-indigo-600" />
              <span>Enable Shiprocket</span>
            </label>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">API User Email</label>
              <input v-model="shiprocketForm.email" type="email" placeholder="api-user@company.com" class="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">API Password</label>
              <input v-model="shiprocketForm.password" type="password" placeholder="••••••••" class="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Pickup Location Name</label>
              <select
                v-if="shiprocketPickupLocations.length > 0"
                v-model="shiprocketForm.pickupLocation"
                @change="onShiprocketPickupChange"
                class="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
              >
                <option v-for="loc in shiprocketPickupLocations" :key="loc.id" :value="loc.pickupLocation">
                  {{ loc.pickupLocation }} ({{ loc.pincode }})
                </option>
              </select>
              <input v-else v-model="shiprocketForm.pickupLocation" type="text" placeholder="Primary" class="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Pickup Pincode</label>
              <input v-model="shiprocketForm.pickupPincode" type="text" placeholder="673001" class="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Webhook Secret (x-api-key)</label>
              <input v-model="shiprocketForm.webhookSecret" type="text" placeholder="Optional secret for /api/v1/webhooks/shiprocket" class="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono" />
            </div>
            <div class="grid grid-cols-4 gap-2">
              <div>
                <label class="block text-[10px] font-semibold text-slate-500 mb-1">L (cm)</label>
                <input v-model.number="shiprocketForm.defaultLength" type="number" min="1" class="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono" />
              </div>
              <div>
                <label class="block text-[10px] font-semibold text-slate-500 mb-1">B (cm)</label>
                <input v-model.number="shiprocketForm.defaultBreadth" type="number" min="1" class="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono" />
              </div>
              <div>
                <label class="block text-[10px] font-semibold text-slate-500 mb-1">H (cm)</label>
                <input v-model.number="shiprocketForm.defaultHeight" type="number" min="1" class="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono" />
              </div>
              <div>
                <label class="block text-[10px] font-semibold text-slate-500 mb-1">Wt (kg)</label>
                <input v-model.number="shiprocketForm.defaultWeightKg" type="number" min="0.1" step="0.1" class="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono" />
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div class="text-xs">
              <span v-if="shiprocketTestMsg" :class="shiprocketTestOk ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'">
                {{ shiprocketTestMsg }}
              </span>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="testShiprocket"
                :disabled="testingShiprocket"
                class="px-3.5 py-2 rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-xs font-semibold cursor-pointer"
              >
                {{ testingShiprocket ? 'Testing...' : 'Test Connection & Load Pickups' }}
              </button>
              <button
                type="button"
                @click="saveShiprocketSettings"
                :disabled="savingShiprocket"
                class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                {{ savingShiprocket ? 'Saving...' : 'Save Shiprocket Settings' }}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- TAB 4: AUDIT LOGS -->
    <div v-if="activeTab === 'audit' && canViewAudit" class="space-y-4">
      <!-- Filter and Search Bar -->
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center gap-3">
        <!-- Quick Search -->
        <div class="flex-1 min-w-[200px]">
          <label class="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Search Logs</label>
          <div class="relative">
            <input
              v-model="auditFilters.search"
              type="text"
              placeholder="Search user, action, entity, IP..."
              class="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:ring-2 focus:ring-teal-500 min-h-[38px]"
            />
            <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>
        </div>

        <!-- Entity Filter -->
        <div class="w-44">
          <label class="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Entity</label>
          <select
            v-model="auditFilters.entity"
            @change="auditFilters.page = 1; fetchAuditLogs()"
            class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:ring-2 focus:ring-teal-500 min-h-[38px]"
          >
            <option value="">All Entities</option>
            <option value="lead">Lead</option>
            <option value="case">Case</option>
            <option value="task">Task</option>
            <option value="interaction">Interaction</option>
            <option value="export">Export</option>
            <option value="user">User</option>
            <option value="auth">Auth</option>
            <option value="settings">Settings</option>
            <option value="departments">Department</option>
            <option value="sources">Source</option>
            <option value="call-outcomes">Call Outcome</option>
          </select>
        </div>

        <!-- Action Filter -->
        <div class="w-52">
          <label class="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Action</label>
          <select
            v-model="auditFilters.action"
            @change="auditFilters.page = 1; fetchAuditLogs()"
            class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:ring-2 focus:ring-teal-500 min-h-[38px]"
          >
            <option value="">All Actions</option>
            <option value="LOGIN_SUCCESS">LOGIN_SUCCESS</option>
            <option value="LOGIN_FAILED">LOGIN_FAILED</option>
            <option value="LEAD_CREATED">LEAD_CREATED</option>
            <option value="LEAD_CONVERTED">LEAD_CONVERTED</option>
            <option value="CALL_LOGGED">CALL_LOGGED</option>
            <option value="CASE_STAGE_ADVANCED">CASE_STAGE_ADVANCED</option>
            <option value="TREATMENT_COMPLETED">TREATMENT_COMPLETED</option>
            <option value="CASE_CLOSED">CASE_CLOSED</option>
            <option value="PICKLIST_ITEM_CREATED">PICKLIST_ITEM_CREATED</option>
            <option value="PICKLIST_ITEM_UPDATED">PICKLIST_ITEM_UPDATED</option>
            <option value="PICKLIST_ITEM_DEACTIVATED">PICKLIST_ITEM_DEACTIVATED</option>
            <option value="PICKLIST_ITEM_DELETED">PICKLIST_ITEM_DELETED</option>
            <option value="SCOPE_DENIED">SCOPE_DENIED</option>
            <option value="PERMISSION_GRANTED">PERMISSION_GRANTED</option>
            <option value="EXPORT_REQUESTED">EXPORT_REQUESTED</option>
          </select>
        </div>

        <!-- Actions -->
        <div class="self-end flex items-center space-x-2">
          <button
            @click="resetAuditFilters"
            class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 min-h-[38px] transition-colors"
          >
            Reset
          </button>
          <button
            @click="fetchAuditLogs"
            :disabled="auditLoading"
            class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold min-h-[38px] transition-colors shadow-sm flex items-center gap-1.5"
          >
            <UIcon name="i-heroicons-arrow-path" :class="['w-3.5 h-3.5', auditLoading ? 'animate-spin' : '']" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <!-- Audit Logs Table Card -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center space-x-2">
            <span class="text-base font-semibold text-slate-900 dark:text-slate-100">Forensic Audit Trails</span>
            <span class="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              {{ auditTotal }} total records
            </span>
          </div>
          <span class="text-xs text-slate-400">Click any row to inspect detail payloads and diffs</span>
        </div>

        <!-- Loading spinner -->
        <div v-if="auditLoading" class="py-16 flex justify-center items-center">
          <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
        </div>

        <!-- Empty state -->
        <div v-else-if="filteredAuditLogs.length === 0" class="p-12 text-center text-slate-400">
          <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-slate-100 dark:bg-slate-700/60 flex items-center justify-center text-slate-400">
            <UIcon name="i-heroicons-document-text" class="w-6 h-6" />
          </div>
          <p class="text-sm font-semibold text-slate-700 dark:text-slate-200">No audit records found</p>
          <p class="text-xs text-slate-400 mt-1">Try resetting or broadening your filter criteria</p>
        </div>

        <!-- Table -->
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-700">
                <th class="py-3 px-4">Timestamp (Kolkata)</th>
                <th class="py-3 px-4">Action</th>
                <th class="py-3 px-4">Entity</th>
                <th class="py-3 px-4">Actor</th>
                <th class="py-3 px-4">IP Address</th>
                <th class="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
              <template v-for="log in filteredAuditLogs" :key="log.id">
                <tr
                  class="hover:bg-slate-50/70 dark:hover:bg-slate-700/40 cursor-pointer transition-colors"
                  @click="toggleAuditExpand(log.id)"
                >
                  <td class="py-3 px-4 text-slate-500 whitespace-nowrap font-mono">
                    {{ new Date(log.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) }}
                  </td>
                  <td class="py-3 px-4">
                    <span :class="['text-[11px] font-semibold px-2 py-0.5 rounded-md font-mono', getAuditBadgeClass(log.action)]">
                      {{ log.action }}
                    </span>
                  </td>
                  <td class="py-3 px-4 text-slate-700 dark:text-slate-300 font-semibold">
                    <span class="uppercase">{{ log.entity }}</span>
                    <span v-if="log.entityId" class="text-slate-400 font-mono ml-1">#{{ log.entityId }}</span>
                  </td>
                  <td class="py-3 px-4">
                    <div class="font-semibold text-slate-800 dark:text-slate-200">
                      {{ log.user?.name || log.user?.email || 'System' }}
                    </div>
                    <div v-if="log.user?.name && log.user?.email" class="text-[10px] text-slate-400">
                      {{ log.user.email }}
                    </div>
                  </td>
                  <td class="py-3 px-4 text-slate-400 font-mono">
                    {{ log.ip || '—' }}
                  </td>
                  <td class="py-3 px-4 text-right">
                    <button class="text-slate-400 hover:text-teal-600 transition-colors">
                      <UIcon
                        :name="expandedAuditIds.has(log.id) ? 'i-heroicons-chevron-up' : 'i-heroicons-chevron-down'"
                        class="w-4 h-4"
                      />
                    </button>
                  </td>
                </tr>

                <!-- Expanded Detail Drawer -->
                <tr v-if="expandedAuditIds.has(log.id)" class="bg-slate-50/80 dark:bg-slate-900/60">
                  <td colspan="6" class="p-4 border-t border-slate-100 dark:border-slate-800">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div class="text-[11px] font-semibold uppercase text-slate-400 mb-1">Forensic Metadata</div>
                        <div class="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-200 dark:border-slate-700 space-y-1 font-mono text-[11px]">
                          <div><span class="text-slate-400">Record ID:</span> <span class="text-slate-800 dark:text-slate-200 font-semibold">#{{ log.id }}</span></div>
                          <div><span class="text-slate-400">Timestamp UTC:</span> <span class="text-slate-600 dark:text-slate-300">{{ log.createdAt }}</span></div>
                          <div><span class="text-slate-400">Actor ID:</span> <span class="text-slate-600 dark:text-slate-300">{{ log.userId ? '#' + log.userId : 'System' }}</span></div>
                          <div><span class="text-slate-400">IP Address:</span> <span class="text-slate-600 dark:text-slate-300">{{ log.ip || 'Localhost / Internal' }}</span></div>
                          <div v-if="log.userAgent" class="truncate"><span class="text-slate-400">User Agent:</span> <span class="text-slate-600 dark:text-slate-300" :title="log.userAgent">{{ log.userAgent }}</span></div>
                        </div>
                      </div>
                      <div>
                        <div class="text-[11px] font-semibold uppercase text-slate-400 mb-1">State Mutation & Payload</div>
                        <div class="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-200 dark:border-slate-700 font-mono text-[11px] max-h-48 overflow-y-auto">
                          <pre v-if="log.details" class="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{{ JSON.stringify(log.details, null, 2) }}</pre>
                          <span v-else class="text-slate-400 italic">No additional mutation payload recorded</span>
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <!-- Pagination Controls -->
        <div class="p-3.5 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between text-xs">
          <span class="text-slate-500">
            Page {{ auditFilters.page }} of {{ auditTotalPages || 1 }}
          </span>
          <div class="flex items-center space-x-1.5">
            <button
              :disabled="auditFilters.page <= 1 || auditLoading"
              @click="auditFilters.page--; fetchAuditLogs()"
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Previous
            </button>
            <button
              :disabled="auditFilters.page >= auditTotalPages || auditLoading"
              @click="auditFilters.page++; fetchAuditLogs()"
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB: DATABASE & BACKUPS -->
    <div v-if="activeTab === 'backups' && canManageBackups" class="space-y-6">
      <!-- Database Health & Overview Banner -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Live Records Count -->
        <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Operational Data</span>
            <UIcon name="i-heroicons-building-office-2" class="w-4 h-4 text-slate-400" />
          </div>
          <div class="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {{ backupStats ? (backupStats.patientsCount + backupStats.casesCount + backupStats.leadsCount + backupStats.interactionsCount + backupStats.productsCount) : '...' }}
          </div>
          <p class="text-[11px] text-slate-400">
            {{ backupStats ? `${backupStats.patientsCount} patients · ${backupStats.casesCount} cases · ${backupStats.leadsCount} leads · ${backupStats.productsCount} products` : 'Loading statistics...' }}
          </p>
        </div>

        <!-- Database Storage Size -->
        <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="flex items-center justify-between text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
            <span>Database Size</span>
            <UIcon name="i-heroicons-circle-stack" class="w-4 h-4 text-teal-600 dark:text-teal-400" />
          </div>
          <div class="text-2xl font-bold text-teal-700 dark:text-teal-300">
            {{ backupStats?.estimatedSizeFormatted || '...' }}
          </div>
          <p class="text-[11px] text-slate-400">
            Across {{ backupStats?.totalTables || 35 }} relational schema tables
          </p>
        </div>

        <!-- Last Backup Status -->
        <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            <span>Last Snapshot</span>
            <UIcon name="i-heroicons-clock" class="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div class="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
            {{ backupStats?.lastBackupAt ? new Date(backupStats.lastBackupAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'short', timeStyle: 'short' }) : 'No backups yet' }}
          </div>
          <p class="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            {{ backupsList.length }} protected archives available
          </p>
        </div>

        <!-- Automated Protection Schedule -->
        <div class="p-4 rounded-2xl bg-gradient-to-br from-teal-500/10 to-emerald-500/10 border border-teal-200 dark:border-teal-800/60 shadow-2xs space-y-1">
          <div class="flex items-center justify-between text-xs font-semibold text-teal-800 dark:text-teal-300 uppercase tracking-wider">
            <span>Auto Protection</span>
            <UIcon name="i-heroicons-shield-check" class="w-4 h-4 text-teal-700 dark:text-teal-300" />
          </div>
          <div class="text-base font-bold text-teal-900 dark:text-teal-100">
            Daily @ 02:00 AM IST
          </div>
          <p class="text-[11px] text-teal-700/80 dark:text-teal-300/80 font-medium">
            7-day retention with auto-purge
          </p>
        </div>
      </div>

      <!-- Backups Table Card -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Disaster Recovery &amp; Backup Archives</span>
              <span class="text-xs px-2.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold">
                {{ backupsList.length }} archives
              </span>
            </h2>
            <p class="text-xs text-slate-400 mt-0.5">
              Compressed with gzip (.sql.gz) and verified with SHA-256 cryptographic signatures.
            </p>
          </div>

          <div class="flex items-center gap-2">
            <!-- Hidden file input for uploading backup -->
            <input
              type="file"
              ref="backupFileInput"
              accept=".sql.gz,.gz"
              class="hidden"
              @change="handleBackupUpload"
            />

            <button
              type="button"
              @click="fetchBackups"
              :disabled="backupsLoading"
              class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Refresh backups list"
            >
              <span :class="{'animate-spin': backupsLoading}">⟳</span>
              <span>Refresh</span>
            </button>

            <!-- Upload Backup Button -->
            <button
              type="button"
              @click="triggerFileInput"
              :disabled="isUploadingBackup || backupsLoading"
              class="px-3.5 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
              title="Upload a downloaded backup file (.sql.gz) from your computer"
            >
              <UIcon v-if="isUploadingBackup" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
              <UIcon v-else name="i-heroicons-arrow-up-tray" class="w-4 h-4" />
              <span>{{ isUploadingBackup ? 'Uploading File...' : 'Upload Backup' }}</span>
            </button>

            <button
              type="button"
              @click="triggerBackup"
              :disabled="creatingBackup"
              class="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <span v-if="creatingBackup" class="animate-spin">⟳</span>
              <span v-else>+</span>
              <span>Create Snapshot Now</span>
            </button>
          </div>
        </div>

        <!-- Loading spinner -->
        <div v-if="backupsLoading" class="py-16 flex flex-col justify-center items-center gap-2">
          <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
          <span class="text-xs text-slate-400">Loading backup archives...</span>
        </div>

        <!-- Empty state -->
        <div v-else-if="backupsList.length === 0" class="p-12 text-center text-slate-400 space-y-3">
          <div class="w-14 h-14 mx-auto rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400">
            <UIcon name="i-heroicons-circle-stack" class="w-7 h-7" />
          </div>
          <h3 class="text-sm font-semibold text-slate-700 dark:text-slate-200">No backup archives found</h3>
          <p class="text-xs text-slate-400 max-w-sm mx-auto">
            Click "Create Snapshot Now" to generate an immediate backup of the live database, or upload an existing .sql.gz backup file.
          </p>
          <div class="flex items-center justify-center gap-3">
            <button
              type="button"
              @click="triggerBackup"
              :disabled="creatingBackup"
              class="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              Create First Backup
            </button>
            <button
              type="button"
              @click="triggerFileInput"
              :disabled="isUploadingBackup"
              class="min-h-[44px] px-5 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold shadow-xs transition-colors"
            >
              Upload Backup File
            </button>
          </div>
        </div>

        <!-- Table -->
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-700">
                <th class="py-3 px-4">Backup Archive</th>
                <th class="py-3 px-4">Type</th>
                <th class="py-3 px-4">Size</th>
                <th class="py-3 px-4">Created Date (IST)</th>
                <th class="py-3 px-4">SHA-256 Checksum</th>
                <th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
              <tr
                v-for="b in backupsList"
                :key="b.filename"
                class="hover:bg-slate-50/80 dark:hover:bg-slate-750 transition-colors"
              >
                <td class="py-3.5 px-4 font-mono font-medium text-slate-900 dark:text-slate-100">
                  <div class="flex items-center gap-2">
                    <UIcon name="i-heroicons-archive-box" class="w-4 h-4 text-slate-400" />
                    <span>{{ b.filename }}</span>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <span
                    v-if="b.type === 'automated'"
                    class="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                  >
                    Automated (02:00)
                  </span>
                  <span
                    v-else-if="b.type === 'rollback'"
                    class="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60"
                  >
                    Pre-Restore Rollback
                  </span>
                  <span
                    v-else-if="b.type === 'uploaded'"
                    class="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60"
                  >
                    Uploaded Backup
                  </span>
                  <span
                    v-else
                    class="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60"
                  >
                    Manual Snapshot
                  </span>
                </td>
                <td class="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                  {{ b.sizeFormatted }}
                </td>
                <td class="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                  {{ new Date(b.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'medium' }) }}
                </td>
                <td class="py-3.5 px-4 font-mono text-[11px] text-slate-400 max-w-[140px] truncate" :title="b.sha256">
                  {{ b.sha256 ? b.sha256.slice(0, 16) + '...' : 'Verified' }}
                </td>
                <td class="py-3.5 px-4 text-right">
                  <div class="flex items-center justify-end gap-2">
                    <!-- Download Button -->
                    <button
                      type="button"
                      @click="downloadBackup(b.filename)"
                      class="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1 transition-colors"
                      title="Download backup file to local computer"
                    >
                      <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" />
                      <span>Download</span>
                    </button>

                    <!-- Restore Button -->
                    <button
                      type="button"
                      @click="openRestoreModal(b)"
                      class="min-h-[36px] px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50/50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-semibold text-xs flex items-center gap-1 transition-colors"
                      title="Safely restore database from this backup"
                    >
                      <UIcon name="i-heroicons-arrow-path" class="w-4 h-4" />
                      <span>Restore</span>
                    </button>

                    <!-- Delete Button -->
                    <button
                      type="button"
                      @click="deleteBackupArchive(b)"
                      class="min-h-[36px] px-2.5 py-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/40 text-slate-400 hover:text-rose-600 transition-colors"
                      title="Permanently delete this backup archive"
                    >
                      <UIcon name="i-heroicons-trash" class="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB: ROLES & PERMISSIONS -->
    <div v-if="activeTab === 'roles' && canManageRoles" class="space-y-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">System Roles &amp; Module Access</h2>
            <p class="text-xs text-slate-500 mt-0.5">
              Create custom roles (e.g. Dashboard &amp; Reports Only, Product Fulfillment) and configure module-level permissions.
            </p>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th class="py-3 px-4">Role Name</th>
                <th class="py-3 px-4">Code</th>
                <th class="py-3 px-4">Phone Masking</th>
                <th class="py-3 px-4">Permissions</th>
                <th class="py-3 px-4">Users</th>
                <th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700 text-sm">
              <tr v-for="r in rbacRoles" :key="r.id" class="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                <td class="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">{{ r.name }}</td>
                <td class="py-3 px-4 font-mono text-xs text-slate-500">{{ r.code }}</td>
                <td class="py-3 px-4">
                  <span
                    :class="r.maskPhone ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'"
                    class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                  >
                    {{ r.maskPhone ? 'Masked' : 'Visible' }}
                  </span>
                </td>
                <td class="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                  {{ (r.permissions || []).length }} enabled
                </td>
                <td class="py-3 px-4 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {{ r.userCount ?? 0 }}
                </td>
                <td class="py-3 px-4 text-right">
                  <button
                    @click="openEditRoleModal(r)"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors"
                  >
                    Configure Access
                  </button>
                </td>
              </tr>
              <tr v-if="rbacRoles.length === 0">
                <td colspan="6" class="py-8 text-center text-xs text-slate-400">Loading roles...</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB: PIPELINES MANAGEMENT -->
    <div v-if="activeTab === 'pipelines' && canManagePipelines" class="space-y-6">
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Clinical Care Pipelines &amp; Stage Access</h2>
          <p class="text-xs text-slate-500 mt-0.5">
            Configure pathway visibility, stage labels, stage ordering, and role restrictions. All changes are audit-logged.
          </p>
        </div>
        <div class="flex items-center flex-wrap gap-2">
          <button
            type="button"
            @click="openAddPathwayModal"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold shadow-sm"
          >
            <UIcon name="i-heroicons-plus" class="w-4 h-4" />
            <span>Add Pathway</span>
          </button>
          <button
            type="button"
            @click="resetPipelineDefaults"
            class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            @click="savePipelineConfig"
            :disabled="savingPipelines"
            class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            {{ savingPipelines ? 'Saving...' : 'Save Pipeline Configuration' }}
          </button>
        </div>
      </div>

      <div v-if="pipelineSaveMessage" class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
        {{ pipelineSaveMessage }}
      </div>

      <div class="space-y-5">
        <div
          v-for="pathway in pipelineConfig"
          :key="pathway.key"
          class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
        >
          <div class="p-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-center gap-3 flex-1 flex-wrap">
              <span class="text-xl">{{ pathway.icon || '📋' }}</span>
              <input
                v-model="pathway.label"
                type="text"
                class="min-h-[38px] px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-slate-100 w-full max-w-sm focus:ring-2 focus:ring-teal-500"
              />
              <span class="text-[11px] font-mono text-slate-400">{{ pathway.key }}</span>
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide"
                :class="isSystemPathway(pathway.key)
                  ? 'bg-slate-200/70 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  : 'bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'"
              >
                {{ isSystemPathway(pathway.key) ? 'System' : 'Custom' }}
              </span>
            </div>
            <div class="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                @click="openAddStageModal(pathway)"
                class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-semibold"
              >
                <UIcon name="i-heroicons-plus" class="w-3.5 h-3.5" />
                <span>Add Stage</span>
              </button>
              <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input v-model="pathway.active" type="checkbox" class="rounded text-teal-600 focus:ring-teal-500" />
                <span :class="pathway.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'">
                  {{ pathway.active ? 'Active Pathway' : 'Inactive' }}
                </span>
              </label>
              <button
                v-if="!isSystemPathway(pathway.key)"
                type="button"
                @click="confirmDeletePathway(pathway)"
                class="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                title="Remove custom pathway (older case records remain intact)"
              >
                <UIcon name="i-heroicons-trash" class="w-4 h-4" />
              </button>
              <span
                v-else
                class="p-1.5 text-slate-400"
                title="Built-in system pathway: uncheck Active Pathway to hide without affecting older data"
              >
                <UIcon name="i-heroicons-lock-closed" class="w-4 h-4" />
              </span>
            </div>
          </div>

          <div class="divide-y divide-slate-100 dark:divide-slate-700">
            <div
              v-if="!pathway.stages || pathway.stages.length === 0"
              class="p-6 text-center text-xs text-slate-400"
            >
              No stages configured yet. Click <span class="font-semibold text-teal-600">+ Add Stage</span> above to add one.
            </div>
            <div
              v-for="(stage, idx) in pathway.stages"
              :key="stage.key"
              class="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-700/20"
            >
              <div class="flex items-center gap-2.5 flex-1">
                <div class="flex flex-col gap-0.5">
                  <button
                    type="button"
                    @click="movePipelineStage(pathway.key, idx, -1)"
                    :disabled="idx === 0"
                    class="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-600 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-700"
                    title="Move Up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    @click="movePipelineStage(pathway.key, idx, 1)"
                    :disabled="idx === pathway.stages.length - 1"
                    class="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-600 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-700"
                    title="Move Down"
                  >
                    ↓
                  </button>
                </div>
                <input
                  v-model="stage.label"
                  type="text"
                  class="min-h-[36px] px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 w-full max-w-xs focus:ring-2 focus:ring-teal-500"
                />
                <span class="text-[10px] font-mono text-slate-400 hidden sm:inline">{{ stage.key }}</span>
                <span
                  v-if="!isSystemStage(stage.key)"
                  class="px-1.5 py-0.5 rounded-full text-[9px] font-semibold uppercase bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 hidden sm:inline"
                >
                  Custom
                </span>
              </div>

              <div class="flex items-center flex-wrap gap-3">
                <div class="flex items-center gap-2">
                  <span class="text-[11px] text-slate-400 font-medium whitespace-nowrap">Allowed Roles:</span>
                  <button
                    type="button"
                    @click="openStageRolesModal(pathway, stage)"
                    class="inline-flex items-center justify-between gap-2 min-h-[34px] min-w-[210px] max-w-[260px] px-3 py-1 rounded-xl border text-xs font-medium transition-colors text-left"
                    :class="stage.allowedRoles && stage.allowedRoles.length > 0
                      ? 'bg-teal-50/70 border-teal-200 text-teal-800 hover:bg-teal-100/70 dark:bg-teal-950/50 dark:border-teal-800 dark:text-teal-300'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'"
                    :title="stage.allowedRoles && stage.allowedRoles.length > 0
                      ? stage.allowedRoles.map((c) => roles.find((r) => r.code === c)?.name || c).join(', ')
                      : 'All permitted roles can use this stage'"
                  >
                    <span class="truncate">{{ formatAllowedRolesSummary(stage.allowedRoles) }}</span>
                    <UIcon name="i-heroicons-chevron-down" class="w-3.5 h-3.5 shrink-0 opacity-60" />
                  </button>
                </div>

                <label class="flex items-center gap-1.5 text-xs font-semibold cursor-pointer min-w-[78px]">
                  <input v-model="stage.active" type="checkbox" class="rounded text-teal-600 focus:ring-teal-500" />
                  <span :class="stage.active ? 'text-emerald-600' : 'text-slate-400'">
                    {{ stage.active ? 'Enabled' : 'Hidden' }}
                  </span>
                </label>

                <button
                  v-if="!isSystemStage(stage.key)"
                  type="button"
                  @click="removeCustomStage(pathway.key, stage.key)"
                  class="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  title="Remove custom stage (older case records remain intact)"
                >
                  <UIcon name="i-heroicons-trash" class="w-4 h-4" />
                </button>
                <span
                  v-else
                  class="p-1.5 text-slate-300 dark:text-slate-600"
                  title="Built-in stage: uncheck Enabled to hide without affecting older data"
                >
                  <UIcon name="i-heroicons-lock-closed" class="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB: ROOMS & BEDS MANAGEMENT -->
    <div v-if="activeTab === 'rooms' && canManageRooms" class="space-y-6">
      <!-- Sub-View Switcher -->
      <div class="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <button
          type="button"
          @click="roomsSubView = 'rooms'"
          :class="[
            'px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer',
            roomsSubView === 'rooms'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          ]"
        >
          Rooms &amp; Live Beds ({{ roomsList.length }})
        </button>
        <button
          type="button"
          @click="roomsSubView = 'types'"
          :class="[
            'px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer',
            roomsSubView === 'types'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          ]"
        >
          Room Types ({{ roomTypes.length }})
        </button>
      </div>

      <!-- Room Types Section -->
      <div v-if="roomsSubView === 'types'" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Room Types</h2>
            <p class="text-xs text-slate-500 mt-0.5">Define ward/room categories (e.g. General Ward, Semi-Private, Private Room, Suite).</p>
          </div>
          <button
            type="button"
            @click="openAddRoomTypeModal()"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm"
          >
            <UIcon name="i-heroicons-plus" class="w-4 h-4" />
            <span>Add Room Type</span>
          </button>
        </div>

        <div v-if="roomTypes.length === 0" class="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
          No room types configured yet. Click <strong>+ Add Room Type</strong> to create one.
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div
            v-for="rt in roomTypes"
            :key="rt.id"
            class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 flex items-start justify-between gap-2"
          >
            <div class="min-w-0">
              <div class="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">{{ rt.name }}</div>
              <div class="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                <span v-if="rt.dailyRate">₹{{ Number(rt.dailyRate).toLocaleString('en-IN') }}/day</span>
                <span v-else>No daily rate</span>
                <span>•</span>
                <span>{{ rt._count?.rooms || 0 }} room(s)</span>
              </div>
              <p v-if="rt.description" class="text-[11px] text-slate-400 mt-1 truncate">{{ rt.description }}</p>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" @click="openAddRoomTypeModal(rt)" class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700" title="Edit">
                <UIcon name="i-heroicons-pencil-square" class="w-4 h-4" />
              </button>
              <button type="button" @click="deleteRoomType(rt)" class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40" title="Delete">
                <UIcon name="i-heroicons-trash" class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Rooms & Beds Inventory Section -->
      <template v-if="roomsSubView === 'rooms'">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <p class="text-[11px] font-semibold text-slate-400 uppercase">Total Beds</p>
            <p class="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">{{ bedStats.total }}</p>
          </div>
          <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <p class="text-[11px] font-semibold text-slate-400 uppercase">Available</p>
            <p class="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 mt-1">{{ bedStats.available }}</p>
          </div>
          <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <p class="text-[11px] font-semibold text-slate-400 uppercase">Occupied</p>
            <p class="text-2xl font-semibold text-amber-600 dark:text-amber-400 mt-1">{{ bedStats.occupied }}</p>
          </div>
          <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <p class="text-[11px] font-semibold text-slate-400 uppercase">Maintenance</p>
            <p class="text-2xl font-semibold text-slate-500 mt-1">{{ bedStats.maintenance }}</p>
          </div>
        </div>

        <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Rooms &amp; Live Bed Availability</h2>
            <p class="text-xs text-slate-500 mt-0.5">Beds are automatically marked Occupied on IPD admission and released upon Discharge.</p>
          </div>
          <div class="flex items-center flex-wrap gap-2">
            <select
              v-model="roomFilterBranchId"
              class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-medium"
            >
              <option value="">All Branches</option>
              <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
            <select
              v-model="roomFilterTypeId"
              class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-medium"
            >
              <option value="">All Room Types</option>
              <option v-for="rt in roomTypes" :key="rt.id" :value="rt.id">{{ rt.name }}</option>
            </select>
            <button
              type="button"
              @click="openAddRoomModal"
              :disabled="roomTypes.length === 0"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              <UIcon name="i-heroicons-plus" class="w-4 h-4" />
              <span>Add Room</span>
            </button>
          </div>
        </div>

        <div v-if="loadingRooms" class="py-8 text-center text-xs text-slate-400">Loading rooms &amp; beds...</div>
        <div v-else-if="filteredRooms.length === 0" class="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
          No rooms found. Add a Room Type above first, then click <strong>+ Add Room</strong>.
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="room in filteredRooms"
            :key="room.id"
            class="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
          >
            <div class="p-3.5 bg-slate-50/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 flex-wrap">
                <span class="font-semibold text-sm text-slate-900 dark:text-slate-100">Room {{ room.roomNumber }}</span>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                  {{ room.roomType?.name }}
                </span>
                <span v-if="room.floor" class="text-xs text-slate-500">Floor: {{ room.floor }}</span>
                <span class="text-xs text-slate-400">• {{ room.branch?.name }}</span>
              </div>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  @click="openAddBedModal(room)"
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-semibold"
                >
                  <UIcon name="i-heroicons-plus" class="w-3.5 h-3.5" />
                  <span>Add Bed</span>
                </button>
                <button
                  type="button"
                  @click="deleteRoom(room)"
                  class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  title="Delete Room"
                >
                  <UIcon name="i-heroicons-trash" class="w-4 h-4" />
                </button>
              </div>
            </div>

            <div class="p-3.5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
              <div
                v-for="b in room.beds"
                :key="b.id"
                :class="[
                  'p-3 rounded-xl border text-xs flex flex-col justify-between gap-2',
                  b.status === 'available'
                    ? 'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800'
                    : b.status === 'occupied'
                    ? 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800'
                    : 'bg-slate-100 border-slate-200 dark:bg-slate-800 dark:border-slate-700'
                ]"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <UIcon name="i-heroicons-home-modern" class="w-4 h-4 text-slate-400" />
                    <span>{{ b.bedLabel }}</span>
                  </span>
                  <span
                    :class="[
                      'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase',
                      b.status === 'available'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                        : b.status === 'occupied'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                    ]"
                  >
                    {{ b.status }}
                  </span>
                </div>

                <div v-if="b.occupiedByCase" class="text-[11px] text-amber-900 dark:text-amber-200 font-medium truncate">
                  Patient: {{ b.occupiedByCase.patient?.name }} ({{ b.occupiedByCase.patient?.patientCode }})
                </div>

                <div v-if="b.status !== 'occupied'" class="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                  <button
                    type="button"
                    @click="toggleBedMaintenance(b)"
                    class="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                  >
                    {{ b.status === 'maintenance' ? 'Mark Available' : 'Set Maintenance' }}
                  </button>
                  <button
                    type="button"
                    @click="deleteBed(b)"
                    class="text-[11px] text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </template>
    </div>

    <!-- MODAL: ADD / EDIT ROOM TYPE -->
    <div v-if="showRoomTypeModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">{{ editingRoomTypeId ? 'Edit Room Type' : 'Add Room Type' }}</h3>
          <button type="button" @click="showRoomTypeModal = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>
        <div v-if="roomTypeError" class="p-2.5 rounded-xl bg-rose-50 text-xs text-rose-700 font-medium">{{ roomTypeError }}</div>
        <form @submit.prevent="saveRoomType" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Room Type Name *</label>
            <input v-model="roomTypeForm.name" type="text" required placeholder="e.g. Private Room, General Ward, Suite" class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Daily Rate (₹, Optional)</label>
            <input v-model.number="roomTypeForm.dailyRate" type="number" min="0" placeholder="e.g. 2500" class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description (Optional)</label>
            <input v-model="roomTypeForm.description" type="text" placeholder="e.g. AC single room with attendant bed" class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button type="button" @click="showRoomTypeModal = false" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" :disabled="savingRoomType" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50">{{ savingRoomType ? 'Saving...' : 'Save Room Type' }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL: ADD ROOM -->
    <div v-if="showRoomModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">Add Room &amp; Beds</h3>
          <button type="button" @click="showRoomModal = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>
        <div v-if="roomModalError" class="p-2.5 rounded-xl bg-rose-50 text-xs text-rose-700 font-medium">{{ roomModalError }}</div>
        <form @submit.prevent="saveRoom" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Branch *</label>
            <select v-model="roomForm.branchId" required class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm">
              <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Room Type *</label>
            <select v-model="roomForm.roomTypeId" required class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm">
              <option v-for="rt in roomTypes" :key="rt.id" :value="rt.id">{{ rt.name }}</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Room Number / Name *</label>
              <input v-model="roomForm.roomNumber" type="text" required placeholder="e.g. 104, GW-1" class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Floor</label>
              <input v-model="roomForm.floor" type="text" placeholder="e.g. 1st Floor" class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Beds (comma-separated) *</label>
            <input v-model="roomForm.bedLabelsText" type="text" required placeholder="e.g. Bed A, Bed B" class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button type="button" @click="showRoomModal = false" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" :disabled="savingRoom" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50">{{ savingRoom ? 'Saving...' : 'Create Room' }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL: ADD BED TO ROOM -->
    <div v-if="showAddBedModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">Add Bed — Room {{ targetRoomForBed?.roomNumber }}</h3>
          <button type="button" @click="showAddBedModal = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>
        <div v-if="bedModalError" class="p-2.5 rounded-xl bg-rose-50 text-xs text-rose-700 font-medium">{{ bedModalError }}</div>
        <form @submit.prevent="saveNewBed" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Bed Label *</label>
            <input v-model="newBedLabel" type="text" required placeholder="e.g. Bed C" class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm" />
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button type="button" @click="showAddBedModal = false" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" :disabled="savingBed" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50">{{ savingBed ? 'Adding...' : 'Add Bed' }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL: PIPELINE STAGE ALLOWED ROLES -->
    <div
      v-if="editingStageRoles"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-700">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 shrink-0">
          <div>
            <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">
              Allowed Roles — {{ editingStageRoles.stageLabel }}
            </h3>
            <p class="text-xs text-slate-500">
              {{ editingStageRoles.pathwayLabel }} · Leave all unchecked to allow all permitted roles
            </p>
          </div>
          <button
            type="button"
            @click="editingStageRoles = null"
            class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div class="flex items-center justify-between gap-2 py-2.5 border-b border-slate-100 dark:border-slate-700 shrink-0 text-xs">
          <span class="text-slate-500 font-medium">
            {{ editingStageRoles.allowedRoles.length === 0 ? 'Currently: All permitted roles' : `${editingStageRoles.allowedRoles.length} role(s) selected` }}
          </span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="editingStageRoles.allowedRoles = []"
              class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 font-medium"
            >
              Allow All
            </button>
            <button
              type="button"
              @click="editingStageRoles.allowedRoles = roles.map((r) => r.code)"
              class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 font-medium"
            >
              Select All
            </button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto py-3 pr-1">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label
              v-for="r in roles"
              :key="r.code"
              class="flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors"
              :class="editingStageRoles.allowedRoles.includes(r.code)
                ? 'bg-teal-50 border-teal-300 text-teal-800 dark:bg-teal-950/60 dark:border-teal-700 dark:text-teal-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'"
            >
              <input
                type="checkbox"
                :checked="editingStageRoles.allowedRoles.includes(r.code)"
                @change="toggleStageRole(r.code)"
                class="rounded text-teal-600 focus:ring-teal-500"
              />
              <span class="truncate">{{ r.name }}</span>
            </label>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700 shrink-0">
          <button
            type="button"
            @click="editingStageRoles = null"
            class="px-4 py-2 min-h-[40px] rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="applyStageRoles"
            class="px-5 py-2 min-h-[40px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition-colors shadow-sm shadow-teal-600/20"
          >
            Apply Roles
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: ADD PIPELINE PATHWAY -->
    <div
      v-if="showAddPathwayModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">Add Clinical Pathway</h3>
          <button type="button" @click="showAddPathwayModal = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div v-if="pipelineModalError" class="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
          {{ pipelineModalError }}
        </div>

        <form @submit.prevent="createPathway" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Pathway Name *</label>
            <input
              v-model="newPathwayForm.label"
              @input="syncNewPathwayKey"
              type="text"
              required
              placeholder="e.g. Rehabilitation & Physio"
              class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Pathway Key * <span class="text-[11px] font-normal text-slate-400">(immutable identifier)</span>
            </label>
            <input
              v-model="newPathwayForm.key"
              type="text"
              required
              pattern="[a-z0-9_]+"
              placeholder="e.g. rehab_physio"
              class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Icon</label>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="ico in ['🏥', '🌿', '🩺', '💊', '🧪', '🧘', '🦴', '❤️', '📋']"
                :key="ico"
                type="button"
                @click="newPathwayForm.icon = ico"
                class="w-9 h-9 rounded-xl border text-lg flex items-center justify-center transition-colors"
                :class="newPathwayForm.icon === ico
                  ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/60'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'"
              >
                {{ ico }}
              </button>
            </div>
          </div>

          <label class="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer pt-1">
            <input v-model="newPathwayForm.includeStarterStages" type="checkbox" class="rounded text-teal-600 focus:ring-teal-500" />
            <span>Include starter stages (Visited, In Treatment, Completed)</span>
          </label>

          <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button type="button" @click="showAddPathwayModal = false" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700">
              Cancel
            </button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">
              Add Pathway
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL: ADD STAGE TO PATHWAY -->
    <div
      v-if="showAddStageModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <div>
            <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">Add Pipeline Stage</h3>
            <p class="text-xs text-slate-500">{{ newStageForm.pathwayLabel }}</p>
          </div>
          <button type="button" @click="showAddStageModal = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div v-if="pipelineModalError" class="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
          {{ pipelineModalError }}
        </div>

        <form @submit.prevent="createStage" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Stage Name *</label>
            <input
              v-model="newStageForm.label"
              @input="syncNewStageKey"
              type="text"
              required
              placeholder="e.g. Insurance Pre-Auth"
              class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Stage Key * <span class="text-[11px] font-normal text-slate-400">(immutable identifier)</span>
            </label>
            <input
              v-model="newStageForm.key"
              type="text"
              required
              pattern="[a-z0-9_]+"
              placeholder="e.g. insurance_pre_auth"
              class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button type="button" @click="showAddStageModal = false" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700">
              Cancel
            </button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">
              Add Stage
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL: CONFIRM REMOVE CUSTOM PATHWAY -->
    <div
      v-if="deletingCustomPathway"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">
          Remove Custom Pathway?
        </h3>
        <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Removing <strong>{{ deletingCustomPathway.label }}</strong> (<code class="font-mono">{{ deletingCustomPathway.key }}</code>) only removes it from active pipeline configuration. All older case records in the database remain completely intact.
        </p>
        <div class="flex items-center justify-end gap-2 pt-2">
          <button type="button" @click="deletingCustomPathway = null" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700">
            Cancel
          </button>
          <button type="button" @click="executeDeletePathway" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold">
            Remove Pathway
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: CREATE / EDIT ROLE & PERMISSIONS -->
    <div
      v-if="showRoleModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {{ isEditingRole ? `Configure Role: ${roleForm.name}` : 'Create Custom Role' }}
            </h3>
            <p class="text-xs text-slate-500">Assign module access and data visibility scope for this role</p>
          </div>
          <button
            @click="showRoleModal = false"
            class="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="saveRole" class="flex-1 overflow-y-auto space-y-5 pr-1">
          <div v-if="roleModalError" class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {{ roleModalError }}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Role Name <span class="text-rose-500">*</span>
              </label>
              <input
                v-model="roleForm.name"
                type="text"
                required
                placeholder="e.g. Dashboard & Reports Only"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Role Code <span class="text-rose-500">*</span>
              </label>
              <input
                v-model="roleForm.code"
                type="text"
                :disabled="isEditingRole"
                required
                placeholder="e.g. report_viewer"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500 disabled:opacity-60"
              />
            </div>
            <div class="flex items-end pb-1.5">
              <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input v-model="roleForm.maskPhone" type="checkbox" class="rounded text-teal-600 focus:ring-teal-500" />
                <span>Mask Patient Phone Numbers</span>
              </label>
            </div>
          </div>

          <div class="space-y-4">
            <div
              v-for="grp in permissionGroups"
              :key="grp.group"
              class="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            >
              <div class="px-4 py-2.5 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">{{ grp.group }}</span>
                <div class="flex items-center gap-2 text-[11px]">
                  <button type="button" @click="setGroupPermissions(grp.items, 'all')" class="text-teal-600 hover:underline font-semibold">Select All</button>
                  <span class="text-slate-300">|</span>
                  <button type="button" @click="setGroupPermissions(grp.items, null)" class="text-slate-500 hover:underline">Clear</button>
                </div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 p-3">
                <div
                  v-for="item in grp.items"
                  :key="item.permission"
                  class="flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-100 dark:border-slate-700/70 bg-white dark:bg-slate-900/30"
                >
                  <label class="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      :checked="!!roleForm.permissionMap[item.permission]"
                      @change="toggleRolePermission(item.permission)"
                      class="mt-0.5 rounded text-teal-600 focus:ring-teal-500"
                    />
                    <div class="min-w-0">
                      <div class="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{{ item.label }}</div>
                      <div class="text-[10px] text-slate-400 truncate">{{ item.description }}</div>
                    </div>
                  </label>
                  <select
                    v-if="roleForm.permissionMap[item.permission]"
                    v-model="roleForm.permissionMap[item.permission]"
                    class="text-[11px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 font-semibold"
                  >
                    <option value="own">Own</option>
                    <option value="team">Team</option>
                    <option value="branch">Branch</option>
                    <option value="all">All</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              @click="showRoleModal = false"
              class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="savingRole"
              class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
            >
              {{ savingRole ? 'Saving...' : (isEditingRole ? 'Save Role Permissions' : 'Create Role') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL: ADD / EDIT PICKLIST OPTION -->
    <div
      v-if="showPicklistModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {{ isEditingPicklist ? 'Edit Picklist Option' : 'Add New Picklist Option' }}
            </h3>
            <p class="text-xs text-slate-500">{{ currentPicklistMeta?.label }}</p>
          </div>
          <button
            @click="showPicklistModal = false"
            class="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="savePicklistItem" class="space-y-4">
          <!-- Code -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Code <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="picklistForm.code"
              type="text"
              :disabled="isEditingPicklist"
              required
              placeholder="e.g. WHATSAPP_LEAD"
              class="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-teal-500 disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800"
            />
            <p class="text-[11px] text-slate-400 mt-1">Unique alphanumeric uppercase key used in system logic</p>
          </div>

          <!-- Label -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Label <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="picklistForm.labelEn"
              type="text"
              required
              placeholder="e.g. WhatsApp Inbound"
              class="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <!-- Scope (Call Outcomes only) -->
          <div v-if="selectedPicklistType === 'call-outcomes'">
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Applicable Scope
            </label>
            <select
              v-model="picklistForm.scope"
              class="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-teal-500"
            >
              <option value="both">Both (Treatment & Product Leads)</option>
              <option value="treatment">Treatment Leads Only</option>
              <option value="product">Product Leads Only</option>
            </select>
          </div>

          <!-- Sort Order & Active Flag -->
          <div class="grid grid-cols-2 gap-4 items-center">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sort Order
              </label>
              <input
                v-model.number="picklistForm.sort"
                type="number"
                min="0"
                class="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>

            <div class="pt-5">
              <label class="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  v-model="picklistForm.active"
                  type="checkbox"
                  class="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 border-slate-300"
                />
                <span class="text-xs font-semibold text-slate-700 dark:text-slate-300">Active status</span>
              </label>
            </div>
          </div>

          <!-- Error Alert -->
          <div v-if="picklistModalError" class="p-3 rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 text-xs border border-rose-200">
            {{ picklistModalError }}
          </div>

          <!-- Actions -->
          <div class="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              @click="showPicklistModal = false"
              class="px-4 py-2 min-h-[44px] rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="savingPicklist"
              class="inline-flex items-center gap-1.5 px-5 py-2 min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50 transition-colors shadow-sm shadow-teal-600/20"
            >
              <UIcon v-if="savingPicklist" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
              <span>{{ savingPicklist ? 'Saving...' : (isEditingPicklist ? 'Update Option' : 'Create Option') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL: DELETE / DEACTIVATE CONFIRMATION -->
    <div
      v-if="deletingPicklistItem"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div class="flex items-center space-x-3 text-rose-600 dark:text-rose-400">
          <div class="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center flex-shrink-0">
            <UIcon name="i-heroicons-exclamation-triangle" class="w-6 h-6" />
          </div>
          <div>
            <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">
              {{ picklistDeleteInUse ? 'Cannot Delete Referenced Option' : 'Delete Picklist Option' }}
            </h3>
            <p class="text-xs text-slate-500">{{ currentPicklistMeta?.label }}</p>
          </div>
        </div>

        <!-- Normal confirmation state -->
        <div v-if="!picklistDeleteInUse" class="space-y-2 text-xs text-slate-600 dark:text-slate-300">
          <p>
            Are you sure you want to delete <strong class="text-slate-900 dark:text-slate-100 font-semibold">{{ deletingPicklistItem.labelEn }}</strong> (<span class="font-mono text-slate-500">{{ deletingPicklistItem.code }}</span>)?
          </p>
          <p class="text-slate-400">
            If this option is already referenced by existing leads or cases, the system will prevent data loss and offer to deactivate it instead.
          </p>
        </div>

        <!-- In-Use conflict state -->
        <div v-else class="space-y-3">
          <div class="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 space-y-1">
            <div class="font-semibold">Option In Use ({{ picklistInUseCount }} records)</div>
            <p>
              This option is referenced by historical records. Permanently deleting it would break database relationships.
            </p>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Would you like to <strong>deactivate</strong> this option instead? Inactive options remain safely linked to existing records but won't appear in new dropdowns.
          </p>
        </div>

        <!-- Error display if any -->
        <div v-if="picklistDeleteError" class="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200">
          {{ picklistDeleteError }}
        </div>

        <!-- Modal Actions -->
        <div class="flex items-center justify-end space-x-2 pt-2">
          <button
            type="button"
            @click="deletingPicklistItem = null; picklistDeleteInUse = false; picklistDeleteError = null"
            class="px-4 py-2 min-h-[44px] rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            Cancel
          </button>
          
          <!-- If in use, offer Deactivate button -->
          <button
            v-if="picklistDeleteInUse"
            type="button"
            @click="executeDeletePicklistItem(true)"
            :disabled="deletingPicklistLoading"
            class="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm disabled:opacity-50 transition-colors shadow-sm"
          >
            <UIcon v-if="deletingPicklistLoading" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
            <span>{{ deletingPicklistLoading ? 'Deactivating...' : 'Deactivate Option' }}</span>
          </button>

          <!-- Normal delete button -->
          <button
            v-else
            type="button"
            @click="executeDeletePicklistItem(false)"
            :disabled="deletingPicklistLoading"
            class="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm disabled:opacity-50 transition-colors shadow-sm"
          >
            <UIcon v-if="deletingPicklistLoading" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
            <span>{{ deletingPicklistLoading ? 'Deleting...' : 'Delete Permanently' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: DEACTIVATE & REASSIGN WIZARD FOR USERS -->
    <div
      v-if="deactivatingUser"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Deactivate User: {{ deactivatingUser.name }}
        </h3>
        <p class="text-xs text-slate-500">
          Reassign open leads, cases, and tasks currently owned by this user to another active colleague.
        </p>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Reassign Open Records To
          </label>
          <select
            v-model="reassignTargetUserId"
            class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
          >
            <option :value="null">Do not reassign (Leave unassigned)</option>
            <option
              v-for="target in eligibleTargets"
              :key="target.id"
              :value="target.id"
            >
              {{ target.name }} ({{ target.role?.name }})
            </option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Reason for Deactivation
          </label>
          <textarea
            v-model="deactivationReason"
            rows="2"
            placeholder="e.g. Employee resignation or role transition"
            class="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
          ></textarea>
        </div>

        <div class="flex items-center justify-end space-x-2 pt-2">
          <button
            @click="deactivatingUser = null"
            class="px-4 py-2 min-h-[44px] rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            @click="confirmDeactivation"
            :disabled="!deactivationReason"
            class="px-4 py-2 min-h-[44px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm disabled:opacity-50 transition-colors shadow-sm"
          >
            Confirm Deactivation
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: ADD / EDIT USER -->
    <div
      v-if="showUserModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-700">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 shrink-0">
          <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UIcon :name="isEditingUser ? 'i-heroicons-pencil-square' : 'i-heroicons-user-plus'" class="w-5 h-5 text-teal-600" />
            <span>{{ isEditingUser ? `Edit User: ${userForm.name}` : 'Add New User' }}</span>
          </h3>
          <button
            type="button"
            @click="showUserModal = false"
            class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div v-if="userModalError" class="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium shrink-0">
          {{ userModalError }}
        </div>

        <form @submit.prevent="saveUser" class="flex flex-col flex-1 min-h-0 mt-4">
          <div class="flex-1 overflow-y-auto space-y-4 pr-1">
          <!-- Name & Email -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                v-model="userForm.name"
                type="text"
                required
                placeholder="e.g. Dr. Ramesh Kumar"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address *
              </label>
              <input
                v-model="userForm.email"
                type="email"
                required
                placeholder="name@hospital.test"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <!-- Mobile & Role -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Mobile Number *
              </label>
              <input
                v-model="userForm.mobile"
                type="tel"
                required
                placeholder="+919800000000"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Role *
              </label>
              <select
                v-model="userForm.roleId"
                required
                :disabled="isEditingUser && isSoleManagingDirector(editingUser)"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option :value="null" disabled>Select a role...</option>
                <option v-for="r in roles" :key="r.id" :value="r.id">
                  {{ r.name || r.code }}
                </option>
              </select>
              <p v-if="isEditingUser && isSoleManagingDirector(editingUser)" class="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1 font-medium">
                <UIcon name="i-heroicons-shield-check" class="w-3.5 h-3.5 flex-shrink-0" />
                <span>Primary Managing Director: System requires at least one active Managing Director.</span>
              </p>
            </div>
          </div>

          <!-- Branches Assignment -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Branches Assignment *
            </label>
            <div class="flex flex-wrap gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
              <label
                v-for="b in branches"
                :key="b.id"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors"
                :class="userForm.branchIds.includes(b.id) ? 'bg-teal-50 border-teal-300 text-teal-800 dark:bg-teal-950 dark:border-teal-700 dark:text-teal-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'"
              >
                <input
                  type="checkbox"
                  :value="b.id"
                  v-model="userForm.branchIds"
                  class="rounded text-teal-600 focus:ring-teal-500"
                />
                <span>{{ b.name }} ({{ b.code }})</span>
              </label>
              <span v-if="branches.length === 0" class="text-xs text-slate-400">No branches loaded</span>
            </div>
          </div>

          <!-- Teams Assignment -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Teams Assignment
            </label>
            <div class="flex flex-wrap gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
              <label
                v-for="t in teams"
                :key="t.id"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors"
                :class="userForm.teamCodes.includes(t.code) ? 'bg-teal-50 border-teal-300 text-teal-800 dark:bg-teal-950 dark:border-teal-700 dark:text-teal-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'"
              >
                <input
                  type="checkbox"
                  :value="t.code"
                  v-model="userForm.teamCodes"
                  class="rounded text-teal-600 focus:ring-teal-500"
                />
                <span>{{ t.name }}</span>
              </label>
              <span v-if="teams.length === 0" class="text-xs text-slate-400">No teams loaded</span>
            </div>
          </div>

          <!-- Password & Status -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {{ isEditingUser ? 'New Password (Optional)' : 'Password *' }}
              </label>
              <input
                v-model="userForm.password"
                type="password"
                :required="!isEditingUser"
                :placeholder="isEditingUser ? 'Leave blank to keep unchanged' : 'Min 8 characters'"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Account Status
              </label>
              <select
                v-model="userForm.status"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <!-- Doctor Layer & Language -->
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
            <div v-if="isDoctorRoleSelected" class="flex items-center gap-2">
              <label class="font-semibold text-slate-500 uppercase text-[11px]">Doctor Layer:</label>
              <select
                v-model="userForm.doctorTier"
                class="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-medium"
              >
                <option value="normal">Normal / Duty Doctor</option>
                <option value="specialist">Specialist Doctor</option>
              </select>
            </div>
            <div v-else></div>

            <div class="flex items-center gap-2">
              <label class="font-semibold text-slate-500 uppercase text-[11px]">Lang:</label>
              <select
                v-model="userForm.language"
                class="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="en">English</option>
              </select>
            </div>
          </div>

          </div>

          <div class="flex items-center justify-end space-x-2 pt-3 mt-4 border-t border-slate-100 dark:border-slate-700 shrink-0">
            <button
              type="button"
              @click="showUserModal = false"
              class="px-4 py-2 min-h-[42px] rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="savingUser"
              class="inline-flex items-center gap-2 px-5 py-2 min-h-[42px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50 transition-colors shadow-sm shadow-teal-600/20"
            >
              <UIcon v-if="savingUser" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
              <span>{{ savingUser ? 'Saving...' : (isEditingUser ? 'Update User' : 'Create User') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL: SOFT DELETE USER -->
    <div
      v-if="deletingUser"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center flex-shrink-0">
            <UIcon name="i-heroicons-trash" class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">
              Soft Delete User
            </h3>
            <p class="text-xs text-slate-500">
              Archive {{ deletingUser.name }} ({{ deletingUser.email }})
            </p>
          </div>
        </div>

        <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          This user will be soft-deleted and removed from the active directory. They will immediately lose access to log in.
        </p>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Reassign Open Records (Leads, Cases, Tasks) To:
          </label>
          <select
            v-model="deleteReassignTargetUserId"
            class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-teal-500"
          >
            <option :value="null">Do not reassign (Leave unassigned)</option>
            <option
              v-for="target in eligibleDeleteTargets"
              :key="target.id"
              :value="target.id"
            >
              {{ target.name }} ({{ target.role?.name || target.role?.code }})
            </option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Deletion Reason (Audit Log)
          </label>
          <input
            v-model="deleteReason"
            type="text"
            placeholder="e.g. Employee offboarding / role termination"
            class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div class="flex items-center justify-end space-x-2 pt-2">
          <button
            type="button"
            @click="deletingUser = null"
            class="px-4 py-2 min-h-[42px] rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="confirmSoftDelete"
            :disabled="executingDelete"
            class="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs disabled:opacity-50 transition-colors shadow-sm"
          >
            <UIcon v-if="executingDelete" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
            <span>{{ executingDelete ? 'Deleting...' : 'Confirm Soft Delete' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: ADD / EDIT BRANCH -->
    <div
      v-if="showBranchModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UIcon :name="isEditingBranch ? 'i-heroicons-pencil-square' : 'i-heroicons-building-office-2'" class="w-5 h-5 text-teal-600" />
            <span>{{ isEditingBranch ? `Edit Branch: ${branchForm.name}` : 'Add New Hospital Branch' }}</span>
          </h3>
          <button
            type="button"
            @click="showBranchModal = false"
            class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div v-if="branchModalError" class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
          {{ branchModalError }}
        </div>

        <form @submit.prevent="saveBranch" class="space-y-4">
          <!-- Code & Name -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Branch Code *
              </label>
              <input
                v-model="branchForm.code"
                type="text"
                required
                :disabled="isEditingBranch"
                placeholder="e.g. KOCHI"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono uppercase focus:ring-2 focus:ring-teal-500 disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800"
              />
              <span class="text-[10px] text-slate-400 mt-0.5 block">Unique ID (e.g. MAIN, KOCHI, CALICUT)</span>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Branch / Campus Name *
              </label>
              <input
                v-model="branchForm.name"
                type="text"
                required
                placeholder="e.g. Kochi Wellness Centre"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <!-- Type & Timezone -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Facility Type
              </label>
              <select
                v-model="branchForm.type"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              >
                <option value="own">Own Campus / Treatment Center</option>
                <option value="partner">Partner / Franchise Centre</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Timezone
              </label>
              <input
                v-model="branchForm.timezone"
                type="text"
                placeholder="Asia/Kolkata"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <!-- GST & Billing Details -->
          <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-3">
            <div class="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              GST &amp; Tax Registration Details
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Legal Entity Name
                </label>
                <input
                  v-model="branchForm.legalName"
                  type="text"
                  placeholder="e.g. Samad's Elements Ayurveda Pvt Ltd"
                  class="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Branch GSTIN (15-digit)
                </label>
                <input
                  v-model="branchForm.gstin"
                  type="text"
                  maxlength="15"
                  placeholder="e.g. 32AABCU9603R1ZM"
                  class="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono uppercase focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  State (Place of Supply)
                </label>
                <select
                  v-model="branchForm.state"
                  @change="syncBranchStateCode"
                  class="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Select state...</option>
                  <option v-for="st in INDIAN_STATES" :key="st.code" :value="st.name">
                    {{ st.name }} ({{ st.code }})
                  </option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Registered Address
                </label>
                <input
                  v-model="branchForm.address"
                  type="text"
                  placeholder="Branch street address for GST invoice"
                  class="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          <!-- Business Hours -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Opening Time
              </label>
              <input
                v-model="branchForm.openTime"
                type="time"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Closing Time
              </label>
              <input
                v-model="branchForm.closeTime"
                type="time"
                class="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div class="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              @click="showBranchModal = false"
              class="px-4 py-2 min-h-[42px] rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="savingBranch"
              class="inline-flex items-center gap-2 px-5 py-2 min-h-[42px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50 transition-colors shadow-sm shadow-teal-600/20"
            >
              <UIcon v-if="savingBranch" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
              <span>{{ savingBranch ? 'Saving...' : (isEditingBranch ? 'Update Branch' : 'Create Branch') }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- DOCTOR CREATE / EDIT MODAL -->
  <div
    v-if="showDoctorModal"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
  >
    <div class="relative w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div class="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-teal-50/60 dark:bg-teal-950/20">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <UIcon name="i-heroicons-user-plus" class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-semibold text-slate-900 dark:text-slate-100">
              {{ isEditingDoctor ? 'Edit Doctor Details' : 'Add New Doctor' }}
            </h3>
            <p class="text-xs text-slate-500">
              Assign doctor against hospital department with OPD timings
            </p>
          </div>
        </div>
        <button
          @click="showDoctorModal = false"
          class="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
        >
          &times;
        </button>
      </div>

      <div v-if="doctorModalError" class="mx-6 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
        {{ doctorModalError }}
      </div>

      <form @submit.prevent="saveDoctor" class="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
        <!-- Doctor Name -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Doctor Name <span class="text-rose-500">*</span>
          </label>
          <input
            v-model="doctorForm.name"
            type="text"
            required
            placeholder="e.g. Dr. Suresh Kumar"
            class="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <!-- Department -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Department <span class="text-rose-500">*</span>
          </label>
          <select
            v-model="doctorForm.departmentId"
            required
            class="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
          >
            <option :value="0" disabled>-- Select Department --</option>
            <option v-for="dept in adminDepartments" :key="dept.id" :value="dept.id">
              {{ dept.labelEn }}
            </option>
          </select>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Qualification -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Qualification <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="doctorForm.qualification"
              type="text"
              required
              placeholder="e.g. BAMS, MD (Ayurveda)"
              class="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <!-- Designation -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Designation
            </label>
            <input
              v-model="doctorForm.designation"
              type="text"
              placeholder="e.g. Chief Ayurvedic Physician"
              class="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- OPD Timings -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              OPD Schedule / Timings
            </label>
            <input
              v-model="doctorForm.opdTiming"
              type="text"
              placeholder="e.g. 09:00 AM - 01:00 PM (Mon-Sat)"
              class="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <!-- Room / Clinic No -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Room / Wing
            </label>
            <input
              v-model="doctorForm.roomNo"
              type="text"
              placeholder="e.g. Room 101"
              class="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <!-- Consultation Fee -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              OPD Fee (₹)
            </label>
            <input
              v-model.number="doctorForm.consultationFee"
              type="number"
              min="0"
              placeholder="500"
              class="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <!-- Phone -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Contact Mobile
            </label>
            <input
              v-model="doctorForm.phone"
              type="text"
              placeholder="+91..."
              class="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <!-- Email -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Email
            </label>
            <input
              v-model="doctorForm.email"
              type="email"
              placeholder="doctor@hospitalcrm.com"
              class="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <!-- Active Status -->
        <div class="flex items-center space-x-2 pt-2">
          <input
            id="doctor-active"
            v-model="doctorForm.active"
            type="checkbox"
            class="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 border-slate-300 dark:border-slate-600"
          />
          <label for="doctor-active" class="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            Active (Available for appointment assignment)
          </label>
        </div>

        <!-- Actions -->
        <div class="flex items-center justify-end space-x-2 pt-4 border-t border-slate-100 dark:border-slate-700">
          <button
            type="button"
            @click="showDoctorModal = false"
            class="px-4 py-2 min-h-[42px] rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="savingDoctor"
            class="inline-flex items-center gap-2 px-5 py-2 min-h-[42px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50 transition-colors shadow-sm shadow-teal-600/20"
          >
            <UIcon v-if="savingDoctor" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
            <span>{{ savingDoctor ? 'Saving...' : (isEditingDoctor ? 'Update Doctor' : 'Create Doctor') }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL: SAFE DATABASE RESTORATION -->
  <div
    v-if="showRestoreModal"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
  >
    <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-rose-200 dark:border-rose-900/60 space-y-4 animate-in fade-in zoom-in-95 duration-150">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
        <div class="flex items-center gap-2 text-rose-600 dark:text-rose-400">
          <UIcon name="i-heroicons-exclamation-triangle" class="w-5 h-5" />
          <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100">
            Restore Database Snapshot
          </h3>
        </div>
        <button
          type="button"
          @click="showRestoreModal = false"
          class="text-slate-400 hover:text-slate-600 font-bold"
        >
          ✕
        </button>
      </div>

      <div class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-300 text-xs space-y-2">
        <p class="font-semibold">
          Warning: This action will replace all current operational data with the snapshot below!
        </p>
        <div class="font-mono text-[11px] bg-white/70 dark:bg-slate-900/70 p-2 rounded-lg border border-rose-200/60 dark:border-rose-800/40 space-y-0.5">
          <div>Target: <strong>{{ selectedBackupForRestore?.filename }}</strong></div>
          <div>Size: <strong>{{ selectedBackupForRestore?.sizeFormatted }}</strong></div>
          <div>Created: <strong>{{ selectedBackupForRestore?.createdAt ? new Date(selectedBackupForRestore.createdAt).toLocaleString() : '' }}</strong></div>
        </div>
        <p class="text-[11px] text-rose-700 dark:text-rose-300">
          ✓ <strong>Automatic Safety Net:</strong> The system will automatically generate a complete rollback snapshot of your live database right before applying the restore.
        </p>
      </div>

      <div v-if="restoreSuccessMessage" class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs border border-emerald-200">
        {{ restoreSuccessMessage }}
      </div>
      <div v-if="restoreErrorMessage" class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 text-xs border border-rose-200">
        {{ restoreErrorMessage }}
      </div>

      <div v-if="!restoreSuccessMessage" class="space-y-2">
        <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          To proceed, type <span class="font-mono font-bold text-rose-600 dark:text-rose-400">RESTORE</span> below:
        </label>
        <input
          v-model="restoreConfirmText"
          type="text"
          placeholder="RESTORE"
          class="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono font-bold text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-rose-500"
        />
      </div>

      <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
        <button
          type="button"
          @click="showRestoreModal = false"
          class="px-4 py-2 min-h-[44px] rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          {{ restoreSuccessMessage ? 'Close' : 'Cancel' }}
        </button>
        <button
          v-if="!restoreSuccessMessage"
          type="button"
          @click="executeRestore"
          :disabled="restoreConfirmText !== 'RESTORE' || isRestoring"
          class="min-h-[44px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors shadow-sm disabled:opacity-40 flex items-center gap-1.5"
        >
          <span v-if="isRestoring" class="animate-spin">⟳</span>
          <span>{{ isRestoring ? 'Restoring Database...' : 'Confirm & Restore' }}</span>
        </button>
      </div>
    </div>
  </div>

    <!-- MODAL: ADD / EDIT COURIER PARTNER -->
    <div
      v-if="showCourierModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
    >
      <div class="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 border border-slate-200 dark:border-slate-700">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">
            {{ isEditingCourier ? 'Edit Courier Partner' : 'Add Courier Partner' }}
          </h3>
          <button @click="showCourierModal = false" class="text-slate-400 hover:text-slate-600 text-lg">✕</button>
        </div>

        <div v-if="courierFormError" class="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200">
          {{ courierFormError }}
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Partner Code</label>
            <input
              v-model="courierForm.code"
              type="text"
              placeholder="e.g. DTDC, BLUEDART, INDIA_POST"
              :disabled="isEditingCourier"
              class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono uppercase focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
            />
            <p class="text-[11px] text-slate-400 mt-0.5">Unique system code (uppercase, letters & underscores)</p>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Partner Display Name</label>
            <input
              v-model="courierForm.name"
              type="text"
              placeholder="e.g. DTDC Express, Blue Dart"
              class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tracking URL Template</label>
            <input
              v-model="courierForm.trackingUrlTemplate"
              type="text"
              placeholder="https://carrier.com/track?awb={TRACKING_NUMBER}"
              class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono focus:ring-2 focus:ring-teal-500"
            />
            <p class="text-[11px] text-slate-400 mt-0.5">
              Use <code class="text-teal-600 font-bold">{TRACKING_NUMBER}</code> as the placeholder for customer AWB
            </p>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Sort Order</label>
              <input
                v-model.number="courierForm.sort"
                type="number"
                class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div class="flex items-center pt-5">
              <label class="flex items-center space-x-2 cursor-pointer">
                <input
                  v-model="courierForm.active"
                  type="checkbox"
                  class="w-4 h-4 text-teal-600 rounded focus:ring-teal-500"
                />
                <span class="text-xs font-semibold text-slate-700 dark:text-slate-300">Active</span>
              </label>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100 dark:border-slate-700">
          <button
            @click="showCourierModal = false"
            class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            @click="saveCourier"
            :disabled="savingCourier"
            class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50"
          >
            {{ savingCourier ? 'Saving...' : (isEditingCourier ? 'Update Partner' : 'Create Partner') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Add / Edit Therapist Modal (No Login Account Required) -->
    <UModal v-model="showTherapistModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-lg font-bold text-slate-900 dark:text-white">
              {{ editingTherapistId ? 'Edit Therapist' : 'Add New Therapist' }}
            </h2>
            <p class="text-xs text-slate-500">Managed by Therapist Head — no login account required.</p>
          </div>
          <button type="button" @click="showTherapistModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Full Name *</label>
            <input
              v-model="therapistForm.name"
              type="text"
              placeholder="e.g. Anjali Nair"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Type *</label>
              <select
                v-model="therapistForm.category"
                class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="therapist">Therapist</option>
                <option value="physiotherapist">Physiotherapist</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Mobile</label>
              <input
                v-model="therapistForm.mobile"
                type="text"
                placeholder="Optional contact number"
                class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Assigned Branches</label>
            <div class="flex flex-wrap gap-2">
              <label
                v-for="b in branches"
                :key="b.id"
                class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 cursor-pointer"
              >
                <input
                  type="checkbox"
                  :value="b.id"
                  v-model="therapistForm.branchIds"
                  class="rounded text-teal-600"
                />
                <span>{{ b.name || b.code }}</span>
              </label>
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Status</label>
            <select
              v-model="therapistForm.status"
              class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <p v-if="therapistModalError" class="text-xs font-semibold text-rose-600">{{ therapistModalError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            @click="showTherapistModal = false"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="savingTherapist"
            @click="saveTherapist"
            class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            {{ savingTherapist ? 'Saving...' : (editingTherapistId ? 'Update Therapist' : 'Create Therapist') }}
          </button>
        </div>
      </div>
    </UModal>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { INDIAN_STATES } from '@hospital-crm/shared';
import { useAuthStore } from '../../stores/auth';

const { t } = useI18n();
const authStore = useAuthStore();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const route = useRoute();
const router = useRouter();

const userRoleCode = computed(() => {
  if (!authStore.user) return '';
  if (typeof authStore.user.role === 'object' && authStore.user.role?.code) {
    return authStore.user.role.code;
  }
  return String(authStore.user.role || '');
});

const canManagePicklists = computed(() => {
  const role = userRoleCode.value;
  if (authStore.hasPermission('picklist.manage')) return true;
  if (['telecaller_manager', 'support_telecaller', 'caller', 'doctor', 'admission_specialist', 'aftercare_executive'].includes(role)) {
    return false;
  }
  return (
    ['owner', 'admin', 'center_head', 'product_manager'].includes(role) ||
    authStore.hasPermission('settings.manage')
  );
});

const canManageUsers = computed(() => {
  const role = userRoleCode.value;
  return (
    ['owner', 'admin', 'center_head'].includes(role) ||
    authStore.hasPermission('user.manage') ||
    authStore.hasPermission('settings.manage')
  );
});

const canManageSettings = computed(() => {
  const role = userRoleCode.value;
  return ['owner', 'admin', 'center_head'].includes(role) || authStore.hasPermission('settings.manage');
});

const canManageDoctors = computed(() => canManageSettings.value || authStore.hasPermission('doctor.manage'));
const canManageBranches = computed(() => canManageSettings.value || authStore.hasPermission('branch.manage'));
const canManageRooms = computed(() => canManageSettings.value || authStore.hasPermission('room.manage'));
const canManageCouriers = computed(() => canManageSettings.value || authStore.hasPermission('courier.manage'));
const canManageExpenseHeaders = computed(() => canManageSettings.value || authStore.hasPermission('expense_header.manage'));
const canManageTherapyCatalog = computed(() => canManageSettings.value || authStore.hasPermission('therapy_catalog.manage'));
const canManagePackages = computed(() => canManageSettings.value || authStore.hasPermission('package.manage'));
const canManageLabTests = computed(() => canManageSettings.value || authStore.hasPermission('lab_catalog.manage'));

const canManageTherapists = computed(() => {
  return (
    canManageUsers.value ||
    canManageSettings.value ||
    authStore.hasPermission('therapist.manage') ||
    authStore.hasPermission('therapy.manage') ||
    authStore.hasPermission('physio.manage') ||
    authStore.hasPermission('schedule.manage')
  );
});

const canViewAudit = computed(() => {
  const role = userRoleCode.value;
  return ['owner', 'admin', 'center_head'].includes(role) || authStore.hasPermission('audit.view');
});

const canManageBackups = computed(() => {
  const role = userRoleCode.value;
  return (
    ['owner', 'admin', 'super_admin'].includes(role) ||
    authStore.hasPermission('settings.manage') ||
    authStore.hasPermission('backup.view') ||
    authStore.hasPermission('backup.manage')
  );
});

const canManageRoles = computed(() => {
  const role = userRoleCode.value;
  return ['owner', 'admin'].includes(role) || authStore.hasPermission('role.manage');
});

const canManagePipelines = computed(() => {
  const role = userRoleCode.value;
  return ['owner', 'admin', 'center_head'].includes(role) || authStore.hasPermission('pipeline.manage') || authStore.hasPermission('settings.manage');
});

const validTabs = ['users', 'roles', 'pipelines', 'rooms', 'therapists', 'doctors', 'branches', 'picklists', 'therapy_catalog', 'treatment_packages', 'lab_tests', 'couriers', 'expense_headers', 'settings', 'audit', 'backups'] as const;
type TabType = typeof validTabs[number];

const tabList = computed(() => {
  const list: { id: TabType; label: string; description: string; icon: string; group: 'Staff & Access' | 'Hospital & Clinical' | 'Operations & System' }[] = [];
  if (canManageUsers.value) list.push({ id: 'users', label: 'Users Directory', description: 'Create staff accounts, assign roles, branches, and operational teams.', icon: 'i-heroicons-users', group: 'Staff & Access' });
  if (canManageRoles.value) list.push({ id: 'roles', label: 'Roles & Permissions', description: 'Configure system roles, module permissions, and phone masking.', icon: 'i-heroicons-shield-check', group: 'Staff & Access' });
  if (canManageTherapists.value) list.push({ id: 'therapists', label: 'Therapists Directory', description: 'Manage therapy & physiotherapy staff profiles (no login account required).', icon: 'i-heroicons-sparkles', group: 'Staff & Access' });
  if (canManageDoctors.value) list.push({ id: 'doctors', label: 'Doctors Directory', description: 'Manage treating doctors, departments, and consultation schedules.', icon: 'i-heroicons-user-plus', group: 'Staff & Access' });
  if (canManageBranches.value) list.push({ id: 'branches', label: 'Hospital Branches', description: 'Configure hospital branches, GSTIN details, and campus hours.', icon: 'i-heroicons-building-office-2', group: 'Hospital & Clinical' });
  if (canManageRooms.value) list.push({ id: 'rooms', label: 'Rooms & Beds', description: 'Manage room types, wards/rooms, and live bed availability.', icon: 'i-heroicons-home-modern', group: 'Hospital & Clinical' });
  if (canManagePipelines.value) list.push({ id: 'pipelines', label: 'Pipelines', description: 'Customize clinical pathways, stage labels, ordering, and role access.', icon: 'i-heroicons-view-columns', group: 'Hospital & Clinical' });
  if (canManagePicklists.value) list.push({ id: 'picklists', label: 'Master Picklists', description: 'Manage departments, lead sources, decline reasons, and closure codes.', icon: 'i-heroicons-list-bullet', group: 'Hospital & Clinical' });
  if (canManageTherapyCatalog.value) list.push({ id: 'therapy_catalog', label: 'Therapy Catalog', description: 'Manage therapy services, durations, fees, and GST rates.', icon: 'i-heroicons-sparkles', group: 'Hospital & Clinical' });
  if (canManagePackages.value) list.push({ id: 'treatment_packages', label: 'Treatment Packages', description: 'Configure reusable treatment & IPD/OPD billing packages.', icon: 'i-heroicons-rectangle-stack', group: 'Hospital & Clinical' });
  if (canManageLabTests.value) list.push({ id: 'lab_tests', label: 'Lab Tests Catalog', description: 'Manage diagnostic lab tests, scans, categories, and default fees.', icon: 'i-heroicons-beaker', group: 'Hospital & Clinical' });
  if (canManageCouriers.value) list.push({ id: 'couriers', label: 'Courier Partners', description: 'Configure shipping & courier partners for product fulfillment.', icon: 'i-heroicons-truck', group: 'Operations & System' });
  if (canManageExpenseHeaders.value) list.push({ id: 'expense_headers', label: 'Expense Headers', description: 'Manage expense categories & headers used in Finance.', icon: 'i-heroicons-receipt-percent', group: 'Operations & System' });
  if (canManageSettings.value) list.push({ id: 'settings', label: 'System Settings', description: 'Configure SLA thresholds, GST defaults, and hospital preferences.', icon: 'i-heroicons-cog-6-tooth', group: 'Operations & System' });
  if (canViewAudit.value) list.push({ id: 'audit', label: 'Audit Logs', description: 'Review immutable security, role, and clinical activity audit trails.', icon: 'i-heroicons-document-text', group: 'Operations & System' });
  if (canManageBackups.value) list.push({ id: 'backups', label: 'Database & Backups', description: 'Create manual database snapshots and manage backup history.', icon: 'i-heroicons-circle-stack', group: 'Operations & System' });
  if (list.length === 0) list.push({ id: 'picklists', label: 'Master Picklists', description: 'Manage departments, lead sources, and closure codes.', icon: 'i-heroicons-list-bullet', group: 'Hospital & Clinical' });
  return list;
});

const settingsCardGroups = computed(() => {
  const groups: Array<'Staff & Access' | 'Hospital & Clinical' | 'Operations & System'> = [
    'Staff & Access',
    'Hospital & Clinical',
    'Operations & System',
  ];
  return groups
    .map((title) => ({
      title,
      items: tabList.value.filter((item) => item.group === title),
    }))
    .filter((g) => g.items.length > 0);
});

const initialTab = route.query.tab as string | undefined;
const activeTab = ref<TabType | null>(
  initialTab && validTabs.includes(initialTab as any) ? (initialTab as TabType) : null
);

const currentTabMeta = computed(() => tabList.value.find((t) => t.id === activeTab.value) || null);

function closeTab() {
  activeTab.value = null;
  const nextQuery = { ...route.query };
  delete nextQuery.tab;
  router.replace({ query: nextQuery });
}

function switchTab(tabId: TabType) {
  activeTab.value = tabId;
  router.replace({ query: { ...route.query, tab: tabId } });
  if (tabId === 'audit') {
    fetchAuditLogs();
  } else if (tabId === 'doctors') {
    fetchDoctors();
  } else if (tabId === 'couriers') {
    fetchCouriers();
  } else if (tabId === 'backups') {
    fetchBackups();
  } else if (tabId === 'rooms') {
    fetchRoomsData();
  } else if (tabId === 'expense_headers') {
    fetchExpenseHeaders();
  } else if (tabId === 'therapy_catalog') {
    fetchTherapyCatalog();
  } else if (tabId === 'treatment_packages') {
    fetchTreatmentPackages();
  } else if (tabId === 'lab_tests') {
    fetchLabTestsCatalog();
  }
}

watch(
  () => route.query.tab,
  (newTab) => {
    if (!newTab) {
      activeTab.value = null;
      return;
    }
    if (validTabs.includes(newTab as any) && newTab !== activeTab.value) {
      activeTab.value = newTab as TabType;
      if (newTab === 'audit') {
        fetchAuditLogs();
      } else if (newTab === 'doctors') {
        fetchDoctors();
      } else if (newTab === 'couriers') {
        fetchCouriers();
      } else if (newTab === 'backups') {
        fetchBackups();
      } else if (newTab === 'rooms') {
        fetchRoomsData();
      }
    }
  }
);

const userSearch = ref('');

// Doctors Directory State
const doctors = ref<any[]>([]);
const adminDepartments = ref<any[]>([]);
const doctorSearch = ref('');
const doctorDeptFilter = ref<number>(0);
const doctorStatusFilter = ref<'all' | 'active' | 'inactive'>('all');
const showDoctorModal = ref(false);
const isEditingDoctor = ref(false);
const savingDoctor = ref(false);
const doctorModalError = ref<string | null>(null);

const doctorForm = ref({
  id: 0,
  name: '',
  departmentId: 0,
  qualification: '',
  designation: 'Consultant',
  opdTiming: '09:00 AM - 01:00 PM (Mon-Sat)',
  roomNo: '',
  consultationFee: 500,
  phone: '',
  email: '',
  active: true,
  sort: 0,
});

const activeDoctorsCount = computed(() => {
  return doctors.value.filter((d) => d.active !== false).length;
});

const filteredDoctors = computed(() => {
  let list = doctors.value || [];
  if (doctorDeptFilter.value && doctorDeptFilter.value !== 0) {
    list = list.filter((d) => Number(d.departmentId) === Number(doctorDeptFilter.value));
  }
  if (doctorStatusFilter.value === 'active') {
    list = list.filter((d) => d.active !== false);
  } else if (doctorStatusFilter.value === 'inactive') {
    list = list.filter((d) => d.active === false);
  }
  if (doctorSearch.value.trim()) {
    const q = doctorSearch.value.toLowerCase().trim();
    list = list.filter(
      (d) =>
        (d.name && d.name.toLowerCase().includes(q)) ||
        (d.qualification && d.qualification.toLowerCase().includes(q)) ||
        (d.designation && d.designation.toLowerCase().includes(q)) ||
        (d.roomNo && d.roomNo.toLowerCase().includes(q)) ||
        (d.departmentName && d.departmentName.toLowerCase().includes(q))
    );
  }
  return list;
});

const picklistTypes = [
  { id: 'departments', label: '15 Departments', singular: 'Department' },
  { id: 'sources', label: 'Lead Sources', singular: 'Lead Source' },
  { id: 'call-outcomes', label: 'Call Outcomes', singular: 'Call Outcome' },
  { id: 'lost-reasons', label: 'Lost Reasons', singular: 'Lost Reason' },
  { id: 'decline-reasons', label: 'Decline Reasons', singular: 'Decline Reason' },
  { id: 'closure-codes', label: 'Closure Codes', singular: 'Closure Code' },
] as const;

const selectedPicklistType = ref<string>('departments');
const currentPicklistItems = ref<any[]>([]);
const picklistSearch = ref('');
const picklistStatusFilter = ref<'all' | 'active' | 'inactive'>('all');
const picklistLoading = ref(false);
const togglingId = ref<number | null>(null);

const showPicklistModal = ref(false);
const isEditingPicklist = ref(false);
const savingPicklist = ref(false);
const picklistModalError = ref<string | null>(null);

const picklistForm = ref({
  id: 0,
  code: '',
  labelEn: '',
  labelMl: '',
  scope: 'both' as 'treatment' | 'product' | 'both',
  sort: 0,
  active: true,
});

const deletingPicklistItem = ref<any | null>(null);
const picklistDeleteInUse = ref(false);
const picklistInUseCount = ref(0);
const picklistDeleteError = ref<string | null>(null);
const deletingPicklistLoading = ref(false);

const currentPicklistMeta = computed(() => {
  return picklistTypes.find((p) => p.id === selectedPicklistType.value) || picklistTypes[0];
});

const currentPicklistSingularName = computed(() => {
  return (currentPicklistMeta.value as any)?.singular || 'Option';
});

const filteredPicklistItems = computed(() => {
  let items = currentPicklistItems.value || [];
  if (picklistStatusFilter.value === 'active') {
    items = items.filter((i) => i.active);
  } else if (picklistStatusFilter.value === 'inactive') {
    items = items.filter((i) => !i.active);
  }
  if (!picklistSearch.value.trim()) return items;
  const q = picklistSearch.value.toLowerCase().trim();
  return items.filter(
    (i) =>
      (i.code && i.code.toLowerCase().includes(q)) ||
      (i.labelEn && i.labelEn.toLowerCase().includes(q))
  );
});

const users = ref<any[]>([]);
const roles = ref<any[]>([]);
const branches = ref<any[]>([]);
const branchSearch = ref('');
const showBranchModal = ref(false);
const isEditingBranch = ref(false);
const savingBranch = ref(false);
const branchModalError = ref<string | null>(null);

const branchForm = ref({
  id: 0,
  code: '',
  name: '',
  type: 'own' as 'own' | 'partner',
  timezone: 'Asia/Kolkata',
  gstin: '',
  legalName: '',
  state: '',
  stateCode: '',
  address: '',
  openTime: '09:00',
  closeTime: '20:00',
});

function syncBranchStateCode() {
  const found = INDIAN_STATES.find((s) => s.name === branchForm.value.state);
  branchForm.value.stateCode = found ? found.code : '';
}

const filteredBranches = computed(() => {
  if (!branchSearch.value) return branches.value;
  const q = branchSearch.value.toLowerCase().trim();
  return (branches.value || []).filter(
    (b: any) =>
      b.name.toLowerCase().includes(q) ||
      b.code.toLowerCase().includes(q) ||
      (b.type && b.type.toLowerCase().includes(q))
  );
});
const teams = ref<any[]>([]);
const auditLogs = ref<any[]>([]);
const auditTotal = ref(0);
const auditLoading = ref(false);
const savingSettings = ref(false);

const auditFilters = ref({
  entity: '',
  action: '',
  search: '',
  page: 1,
  pageSize: 20,
});
const expandedAuditIds = ref<Set<number>>(new Set());

function toggleAuditExpand(id: number) {
  if (expandedAuditIds.value.has(id)) {
    expandedAuditIds.value.delete(id);
  } else {
    expandedAuditIds.value.add(id);
  }
}

function resetAuditFilters() {
  auditFilters.value = {
    entity: '',
    action: '',
    search: '',
    page: 1,
    pageSize: 20,
  };
  fetchAuditLogs();
}

async function fetchAuditLogs() {
  auditLoading.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    const params: Record<string, any> = {
      page: auditFilters.value.page,
      pageSize: auditFilters.value.pageSize,
    };
    if (auditFilters.value.entity) params.entity = auditFilters.value.entity;
    if (auditFilters.value.action) params.action = auditFilters.value.action;

    const res = await $fetch<any>(`${apiBase}/audit-logs`, {
      headers,
      credentials: 'include',
      params,
    });

    auditLogs.value = res.items || [];
    auditTotal.value = res.total ?? (res.items?.length || 0);
  } catch (err) {
    console.error('Failed to fetch audit logs:', err);
  } finally {
    auditLoading.value = false;
  }
}

const filteredAuditLogs = computed(() => {
  if (!auditFilters.value.search) return auditLogs.value;
  const q = auditFilters.value.search.toLowerCase().trim();
  return auditLogs.value.filter((log) => {
    return (
      (log.action && log.action.toLowerCase().includes(q)) ||
      (log.entity && log.entity.toLowerCase().includes(q)) ||
      (log.entityId && String(log.entityId).includes(q)) ||
      (log.user?.name && log.user.name.toLowerCase().includes(q)) ||
      (log.user?.email && log.user.email.toLowerCase().includes(q)) ||
      (log.ip && log.ip.toLowerCase().includes(q))
    );
  });
});

const auditTotalPages = computed(() => {
  return Math.ceil((auditTotal.value || 1) / auditFilters.value.pageSize);
});

function getAuditBadgeClass(action: string) {
  if (!action) return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  if (action.includes('SUCCESS') || action.includes('CREATED') || action.includes('CONVERTED') || action.includes('COMPLETED')) {
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
  }
  if (action.includes('FAILED') || action.includes('DENIED') || action.includes('CLOSED') || action.includes('DEACTIVATED') || action.includes('DELETED')) {
    return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800';
  }
  if (action.includes('CALL') || action.includes('ADVANCED') || action.includes('STAGE') || action.includes('GRANT') || action.includes('UPDATED')) {
    return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
  }
  return 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800';
}

const settingsForm = ref({
  calling_hours: {
    start: '09:00',
    end: '20:00',
    timezone: 'Asia/Kolkata',
    enforce: true,
  },
  sla_minutes: {
    meta_ads: 5,
    google_ads: 5,
    default: 15,
    business_hours_only: true,
  },
  contact_rules: {
    max_calls_per_day: 1,
    max_attempts_per_cycle: 3,
    warn_on_excess: true,
  },
  retention_policies: {
    leads_days: 1825,
    audit_days: 2555,
  },
  invoice_numbering: {
    format: 'INV-{YYYY}{MM}-{SEQ}',
    nextNumber: 1,
    padLength: 4,
  },
  financial_year: {
    startMonth: 4,
    activeStartYear: null as number | null,
    historyYears: 5,
  },
  shipping_label: {
    senderName: "Samad's Elements Traditional Treatment Centre & Research Institute Private Limited",
    senderAddress: 'Karimpurvila, Poonthura P.O, Thiruvananthapuram',
    senderPin: '695026',
    senderPhone: '9740056005',
    postOfficeId: '1942804804',
    defaultShippingCharge: 0,
  },
  testimonial_followup_hours: 24,
});

const invoiceNumberPreview = computed(() => {
  const now = new Date();
  const yyyy = String(now.getFullYear());
  const yy = yyyy.slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const fmt = (settingsForm.value.invoice_numbering.format || 'INV-{YYYY}{MM}-{SEQ}')
    .replace(/\{YYYY\}/gi, yyyy)
    .replace(/\{YY\}/gi, yy)
    .replace(/\{MM\}/gi, mm)
    .replace(/\{DD\}/gi, dd);
  const seq = String(Math.max(1, Number(settingsForm.value.invoice_numbering.nextNumber) || 1)).padStart(
    Number(settingsForm.value.invoice_numbering.padLength) || 4,
    '0'
  );
  return /\{SEQ\}/i.test(fmt) ? fmt.replace(/\{SEQ\}/gi, seq) : `${fmt}-${seq}`;
});

const showUserModal = ref(false);
const isEditingUser = ref(false);
const editingUser = ref<any>(null);
const savingUser = ref(false);
const userModalError = ref<string | null>(null);

function isSoleManagingDirector(u: any): boolean {
  if (!u) return false;
  const roleCode = u.role?.code || u.roleCode;
  if (roleCode !== 'owner') return false;
  const activeOwners = (users.value || []).filter(
    (item) => (item.role?.code === 'owner' || item.roleCode === 'owner') && item.status === 'active'
  );
  return activeOwners.length <= 1;
}

const userForm = ref({
  id: 0,
  name: '',
  email: '',
  mobile: '',
  roleId: null as number | null,
  branchIds: [] as number[],
  teamCodes: [] as string[],
  language: 'en' as 'en' | 'ml',
  status: 'active' as 'active' | 'inactive',
  password: '',
  dutyNurse: false,
  dutyDoctor: false,
  doctorTier: 'normal' as 'normal' | 'specialist',
});

const isDoctorRoleSelected = computed(() => {
  const role = roles.value.find((r: any) => r.id === userForm.value.roleId);
  return role?.code === 'doctor';
});

const DEFAULT_PIPELINE_CONFIG = [
  {
    key: 'ipd',
    label: 'IPD Admissions (Inpatient)',
    icon: '🏥',
    active: true,
    stages: [
      { key: 'plan_given', label: 'Advised IPD', active: true, allowedRoles: [] as string[] },
      { key: 'counseling_estimate', label: 'Counseling & Estimate', active: true, allowedRoles: [] as string[] },
      { key: 'plan_accepted', label: 'Deposit Received', active: true, allowedRoles: [] as string[] },
      { key: 'in_treatment', label: 'Admitted in Ward', active: true, allowedRoles: [] as string[] },
      { key: 'aftercare_follow_up', label: 'Discharged / After Care', active: true, allowedRoles: [] as string[] },
      { key: 'completed', label: 'Completed', active: true, allowedRoles: [] as string[] },
    ],
  },
  {
    key: 'opd_course',
    label: 'Periodic Treatment',
    icon: '🌿',
    active: true,
    stages: [
      { key: 'plan_given', label: 'Course Advised', active: true, allowedRoles: [] as string[] },
      { key: 'in_treatment', label: 'In Active Sessions', active: true, allowedRoles: [] as string[] },
      { key: 'aftercare_follow_up', label: 'Course Finished / Review', active: true, allowedRoles: [] as string[] },
      { key: 'completed', label: 'Completed', active: true, allowedRoles: [] as string[] },
    ],
  },
  {
    key: 'consultation_only',
    label: 'OPD Consultations (OPD)',
    icon: '🩺',
    active: true,
    stages: [
      { key: 'visited', label: 'OP Waiting', active: true, allowedRoles: [] as string[] },
      { key: 'completed', label: 'Prescription Given', active: true, allowedRoles: [] as string[] },
      { key: 'aftercare_follow_up', label: 'Review Due', active: true, allowedRoles: [] as string[] },
    ],
  },
];

const pipelineConfig = ref<typeof DEFAULT_PIPELINE_CONFIG>(JSON.parse(JSON.stringify(DEFAULT_PIPELINE_CONFIG)));
const savingPipelines = ref(false);
const pipelineSaveMessage = ref<string | null>(null);

const editingStageRoles = ref<{
  pathwayKey: string;
  pathwayLabel: string;
  stageKey: string;
  stageLabel: string;
  allowedRoles: string[];
} | null>(null);

function openStageRolesModal(pathway: any, stage: any) {
  editingStageRoles.value = {
    pathwayKey: pathway.key,
    pathwayLabel: pathway.label,
    stageKey: stage.key,
    stageLabel: stage.label,
    allowedRoles: Array.isArray(stage.allowedRoles) ? [...stage.allowedRoles] : [],
  };
}

function toggleStageRole(roleCode: string) {
  if (!editingStageRoles.value) return;
  const idx = editingStageRoles.value.allowedRoles.indexOf(roleCode);
  if (idx >= 0) {
    editingStageRoles.value.allowedRoles.splice(idx, 1);
  } else {
    editingStageRoles.value.allowedRoles.push(roleCode);
  }
}

function applyStageRoles() {
  if (!editingStageRoles.value) return;
  const pathway = pipelineConfig.value.find((p) => p.key === editingStageRoles.value!.pathwayKey);
  const stage = pathway?.stages.find((s) => s.key === editingStageRoles.value!.stageKey);
  if (stage) {
    stage.allowedRoles = [...editingStageRoles.value.allowedRoles];
  }
  editingStageRoles.value = null;
}

function formatAllowedRolesSummary(allowedRoles?: string[]) {
  if (!allowedRoles || allowedRoles.length === 0) return 'All permitted roles';
  const names = allowedRoles.map((code) => roles.value.find((r) => r.code === code)?.name || code);
  if (names.length <= 2) return names.join(', ');
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
}

const SYSTEM_PATHWAY_KEYS = new Set(['ipd', 'opd_course', 'consultation_only']);
const SYSTEM_STAGE_KEYS = new Set([
  'visited',
  'plan_given',
  'counseling_estimate',
  'plan_accepted',
  'in_treatment',
  'aftercare_follow_up',
  'completed',
  'not_started',
]);

function isSystemPathway(key: string) {
  return SYSTEM_PATHWAY_KEYS.has(key);
}

function isSystemStage(key: string) {
  return SYSTEM_STAGE_KEYS.has(key);
}

function slugifyPipelineKey(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const showAddPathwayModal = ref(false);
const showAddStageModal = ref(false);
const deletingCustomPathway = ref<{ key: string; label: string } | null>(null);
const pipelineModalError = ref<string | null>(null);

const newPathwayForm = ref({
  label: '',
  key: '',
  icon: '📋',
  includeStarterStages: true,
  keyManuallyEdited: false,
});

const newStageForm = ref({
  pathwayKey: '',
  pathwayLabel: '',
  label: '',
  key: '',
});

function openAddPathwayModal() {
  pipelineModalError.value = null;
  newPathwayForm.value = {
    label: '',
    key: '',
    icon: '📋',
    includeStarterStages: true,
    keyManuallyEdited: false,
  };
  showAddPathwayModal.value = true;
}

function syncNewPathwayKey() {
  newPathwayForm.value.key = slugifyPipelineKey(newPathwayForm.value.label);
}

function createPathway() {
  pipelineModalError.value = null;
  const label = newPathwayForm.value.label.trim();
  const key = newPathwayForm.value.key.trim().toLowerCase();
  if (!label || !key) {
    pipelineModalError.value = 'Pathway name and key are required.';
    return;
  }
  if (!/^[a-z0-9_]+$/.test(key)) {
    pipelineModalError.value = 'Pathway key can only contain lowercase letters, numbers, and underscores.';
    return;
  }
  if (pipelineConfig.value.some((p) => p.key === key)) {
    pipelineModalError.value = `A pathway with key "${key}" already exists.`;
    return;
  }

  const starterStages = newPathwayForm.value.includeStarterStages
    ? [
        { key: 'visited', label: 'Visited', active: true, allowedRoles: [] as string[] },
        { key: 'in_treatment', label: 'In Treatment', active: true, allowedRoles: [] as string[] },
        { key: 'completed', label: 'Completed', active: true, allowedRoles: [] as string[] },
      ]
    : [];

  pipelineConfig.value.push({
    key,
    label,
    icon: newPathwayForm.value.icon || '📋',
    active: true,
    stages: starterStages,
  });
  showAddPathwayModal.value = false;
  pipelineSaveMessage.value = `Added pathway "${label}". Click "Save Pipeline Configuration" to publish.`;
}

function openAddStageModal(pathway: any) {
  pipelineModalError.value = null;
  newStageForm.value = {
    pathwayKey: pathway.key,
    pathwayLabel: pathway.label,
    label: '',
    key: '',
  };
  showAddStageModal.value = true;
}

function syncNewStageKey() {
  newStageForm.value.key = slugifyPipelineKey(newStageForm.value.label);
}

function createStage() {
  pipelineModalError.value = null;
  const label = newStageForm.value.label.trim();
  const key = newStageForm.value.key.trim().toLowerCase();
  if (!label || !key) {
    pipelineModalError.value = 'Stage name and key are required.';
    return;
  }
  if (!/^[a-z0-9_]+$/.test(key)) {
    pipelineModalError.value = 'Stage key can only contain lowercase letters, numbers, and underscores.';
    return;
  }
  const pathway = pipelineConfig.value.find((p) => p.key === newStageForm.value.pathwayKey);
  if (!pathway) return;
  if (pathway.stages.some((s) => s.key === key)) {
    pipelineModalError.value = `Stage key "${key}" already exists in ${pathway.label}.`;
    return;
  }
  pathway.stages.push({
    key,
    label,
    active: true,
    allowedRoles: [] as string[],
  });
  showAddStageModal.value = false;
  pipelineSaveMessage.value = `Added stage "${label}" to ${pathway.label}. Click "Save Pipeline Configuration" to publish.`;
}

function confirmDeletePathway(pathway: any) {
  if (isSystemPathway(pathway.key)) return;
  deletingCustomPathway.value = { key: pathway.key, label: pathway.label };
}

function executeDeletePathway() {
  if (!deletingCustomPathway.value) return;
  const targetKey = deletingCustomPathway.value.key;
  const targetLabel = deletingCustomPathway.value.label;
  pipelineConfig.value = pipelineConfig.value.filter((p) => p.key !== targetKey);
  deletingCustomPathway.value = null;
  pipelineSaveMessage.value = `Removed custom pathway "${targetLabel}". Click "Save Pipeline Configuration" to apply (older records stay intact).`;
}

function removeCustomStage(pathwayKey: string, stageKey: string) {
  if (isSystemStage(stageKey)) return;
  const pathway = pipelineConfig.value.find((p) => p.key === pathwayKey);
  if (!pathway) return;
  pathway.stages = pathway.stages.filter((s) => s.key !== stageKey);
  pipelineSaveMessage.value = `Removed custom stage "${stageKey}" from ${pathway.label}. Click "Save Pipeline Configuration" to apply.`;
}

function movePipelineStage(pathwayKey: string, idx: number | string, dir: -1 | 1) {
  const index = Number(idx);
  const pathway = pipelineConfig.value.find((p) => p.key === pathwayKey);
  if (!pathway) return;
  const target = index + dir;
  if (target < 0 || target >= pathway.stages.length) return;
  const arr = [...pathway.stages];
  const [moved] = arr.splice(index, 1);
  arr.splice(target, 0, moved);
  pathway.stages = arr;
}

function resetPipelineDefaults() {
  pipelineConfig.value = JSON.parse(JSON.stringify(DEFAULT_PIPELINE_CONFIG));
  pipelineSaveMessage.value = null;
}

async function savePipelineConfig() {
  savingPipelines.value = true;
  pipelineSaveMessage.value = null;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/settings/pipeline_config`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: { value: pipelineConfig.value },
    });
    pipelineSaveMessage.value = 'Pipeline configuration saved and audit-logged.';
  } catch (err: any) {
    pipelineSaveMessage.value = err?.data?.error?.message || err?.message || 'Failed to save pipeline configuration';
  } finally {
    savingPipelines.value = false;
  }
}

const rbacRoles = ref<any[]>([]);
const permissionGroups = ref<{ group: string; items: { permission: string; label: string; description: string }[] }[]>([]);
const showRoleModal = ref(false);
const isEditingRole = ref(false);
const savingRole = ref(false);
const roleModalError = ref<string | null>(null);
const roleForm = ref({
  id: 0,
  code: '',
  name: '',
  maskPhone: false,
  permissionMap: {} as Record<string, 'own' | 'team' | 'branch' | 'all'>,
});

function openCreateRoleModal() {
  isEditingRole.value = false;
  roleModalError.value = null;
  roleForm.value = {
    id: 0,
    code: '',
    name: '',
    maskPhone: false,
    permissionMap: { 'dashboard.view': 'all' },
  };
  showRoleModal.value = true;
}

function openEditRoleModal(role: any) {
  isEditingRole.value = true;
  roleModalError.value = null;
  const pMap: Record<string, 'own' | 'team' | 'branch' | 'all'> = {};
  for (const p of role.permissions || []) {
    pMap[p.permission] = p.scope || 'all';
  }
  roleForm.value = {
    id: role.id,
    code: role.code,
    name: role.name,
    maskPhone: !!role.maskPhone,
    permissionMap: pMap,
  };
  showRoleModal.value = true;
}

function toggleRolePermission(permission: string) {
  if (roleForm.value.permissionMap[permission]) {
    const next = { ...roleForm.value.permissionMap };
    delete next[permission];
    roleForm.value.permissionMap = next;
  } else {
    roleForm.value.permissionMap = { ...roleForm.value.permissionMap, [permission]: 'all' };
  }
}

function setGroupPermissions(items: { permission: string }[], scope: 'all' | null) {
  const next = { ...roleForm.value.permissionMap };
  for (const item of items) {
    if (scope) {
      next[item.permission] = next[item.permission] || scope;
    } else {
      delete next[item.permission];
    }
  }
  roleForm.value.permissionMap = next;
}

async function saveRole() {
  savingRole.value = true;
  roleModalError.value = null;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const permissions = Object.entries(roleForm.value.permissionMap).map(([permission, scope]) => ({
      permission,
      scope,
    }));

    if (isEditingRole.value) {
      await $fetch(`${apiBase}/roles/${roleForm.value.id}`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: { name: roleForm.value.name, maskPhone: roleForm.value.maskPhone },
      });
      await $fetch(`${apiBase}/roles/${roleForm.value.id}/permissions`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: { permissions },
      });
    } else {
      await $fetch(`${apiBase}/roles`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: {
          code: roleForm.value.code.trim().toLowerCase(),
          name: roleForm.value.name.trim(),
          maskPhone: roleForm.value.maskPhone,
          permissions,
        },
      });
    }

    showRoleModal.value = false;
    await Promise.all([loadData(), authStore.fetchMe()]);
  } catch (err: any) {
    roleModalError.value = err?.data?.error?.message || err?.message || 'Failed to save role';
  } finally {
    savingRole.value = false;
  }
}

const deactivatingUser = ref<any | null>(null);
const reassignTargetUserId = ref<number | null>(null);
const deactivationReason = ref('');

const deletingUser = ref<any | null>(null);
const deleteReassignTargetUserId = ref<number | null>(null);
const deleteReason = ref('');
const executingDelete = ref(false);

const eligibleDeleteTargets = computed(() => {
  if (!deletingUser.value) return [];
  return users.value.filter((u) => u.id !== deletingUser.value.id && u.status === 'active');
});

const userRoleFilter = ref('all');
const therapistSearch = ref('');
const therapistBranchFilter = ref<number | null>(null);
const therapistCategoryFilter = ref<'all' | 'therapist' | 'physiotherapist'>('all');
const therapistStatusFilter = ref('all');

const isPhysiotherapistUser = (u: any) => {
  const roleCode = u.role?.code || '';
  return (
    roleCode === 'physiotherapist' ||
    u.category === 'physiotherapist' ||
    (u.name && u.name.toLowerCase().includes('physio'))
  );
};

const isTherapistUser = (u: any) => {
  const roleCode = u.role?.code || '';
  if (['doctor', 'owner', 'admin', 'super_admin', 'center_head'].includes(roleCode)) {
    return false;
  }
  const teamCodes = (u.teams || []).map((t: any) => t.code || t.name);
  return (
    roleCode === 'treatment_followup_executive' ||
    roleCode === 'therapist' ||
    roleCode === 'physiotherapist' ||
    teamCodes.includes('treatment_followup') ||
    teamCodes.includes('therapy') ||
    (u.name && u.name.toLowerCase().includes('therapist'))
  );
};

const therapistsDirectory = ref<any[]>([]);

const therapistUsers = computed(() => {
  if (therapistsDirectory.value.length > 0) {
    return therapistsDirectory.value;
  }
  return users.value.filter((u: any) => isTherapistUser(u));
});

const therapistOnlyUsers = computed(() =>
  users.value.filter((u: any) => isTherapistUser(u) && !isPhysiotherapistUser(u))
);

const physiotherapistUsers = computed(() =>
  users.value.filter((u: any) => isPhysiotherapistUser(u))
);

const therapistOnlyCount = computed(
  () => therapistUsers.value.filter((t: any) => !isPhysiotherapistUser(t)).length
);

const physiotherapistCount = computed(
  () => therapistUsers.value.filter((t: any) => isPhysiotherapistUser(t)).length
);

const filteredTherapists = computed(() => {
  return therapistUsers.value.filter((t: any) => {
    if (therapistCategoryFilter.value === 'therapist' && isPhysiotherapistUser(t)) {
      return false;
    }
    if (therapistCategoryFilter.value === 'physiotherapist' && !isPhysiotherapistUser(t)) {
      return false;
    }
    if (therapistStatusFilter.value !== 'all' && t.status !== therapistStatusFilter.value) {
      return false;
    }
    if (therapistBranchFilter.value) {
      const hasBranch = (t.branches || []).some((b: any) => b.id === therapistBranchFilter.value);
      if (!hasBranch) return false;
    }
    if (therapistSearch.value.trim()) {
      const q = therapistSearch.value.toLowerCase().trim();
      const matchName = (t.name || '').toLowerCase().includes(q);
      const matchEmail = (t.email || '').toLowerCase().includes(q);
      const matchMobile = (t.mobile || '').toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchMobile) return false;
    }
    return true;
  });
});

const showTherapistModal = ref(false);
const editingTherapistId = ref<number | null>(null);
const savingTherapist = ref(false);
const therapistModalError = ref('');
const therapistForm = ref({
  name: '',
  category: 'therapist' as 'therapist' | 'physiotherapist',
  mobile: '',
  branchIds: [] as number[],
  status: 'active' as 'active' | 'inactive',
});

function openCreateTherapistModal() {
  editingTherapistId.value = null;
  therapistModalError.value = '';
  therapistForm.value = {
    name: '',
    category: 'therapist',
    mobile: '',
    branchIds: branches.value.length > 0 ? [branches.value[0].id] : [],
    status: 'active',
  };
  showTherapistModal.value = true;
}

function openEditTherapistModal(t: any) {
  editingTherapistId.value = t.id;
  therapistModalError.value = '';
  therapistForm.value = {
    name: t.name || '',
    category: t.role?.code === 'physiotherapist' || t.category === 'physiotherapist' ? 'physiotherapist' : 'therapist',
    mobile: t.mobile || '',
    branchIds: (t.branches || []).map((b: any) => b.id),
    status: t.status === 'inactive' ? 'inactive' : 'active',
  };
  showTherapistModal.value = true;
}

async function saveTherapist() {
  if (!therapistForm.value.name.trim()) {
    therapistModalError.value = 'Therapist name is required.';
    return;
  }
  savingTherapist.value = true;
  therapistModalError.value = '';
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const url = editingTherapistId.value
      ? `${apiBase}/therapists/${editingTherapistId.value}`
      : `${apiBase}/therapists`;
    const method = editingTherapistId.value ? 'PATCH' : 'POST';
    await $fetch(url, {
      method,
      headers,
      credentials: 'include',
      body: {
        name: therapistForm.value.name.trim(),
        category: therapistForm.value.category,
        mobile: therapistForm.value.mobile.trim() || null,
        branchIds: therapistForm.value.branchIds,
        status: therapistForm.value.status,
      },
    });
    showTherapistModal.value = false;
    await loadData();
  } catch (err: any) {
    therapistModalError.value = err?.data?.error?.message || 'Failed to save therapist.';
  } finally {
    savingTherapist.value = false;
  }
}

const filteredUsers = computed(() => {
  let list = users.value;
  if (userRoleFilter.value === 'therapists') {
    list = list.filter((u) => isTherapistUser(u) && !isPhysiotherapistUser(u));
  } else if (userRoleFilter.value === 'physiotherapists') {
    list = list.filter((u) => isPhysiotherapistUser(u));
  } else if (userRoleFilter.value === 'doctors') {
    list = list.filter((u) => u.role?.code === 'doctor' || u.dutyDoctor);
  } else if (userRoleFilter.value === 'telecallers') {
    list = list.filter((u) => ['support_telecaller', 'caller', 'telecaller', 'telecaller_manager'].includes(u.role?.code));
  } else if (userRoleFilter.value === 'front_office') {
    list = list.filter((u) => u.role?.code === 'front_office');
  } else if (userRoleFilter.value === 'admins') {
    list = list.filter((u) => ['admin', 'owner', 'center_head'].includes(u.role?.code));
  }

  if (!userSearch.value.trim()) return list;
  const q = userSearch.value.toLowerCase().trim();
  return list.filter(
    (u) =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.mobile && u.mobile.toLowerCase().includes(q))
  );
});

const eligibleTargets = computed(() => {
  if (!deactivatingUser.value) return [];
  return users.value.filter(
    (u) => u.id !== deactivatingUser.value.id && u.status === 'active'
  );
});

async function selectPicklistType(type: string) {
  selectedPicklistType.value = type;
  picklistSearch.value = '';
  picklistLoading.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const res = await $fetch<any[]>(`${apiBase}/picklists/${type}/all`, {
      headers,
      credentials: 'include',
    }).catch(async () => {
      return await $fetch<any[]>(`${apiBase}/picklists/${type}`, { credentials: 'include' });
    });
    currentPicklistItems.value = res || [];
  } catch (err) {
    console.error('Failed to load picklist items:', err);
    currentPicklistItems.value = [];
  } finally {
    picklistLoading.value = false;
  }
}

function openCreatePicklistModal() {
  isEditingPicklist.value = false;
  picklistModalError.value = null;
  const maxSort = (currentPicklistItems.value || []).reduce((acc, curr) => Math.max(acc, curr.sort || 0), 0);
  picklistForm.value = {
    id: 0,
    code: '',
    labelEn: '',
    labelMl: '',
    scope: 'both',
    sort: maxSort + 1,
    active: true,
  };
  showPicklistModal.value = true;
}

function openEditPicklistModal(item: any) {
  isEditingPicklist.value = true;
  picklistModalError.value = null;
  picklistForm.value = {
    id: item.id,
    code: item.code,
    labelEn: item.labelEn,
    labelMl: item.labelMl || '',
    scope: item.scope || 'both',
    sort: item.sort || 0,
    active: item.active !== false,
  };
  showPicklistModal.value = true;
}

async function savePicklistItem() {
  picklistModalError.value = null;
  savingPicklist.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const type = selectedPicklistType.value;

    if (isEditingPicklist.value) {
      const payload: any = {
        labelEn: picklistForm.value.labelEn,
        labelMl: picklistForm.value.labelEn,
        sort: picklistForm.value.sort,
        active: picklistForm.value.active,
      };
      if (type === 'call-outcomes') {
        payload.scope = picklistForm.value.scope;
      }
      await $fetch(`${apiBase}/picklists/${type}/${picklistForm.value.id}`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: payload,
      });
    } else {
      const payload: any = {
        code: picklistForm.value.code,
        labelEn: picklistForm.value.labelEn,
        labelMl: picklistForm.value.labelEn,
        sort: picklistForm.value.sort,
        active: picklistForm.value.active,
      };
      if (type === 'call-outcomes') {
        payload.scope = picklistForm.value.scope;
      }
      await $fetch(`${apiBase}/picklists/${type}`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: payload,
      });
    }

    showPicklistModal.value = false;
    await selectPicklistType(type);
  } catch (err: any) {
    picklistModalError.value =
      err.data?.error?.message || err.message || 'Failed to save picklist option';
  } finally {
    savingPicklist.value = false;
  }
}

async function togglePicklistActive(item: any) {
  if (!canManagePicklists.value) return;
  togglingId.value = item.id;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const type = selectedPicklistType.value;
    const nextActive = !item.active;
    await $fetch(`${apiBase}/picklists/${type}/${item.id}`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: { active: nextActive },
    });
    item.active = nextActive;
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to update status');
  } finally {
    togglingId.value = null;
  }
}

function confirmDeletePicklistItem(item: any) {
  deletingPicklistItem.value = item;
  picklistDeleteInUse.value = false;
  picklistInUseCount.value = 0;
  picklistDeleteError.value = null;
}

async function executeDeletePicklistItem(forceDeactivate: boolean) {
  if (!deletingPicklistItem.value) return;
  deletingPicklistLoading.value = true;
  picklistDeleteError.value = null;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const type = selectedPicklistType.value;
    const url = `${apiBase}/picklists/${type}/${deletingPicklistItem.value.id}${forceDeactivate ? '?deactivateIfInUse=true' : ''}`;

    await $fetch<any>(url, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });

    deletingPicklistItem.value = null;
    picklistDeleteInUse.value = false;
    await selectPicklistType(type);
  } catch (err: any) {
    if (err.data?.error?.code === 'ITEM_IN_USE') {
      picklistDeleteInUse.value = true;
      picklistInUseCount.value = err.data.error.usageCount || 1;
    } else {
      picklistDeleteError.value = err.data?.error?.message || err.message || 'Failed to delete option';
    }
  } finally {
    deletingPicklistLoading.value = false;
  }
}

async function loadData() {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    const [uRes, rRes, aRes, setRes, bRes, tRes, docRes, deptRes, rbacRes, permRes, thRes] = await Promise.all([
      canManageUsers.value ? $fetch<any>(`${apiBase}/users`, { headers, credentials: 'include' }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
      $fetch<any>(`${apiBase}/roles`, { headers, credentials: 'include' }).catch(() => []),
      canViewAudit.value ? $fetch<any>(`${apiBase}/audit-logs`, { headers, credentials: 'include' }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
      canManageSettings.value ? $fetch<any>(`${apiBase}/settings`, { headers, credentials: 'include' }).catch(() => null) : Promise.resolve(null),
      $fetch<any>(`${apiBase}/branches`, { headers, credentials: 'include' }).catch(() => []),
      $fetch<any>(`${apiBase}/teams`, { headers, credentials: 'include' }).catch(() => []),
      $fetch<any>(`${apiBase}/doctors?activeOnly=false`, { headers, credentials: 'include' }).catch(() => []),
      $fetch<any>(`${apiBase}/picklists/departments`, { headers, credentials: 'include' }).catch(() => []),
      canManageRoles.value ? $fetch<any>(`${apiBase}/roles`, { headers, credentials: 'include' }).catch(() => []) : Promise.resolve([]),
      canManageRoles.value ? $fetch<any>(`${apiBase}/permissions`, { headers, credentials: 'include' }).catch(() => []) : Promise.resolve([]),
      canManageTherapists.value ? $fetch<any>(`${apiBase}/therapists`, { headers, credentials: 'include' }).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
    ]);

    users.value = uRes.items || [];
    therapistsDirectory.value = thRes?.data || [];
    roles.value = rRes || [];
    rbacRoles.value = Array.isArray(rbacRes) ? rbacRes : [];
    permissionGroups.value = Array.isArray(permRes) ? permRes : [];
    branches.value = bRes || [];
    teams.value = tRes || [];
    doctors.value = Array.isArray(docRes) ? docRes : [];
    adminDepartments.value = Array.isArray(deptRes) ? deptRes : [];
    auditLogs.value = aRes.items || [];
    auditTotal.value = aRes.total ?? (aRes.items?.length || 0);

    if (setRes) {
      if (setRes.calling_hours) settingsForm.value.calling_hours = { ...settingsForm.value.calling_hours, ...setRes.calling_hours };
      if (setRes.sla_minutes) settingsForm.value.sla_minutes = { ...settingsForm.value.sla_minutes, ...setRes.sla_minutes };
      if (setRes.contact_rules) settingsForm.value.contact_rules = { ...settingsForm.value.contact_rules, ...setRes.contact_rules };
      if (setRes.retention_policies) settingsForm.value.retention_policies = { ...settingsForm.value.retention_policies, ...setRes.retention_policies };
      if (setRes.invoice_numbering) settingsForm.value.invoice_numbering = { ...settingsForm.value.invoice_numbering, ...setRes.invoice_numbering };
      if (setRes.financial_year) settingsForm.value.financial_year = { ...settingsForm.value.financial_year, ...setRes.financial_year };
      if (setRes.shipping_label) settingsForm.value.shipping_label = { ...settingsForm.value.shipping_label, ...setRes.shipping_label };
      if (setRes.testimonial_followup_hours !== undefined) settingsForm.value.testimonial_followup_hours = Number(setRes.testimonial_followup_hours);
      if (Array.isArray(setRes.pipeline_config) && setRes.pipeline_config.length > 0) {
        pipelineConfig.value = JSON.parse(JSON.stringify(setRes.pipeline_config));
      }
    }

    await selectPicklistType(selectedPicklistType.value);
  } catch {
    // Handled silently
  }
}

async function saveSettings() {
  savingSettings.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    await Promise.all([
      $fetch(`${apiBase}/settings/calling_hours`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: { value: settingsForm.value.calling_hours },
      }),
      $fetch(`${apiBase}/settings/sla_minutes`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: { value: settingsForm.value.sla_minutes },
      }),
      $fetch(`${apiBase}/settings/contact_rules`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: { value: settingsForm.value.contact_rules },
      }),
      $fetch(`${apiBase}/settings/retention_policies`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: { value: settingsForm.value.retention_policies },
      }),
      $fetch(`${apiBase}/settings/invoice_numbering`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: { value: settingsForm.value.invoice_numbering },
      }),
      $fetch(`${apiBase}/settings/financial_year`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: { value: settingsForm.value.financial_year },
      }),
      $fetch(`${apiBase}/settings/shipping_label`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: { value: settingsForm.value.shipping_label },
      }),
    ]);

    alert('Settings updated successfully!');
    await loadData();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to update settings');
  } finally {
    savingSettings.value = false;
  }
}

function initiateDeactivation(user: any) {
  if (isSoleManagingDirector(user)) {
    alert('The hospital organization must have at least one active Managing Director account. You cannot deactivate the only active Managing Director.');
    return;
  }
  deactivatingUser.value = user;
  reassignTargetUserId.value = null;
  deactivationReason.value = '';
}

async function confirmDeactivation() {
  if (!deactivatingUser.value) return;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    await $fetch(`${apiBase}/users/${deactivatingUser.value.id}/deactivate`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: {
        reassignToUserId: reassignTargetUserId.value,
        reason: deactivationReason.value,
      },
    });

    deactivatingUser.value = null;
    await loadData();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to deactivate user');
  }
}

function openCreateUserModal() {
  isEditingUser.value = false;
  editingUser.value = null;
  userModalError.value = null;
  const defaultBranchId = branches.value[0]?.id ? [branches.value[0].id] : [];
  userForm.value = {
    id: 0,
    name: '',
    email: '',
    mobile: '',
    roleId: roles.value[0]?.id || null,
    branchIds: defaultBranchId,
    teamCodes: [],
    language: 'en',
    status: 'active',
    password: '',
    dutyNurse: false,
    dutyDoctor: false,
    doctorTier: 'normal',
  };
  showUserModal.value = true;
}

function openEditUserModal(user: any) {
  isEditingUser.value = true;
  editingUser.value = user;
  userModalError.value = null;
  userForm.value = {
    id: user.id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    roleId: user.role?.id || null,
    branchIds: (user.branches || []).map((b: any) => b.id),
    teamCodes: (user.teams || []).map((t: any) => t.code || t.name),
    language: user.language || 'en',
    status: user.status || 'active',
    password: '',
    dutyNurse: Boolean(user.dutyNurse),
    dutyDoctor: Boolean(user.dutyDoctor),
    doctorTier: user.doctorTier === 'specialist' ? 'specialist' : 'normal',
  };
  showUserModal.value = true;
}

async function saveUser() {
  userModalError.value = null;
  savingUser.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    if (userForm.value.branchIds.length === 0) {
      userModalError.value = 'Please select at least one branch';
      savingUser.value = false;
      return;
    }

    // Condition: Prevent demoting or deactivating the sole Managing Director
    if (isEditingUser.value && editingUser.value && isSoleManagingDirector(editingUser.value)) {
      const selectedRole = roles.value.find((r) => r.id === userForm.value.roleId);
      if (selectedRole && selectedRole.code !== 'owner') {
        userModalError.value = 'The hospital organization must have at least one active Managing Director account. You cannot change the role of the only active Managing Director.';
        savingUser.value = false;
        return;
      }
      if (userForm.value.status === 'inactive') {
        userModalError.value = 'The hospital organization must have at least one active Managing Director account. You cannot deactivate this account.';
        savingUser.value = false;
        return;
      }
    }

    if (isEditingUser.value) {
      const payload: any = {
        name: userForm.value.name,
        email: userForm.value.email,
        mobile: userForm.value.mobile,
        roleId: userForm.value.roleId,
        branchIds: userForm.value.branchIds,
        teamCodes: userForm.value.teamCodes,
        language: userForm.value.language,
        status: userForm.value.status,
        dutyNurse: userForm.value.dutyNurse,
        dutyDoctor: userForm.value.dutyDoctor,
        doctorTier: userForm.value.doctorTier,
      };
      if (userForm.value.password && userForm.value.password.trim().length >= 8) {
        payload.password = userForm.value.password.trim();
      }

      await $fetch(`${apiBase}/users/${userForm.value.id}`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: payload,
      });
    } else {
      const payload: any = {
        name: userForm.value.name,
        email: userForm.value.email,
        mobile: userForm.value.mobile,
        password: userForm.value.password,
        roleId: userForm.value.roleId,
        branchIds: userForm.value.branchIds,
        teamCodes: userForm.value.teamCodes,
        language: userForm.value.language,
        dutyNurse: userForm.value.dutyNurse,
        dutyDoctor: userForm.value.dutyDoctor,
        doctorTier: userForm.value.doctorTier,
      };

      await $fetch(`${apiBase}/users`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: payload,
      });
    }

    showUserModal.value = false;
    await loadData();
  } catch (err: any) {
    userModalError.value = err.data?.error?.message || err.message || 'Failed to save user';
  } finally {
    savingUser.value = false;
  }
}

function initiateSoftDelete(user: any) {
  if (isSoleManagingDirector(user)) {
    alert('The hospital organization must have at least one active Managing Director account. You cannot delete the only active Managing Director.');
    return;
  }
  deletingUser.value = user;
  deleteReassignTargetUserId.value = null;
  deleteReason.value = '';
}

async function confirmSoftDelete() {
  if (!deletingUser.value) return;
  executingDelete.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    await $fetch(`${apiBase}/users/${deletingUser.value.id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
      body: {
        reassignToUserId: deleteReassignTargetUserId.value,
        reason: deleteReason.value,
      },
    });

    deletingUser.value = null;
    await loadData();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to soft delete user');
  } finally {
    executingDelete.value = false;
  }
}

async function reactivateUser(user: any) {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    await $fetch(`${apiBase}/users/${user.id}/reactivate`, {
      method: 'POST',
      headers,
      credentials: 'include',
    });

    await loadData();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to reactivate user');
  }
}

function openCreateBranchModal() {
  isEditingBranch.value = false;
  branchModalError.value = null;
  branchForm.value = {
    id: 0,
    code: '',
    name: '',
    type: 'own',
    timezone: 'Asia/Kolkata',
    gstin: '',
    legalName: '',
    state: '',
    stateCode: '',
    address: '',
    openTime: '09:00',
    closeTime: '20:00',
  };
  showBranchModal.value = true;
}

function openEditBranchModal(branch: any) {
  isEditingBranch.value = true;
  branchModalError.value = null;
  branchForm.value = {
    id: branch.id,
    code: branch.code,
    name: branch.name,
    type: branch.type || 'own',
    timezone: branch.timezone || 'Asia/Kolkata',
    gstin: branch.gstin || '',
    legalName: branch.legalName || '',
    state: branch.state || '',
    stateCode: branch.stateCode || '',
    address: branch.address || '',
    openTime: branch.businessHours?.open || '09:00',
    closeTime: branch.businessHours?.close || '20:00',
  };
  showBranchModal.value = true;
}

async function saveBranch() {
  branchModalError.value = null;
  savingBranch.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    const payload: any = {
      name: branchForm.value.name.trim(),
      type: branchForm.value.type,
      timezone: branchForm.value.timezone.trim() || 'Asia/Kolkata',
      gstin: branchForm.value.gstin.trim().toUpperCase() || null,
      legalName: branchForm.value.legalName.trim() || null,
      state: branchForm.value.state.trim() || null,
      stateCode: branchForm.value.stateCode.trim() || null,
      address: branchForm.value.address.trim() || null,
      businessHours: {
        open: branchForm.value.openTime || '09:00',
        close: branchForm.value.closeTime || '20:00',
        days: [1, 2, 3, 4, 5, 6],
      },
    };

    if (isEditingBranch.value) {
      await $fetch(`${apiBase}/branches/${branchForm.value.id}`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: payload,
      });
    } else {
      payload.code = branchForm.value.code.trim().toUpperCase();
      await $fetch(`${apiBase}/branches`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: payload,
      });
    }

    showBranchModal.value = false;
    await loadData();
  } catch (err: any) {
    branchModalError.value = err.data?.error?.message || err.message || 'Failed to save branch';
  } finally {
    savingBranch.value = false;
  }
}

async function archiveBranch(branch: any) {
  if (branch.code === 'MAIN') {
    alert('Cannot archive the primary MAIN campus branch.');
    return;
  }
  if (!confirm(`Are you sure you want to archive branch "${branch.name}" (${branch.code})?`)) return;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    await $fetch(`${apiBase}/branches/${branch.id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });

    await loadData();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to archive branch');
  }
}

// Doctor Operations
function openCreateDoctorModal() {
  isEditingDoctor.value = false;
  doctorModalError.value = null;
  doctorForm.value = {
    id: 0,
    name: '',
    departmentId: adminDepartments.value[0]?.id || 0,
    qualification: '',
    designation: 'Consultant',
    opdTiming: '09:00 AM - 01:00 PM (Mon-Sat)',
    roomNo: '',
    consultationFee: 500,
    phone: '',
    email: '',
    active: true,
    sort: doctors.value.length + 1,
  };
  showDoctorModal.value = true;
}

function openEditDoctorModal(doc: any) {
  isEditingDoctor.value = true;
  doctorModalError.value = null;
  doctorForm.value = {
    id: doc.id,
    name: doc.name,
    departmentId: doc.departmentId,
    qualification: doc.qualification,
    designation: doc.designation || '',
    opdTiming: doc.opdTiming || '',
    roomNo: doc.roomNo || '',
    consultationFee: doc.consultationFee || 0,
    phone: doc.phone || '',
    email: doc.email || '',
    active: doc.active !== false,
    sort: doc.sort || 0,
  };
  showDoctorModal.value = true;
}

async function saveDoctor() {
  doctorModalError.value = null;
  savingDoctor.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};

    const payload = {
      name: doctorForm.value.name.trim(),
      departmentId: Number(doctorForm.value.departmentId),
      qualification: doctorForm.value.qualification.trim(),
      designation: doctorForm.value.designation.trim() || undefined,
      opdTiming: doctorForm.value.opdTiming.trim() || undefined,
      roomNo: doctorForm.value.roomNo.trim() || undefined,
      consultationFee: Number(doctorForm.value.consultationFee) || 0,
      phone: doctorForm.value.phone.trim() || undefined,
      email: doctorForm.value.email.trim() || undefined,
      active: doctorForm.value.active,
      sort: Number(doctorForm.value.sort) || 0,
    };

    if (isEditingDoctor.value) {
      await $fetch(`${apiBase}/doctors/${doctorForm.value.id}`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: payload,
      });
    } else {
      await $fetch(`${apiBase}/doctors`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: payload,
      });
    }

    showDoctorModal.value = false;
    await fetchDoctors();
  } catch (err: any) {
    doctorModalError.value = err.data?.error?.message || err.message || 'Failed to save doctor';
  } finally {
    savingDoctor.value = false;
  }
}

async function toggleDoctorActive(doc: any) {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/doctors/${doc.id}`, {
      method: 'PUT',
      headers,
      credentials: 'include',
      body: { active: doc.active === false ? true : false },
    });
    await fetchDoctors();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to toggle doctor status');
  }
}

async function deleteDoctorConfirm(doc: any) {
  if (!confirm(`Are you sure you want to remove ${doc.name}?`)) return;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/doctors/${doc.id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    await fetchDoctors();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to delete doctor');
  }
}

async function fetchDoctors() {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const res = await $fetch<any>(`${apiBase}/doctors?activeOnly=false`, {
      headers,
      credentials: 'include',
    });
    doctors.value = Array.isArray(res) ? res : [];
  } catch (err) {
    console.error('Failed to load doctors:', err);
  }
}

// Database & Backups Management State
const backupsLoading = ref(false);
const creatingBackup = ref(false);
const backupStats = ref<any>(null);
const backupsList = ref<any[]>([]);

// Restore modal state
const showRestoreModal = ref(false);
const selectedBackupForRestore = ref<any>(null);
const restoreConfirmText = ref('');
const isRestoring = ref(false);
const restoreSuccessMessage = ref('');
const restoreErrorMessage = ref('');

const getBackupAuthHeaders = (): Record<string, string> => {
  const token = authStore.token || authStore.accessToken || (typeof window !== 'undefined' ? localStorage.getItem('hospital_crm_token') : null);
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const fetchBackups = async () => {
  if (!canManageBackups.value) return;
  backupsLoading.value = true;
  try {
    const res = await $fetch<any>(`${apiBase}/admin/backups`, {
      headers: getBackupAuthHeaders(),
      credentials: 'include',
    });
    backupStats.value = res.stats;
    backupsList.value = res.backups || [];
  } catch (err) {
    console.error('Failed to load backups data', err);
  } finally {
    backupsLoading.value = false;
  }
};

const triggerBackup = async () => {
  creatingBackup.value = true;
  try {
    const res = await $fetch<any>(`${apiBase}/admin/backups`, {
      method: 'POST',
      headers: getBackupAuthHeaders(),
      credentials: 'include',
    });
    alert(`Backup created successfully! (${res.backup?.sizeFormatted || 'Saved'})`);
    await fetchBackups();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to create database backup');
  } finally {
    creatingBackup.value = false;
  }
};

const downloadBackup = async (filename: string) => {
  try {
    const res = await fetch(`${apiBase}/admin/backups/${encodeURIComponent(filename)}/download`, {
      headers: getBackupAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (err: any) {
    alert(err.message || 'Failed to download backup archive');
  }
};

const backupFileInput = ref<HTMLInputElement | null>(null);
const isUploadingBackup = ref(false);

const triggerFileInput = () => {
  backupFileInput.value?.click();
};

const handleBackupUpload = async (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  const name = file.name.toLowerCase();
  if (!name.endsWith('.sql.gz') && !name.endsWith('.gz')) {
    alert('Please select a valid .sql.gz backup file.');
    target.value = '';
    return;
  }

  isUploadingBackup.value = true;
  const formData = new FormData();
  formData.append('file', file);

  try {
    const res = await fetch(`${apiBase}/admin/backups/upload`, {
      method: 'POST',
      headers: getBackupAuthHeaders(),
      credentials: 'include',
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || 'Failed to upload backup file.');
    }

    await fetchBackups();

    const shouldRestore = confirm(
      `Backup file '${data.backup?.filename || file.name}' uploaded and verified successfully!\n\nWould you like to restore your database from this backup now?`
    );

    if (shouldRestore && data.backup) {
      openRestoreModal(data.backup);
    }
  } catch (err: any) {
    alert(err.message || 'Error uploading backup file.');
  } finally {
    isUploadingBackup.value = false;
    target.value = '';
  }
};

const openRestoreModal = (backup: any) => {
  selectedBackupForRestore.value = backup;
  restoreConfirmText.value = '';
  restoreSuccessMessage.value = '';
  restoreErrorMessage.value = '';
  showRestoreModal.value = true;
};

const executeRestore = async () => {
  if (restoreConfirmText.value !== 'RESTORE' || !selectedBackupForRestore.value) return;
  isRestoring.value = true;
  restoreErrorMessage.value = '';
  restoreSuccessMessage.value = '';

  try {
    const res = await $fetch<any>(`${apiBase}/admin/backups/${encodeURIComponent(selectedBackupForRestore.value.filename)}/restore`, {
      method: 'POST',
      headers: getBackupAuthHeaders(),
      credentials: 'include',
      body: { confirm: 'RESTORE' },
    });
    restoreSuccessMessage.value = `Database restored successfully! A safety rollback snapshot '${res.rollbackSnapshot}' was saved prior to restoration.`;
    await fetchBackups();
  } catch (err: any) {
    restoreErrorMessage.value = err.data?.error?.message || 'Failed to restore database from backup archive';
  } finally {
    isRestoring.value = false;
  }
};

const deleteBackupArchive = async (backup: any) => {
  if (!confirm(`Are you sure you want to permanently delete backup '${backup.filename}'?`)) return;
  try {
    await $fetch<any>(`${apiBase}/admin/backups/${encodeURIComponent(backup.filename)}`, {
      method: 'DELETE',
      headers: getBackupAuthHeaders(),
      credentials: 'include',
    });
    await fetchBackups();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to delete backup archive');
  }
};

// Courier Partners Management
const couriers = ref<any[]>([]);
const courierSearch = ref('');
const couriersLoading = ref(false);
const showCourierModal = ref(false);
const isEditingCourier = ref(false);
const savingCourier = ref(false);
const courierFormError = ref('');
const courierForm = ref({
  id: null as number | null,
  code: '',
  name: '',
  trackingUrlTemplate: '',
  active: true,
  sort: 0,
});

const filteredCouriers = computed(() => {
  if (!courierSearch.value.trim()) return couriers.value;
  const q = courierSearch.value.toLowerCase().trim();
  return couriers.value.filter(
    (c: any) => c.name?.toLowerCase().includes(q) || c.code?.toLowerCase().includes(q)
  );
});

const fetchCouriers = async () => {
  if (!canManageSettings.value) return;
  couriersLoading.value = true;
  try {
    const res = await $fetch<any>(`${apiBase}/admin/couriers`, {
      headers: getBackupAuthHeaders(),
      credentials: 'include',
    });
    couriers.value = res.couriers || (Array.isArray(res) ? res : []);
  } catch (err: any) {
    console.error('Failed to load couriers:', err);
  } finally {
    couriersLoading.value = false;
  }
};

const openCreateCourierModal = () => {
  isEditingCourier.value = false;
  courierFormError.value = '';
  courierForm.value = {
    id: null,
    code: '',
    name: '',
    trackingUrlTemplate: '',
    active: true,
    sort: couriers.value.length + 1,
  };
  showCourierModal.value = true;
};

const openEditCourierModal = (c: any) => {
  isEditingCourier.value = true;
  courierFormError.value = '';
  courierForm.value = {
    id: c.id,
    code: c.code,
    name: c.name,
    trackingUrlTemplate: c.trackingUrlTemplate || '',
    active: c.active !== false,
    sort: c.sort ?? 0,
  };
  showCourierModal.value = true;
};

const toggleCourierActive = async (c: any) => {
  try {
    await $fetch<any>(`${apiBase}/admin/couriers/${c.id}`, {
      method: 'PATCH',
      headers: getBackupAuthHeaders(),
      credentials: 'include',
      body: { active: !c.active },
    });
    c.active = !c.active;
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to update courier partner status');
  }
};

const saveCourier = async () => {
  if (!courierForm.value.name.trim()) {
    courierFormError.value = 'Please provide a partner display name';
    return;
  }
  if (!isEditingCourier.value && !courierForm.value.code.trim()) {
    courierFormError.value = 'Please provide a unique partner code';
    return;
  }

  savingCourier.value = true;
  courierFormError.value = '';

  try {
    if (isEditingCourier.value && courierForm.value.id) {
      await $fetch<any>(`${apiBase}/admin/couriers/${courierForm.value.id}`, {
        method: 'PATCH',
        headers: getBackupAuthHeaders(),
        credentials: 'include',
        body: {
          name: courierForm.value.name.trim(),
          trackingUrlTemplate: courierForm.value.trackingUrlTemplate.trim() || null,
          sort: courierForm.value.sort,
          active: courierForm.value.active,
        },
      });
    } else {
      await $fetch<any>(`${apiBase}/admin/couriers`, {
        method: 'POST',
        headers: getBackupAuthHeaders(),
        credentials: 'include',
        body: {
          code: courierForm.value.code.trim(),
          name: courierForm.value.name.trim(),
          trackingUrlTemplate: courierForm.value.trackingUrlTemplate.trim() || null,
          sort: courierForm.value.sort,
          active: courierForm.value.active,
        },
      });
    }
    showCourierModal.value = false;
    await fetchCouriers();
  } catch (err: any) {
    courierFormError.value = err.data?.error?.message || 'Failed to save courier partner';
  } finally {
    savingCourier.value = false;
  }
};

onMounted(() => {
  if (['telecaller_manager', 'support_telecaller', 'caller', 'doctor', 'admission_specialist', 'aftercare_executive'].includes(userRoleCode.value)) {
    navigateTo('/');
    return;
  }
  loadData();
  fetchShiprocketSettings();
  if (activeTab.value === 'audit') {
    fetchAuditLogs();
  } else if (activeTab.value === 'couriers') {
    fetchCouriers();
  } else if (activeTab.value === 'backups') {
    fetchBackups();
  } else if (activeTab.value === 'rooms') {
    fetchRoomsData();
  } else if (activeTab.value === 'expense_headers') {
    fetchExpenseHeaders();
  } else if (activeTab.value === 'therapy_catalog') {
    fetchTherapyCatalog();
  } else if (activeTab.value === 'treatment_packages') {
    fetchTreatmentPackages();
  } else if (activeTab.value === 'lab_tests') {
    fetchLabTestsCatalog();
  }
});

// ==================== ROOMS & BEDS MANAGEMENT ====================
const roomsSubView = ref<'rooms' | 'types'>('rooms');
const roomTypes = ref<any[]>([]);
const roomsList = ref<any[]>([]);
const loadingRooms = ref(false);
const roomFilterBranchId = ref<number | ''>('');
const roomFilterTypeId = ref<number | ''>('');

const showRoomTypeModal = ref(false);
const editingRoomTypeId = ref<number | null>(null);
const savingRoomType = ref(false);
const roomTypeError = ref<string | null>(null);
const roomTypeForm = ref({
  name: '',
  dailyRate: undefined as number | undefined,
  description: '',
});

const showRoomModal = ref(false);
const savingRoom = ref(false);
const roomModalError = ref<string | null>(null);
const roomForm = ref({
  branchId: 0,
  roomTypeId: 0,
  roomNumber: '',
  floor: '',
  bedLabelsText: 'Bed A',
});

const showAddBedModal = ref(false);
const targetRoomForBed = ref<any>(null);
const newBedLabel = ref('');
const savingBed = ref(false);
const bedModalError = ref<string | null>(null);

const filteredRooms = computed(() => {
  return roomsList.value.filter((r) => {
    if (roomFilterBranchId.value && r.branchId !== roomFilterBranchId.value) return false;
    if (roomFilterTypeId.value && r.roomTypeId !== roomFilterTypeId.value) return false;
    return true;
  });
});

const bedStats = computed(() => {
  let total = 0;
  let available = 0;
  let occupied = 0;
  let maintenance = 0;
  for (const r of filteredRooms.value) {
    for (const b of r.beds || []) {
      total++;
      if (b.status === 'available' && b.active) available++;
      else if (b.status === 'occupied') occupied++;
      else maintenance++;
    }
  }
  return { total, available, occupied, maintenance };
});

async function fetchRoomsData() {
  loadingRooms.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const [rtRes, rmRes] = await Promise.all([
      $fetch<any[]>(`${apiBase}/room-types`, { headers, credentials: 'include' }),
      $fetch<any[]>(`${apiBase}/rooms`, { headers, credentials: 'include' }),
    ]);
    roomTypes.value = Array.isArray(rtRes) ? rtRes : [];
    roomsList.value = Array.isArray(rmRes) ? rmRes : [];
  } catch (err) {
    console.error('Failed to load rooms & beds:', err);
  } finally {
    loadingRooms.value = false;
  }
}

function openAddRoomTypeModal(rt?: any) {
  roomTypeError.value = null;
  if (rt) {
    editingRoomTypeId.value = rt.id;
    roomTypeForm.value = {
      name: rt.name,
      dailyRate: rt.dailyRate ? Number(rt.dailyRate) : undefined,
      description: rt.description || '',
    };
  } else {
    editingRoomTypeId.value = null;
    roomTypeForm.value = { name: '', dailyRate: undefined, description: '' };
  }
  showRoomTypeModal.value = true;
}

async function saveRoomType() {
  savingRoomType.value = true;
  roomTypeError.value = null;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const body = {
      name: roomTypeForm.value.name.trim(),
      dailyRate: roomTypeForm.value.dailyRate ?? null,
      description: roomTypeForm.value.description.trim() || null,
    };
    if (editingRoomTypeId.value) {
      await $fetch(`${apiBase}/room-types/${editingRoomTypeId.value}`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body,
      });
    } else {
      await $fetch(`${apiBase}/room-types`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body,
      });
    }
    showRoomTypeModal.value = false;
    await fetchRoomsData();
  } catch (err: any) {
    roomTypeError.value = err?.data?.error?.message || 'Failed to save room type';
  } finally {
    savingRoomType.value = false;
  }
}

async function deleteRoomType(rt: any) {
  if (!confirm(`Delete room type "${rt.name}"?`)) return;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/room-types/${rt.id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    await fetchRoomsData();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to delete room type');
  }
}

function openAddRoomModal() {
  roomModalError.value = null;
  roomForm.value = {
    branchId: branches.value[0]?.id || 0,
    roomTypeId: roomTypes.value[0]?.id || 0,
    roomNumber: '',
    floor: '',
    bedLabelsText: 'Bed A',
  };
  showRoomModal.value = true;
}

async function saveRoom() {
  savingRoom.value = true;
  roomModalError.value = null;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const bedLabels = roomForm.value.bedLabelsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await $fetch(`${apiBase}/rooms`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: {
        branchId: roomForm.value.branchId,
        roomTypeId: roomForm.value.roomTypeId,
        roomNumber: roomForm.value.roomNumber.trim(),
        floor: roomForm.value.floor.trim() || null,
        bedLabels: bedLabels.length > 0 ? bedLabels : ['Bed A'],
      },
    });
    showRoomModal.value = false;
    await fetchRoomsData();
  } catch (err: any) {
    roomModalError.value = err?.data?.error?.message || 'Failed to create room';
  } finally {
    savingRoom.value = false;
  }
}

async function deleteRoom(r: any) {
  if (!confirm(`Delete room "${r.roomNumber}" and its beds?`)) return;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/rooms/${r.id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    await fetchRoomsData();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to delete room');
  }
}

function openAddBedModal(room: any) {
  targetRoomForBed.value = room;
  newBedLabel.value = '';
  bedModalError.value = null;
  showAddBedModal.value = true;
}

async function saveNewBed() {
  if (!targetRoomForBed.value || !newBedLabel.value.trim()) return;
  savingBed.value = true;
  bedModalError.value = null;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/rooms/${targetRoomForBed.value.id}/beds`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: { bedLabel: newBedLabel.value.trim() },
    });
    showAddBedModal.value = false;
    await fetchRoomsData();
  } catch (err: any) {
    bedModalError.value = err?.data?.error?.message || 'Failed to add bed';
  } finally {
    savingBed.value = false;
  }
}

async function toggleBedMaintenance(b: any) {
  if (b.status === 'occupied') return;
  const nextStatus = b.status === 'maintenance' ? 'available' : 'maintenance';
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/beds/${b.id}`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: { status: nextStatus },
    });
    await fetchRoomsData();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to update bed status');
  }
}

async function deleteBed(b: any) {
  if (!confirm(`Remove bed "${b.bedLabel}"?`)) return;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/beds/${b.id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    await fetchRoomsData();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to remove bed');
  }
}

// ==================== EXPENSE HEADERS MANAGEMENT ====================
const expenseHeaders = ref<any[]>([]);
const showExpenseHeaderForm = ref(false);
const editingExpenseHeaderId = ref<number | null>(null);
const expenseHeaderForm = ref({
  name: '',
  description: '',
  sortOrder: 0,
  active: true,
});

async function fetchExpenseHeaders() {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const res: any = await $fetch(`${apiBase}/expense-headers?includeInactive=true`, {
      headers,
      credentials: 'include',
    });
    expenseHeaders.value = res?.data || [];
  } catch (err) {
    console.error('Failed to load expense headers:', err);
  }
}

function openCreateExpenseHeader() {
  editingExpenseHeaderId.value = null;
  expenseHeaderForm.value = { name: '', description: '', sortOrder: expenseHeaders.value.length + 1, active: true };
  showExpenseHeaderForm.value = true;
}

function openEditExpenseHeader(h: any) {
  editingExpenseHeaderId.value = h.id;
  expenseHeaderForm.value = {
    name: h.name || '',
    description: h.description || '',
    sortOrder: h.sortOrder ?? 0,
    active: Boolean(h.active),
  };
  showExpenseHeaderForm.value = true;
}

async function saveExpenseHeader() {
  if (!expenseHeaderForm.value.name.trim()) {
    alert('Header name is required');
    return;
  }
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const url = editingExpenseHeaderId.value
      ? `${apiBase}/expense-headers/${editingExpenseHeaderId.value}`
      : `${apiBase}/expense-headers`;
    const method = editingExpenseHeaderId.value ? 'PATCH' : 'POST';
    await $fetch(url, {
      method,
      headers,
      credentials: 'include',
      body: expenseHeaderForm.value,
    });
    showExpenseHeaderForm.value = false;
    await fetchExpenseHeaders();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to save expense header');
  }
}

async function toggleExpenseHeaderActive(h: any) {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/expense-headers/${h.id}`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: { active: !h.active },
    });
    await fetchExpenseHeaders();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to update status');
  }
}

async function removeExpenseHeader(id: number) {
  if (!confirm('Delete this expense header?')) return;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/expense-headers/${id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    await fetchExpenseHeaders();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to delete expense header');
  }
}

// ==================== THERAPY CATALOG MANAGEMENT ====================
const therapyCatalog = ref<any[]>([]);
const showTherapyForm = ref(false);
const editingTherapyId = ref<number | null>(null);
const therapyForm = ref({
  category: 'therapy' as 'therapy' | 'physiotherapy',
  labelEn: '',
  durationMinutes: 60,
  price: 0,
  gstRate: 0,
  active: true,
});

async function fetchTherapyCatalog() {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const res: any = await $fetch(`${apiBase}/therapy/catalog?includeInactive=true`, {
      headers,
      credentials: 'include',
    });
    therapyCatalog.value = res?.data || [];
  } catch (err) {
    console.error('Failed to load therapy catalog:', err);
  }
}

function openCreateTherapy() {
  editingTherapyId.value = null;
  therapyForm.value = { category: 'therapy', labelEn: '', durationMinutes: 60, price: 0, gstRate: 0, active: true };
  showTherapyForm.value = true;
}

function openEditTherapy(th: any) {
  editingTherapyId.value = th.id;
  therapyForm.value = {
    category: th.category === 'physiotherapy' ? 'physiotherapy' : 'therapy',
    labelEn: th.labelEn || '',
    durationMinutes: th.durationMinutes ?? 60,
    price: Number(th.price || 0),
    gstRate: Number(th.gstRate || 0),
    active: Boolean(th.active),
  };
  showTherapyForm.value = true;
}

async function saveTherapyCatalog() {
  if (!therapyForm.value.labelEn.trim()) {
    alert('Therapy name is required');
    return;
  }
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const url = editingTherapyId.value
      ? `${apiBase}/therapy/catalog/${editingTherapyId.value}`
      : `${apiBase}/therapy/catalog`;
    const method = editingTherapyId.value ? 'PATCH' : 'POST';
    await $fetch(url, {
      method,
      headers,
      credentials: 'include',
      body: therapyForm.value,
    });
    showTherapyForm.value = false;
    await fetchTherapyCatalog();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to save therapy');
  }
}

// ==================== TREATMENT PACKAGES MANAGEMENT ====================
const treatmentPackages = ref<any[]>([]);
const showPackageForm = ref(false);
const editingPackageId = ref<number | null>(null);
const packageForm = ref({
  name: '',
  description: '',
  durationDays: 7,
  sacCode: '999311',
  gstRate: 0,
  totalPrice: 0,
  isActive: true,
  items: [] as Array<{ description: string; hsnSac: string; quantity: number; unitPrice: number; gstRate: number }>,
});

async function fetchTreatmentPackages() {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const res: any = await $fetch(`${apiBase}/treatment-packages?includeInactive=true`, {
      headers,
      credentials: 'include',
    });
    treatmentPackages.value = res?.data || [];
  } catch (err) {
    console.error('Failed to load treatment packages:', err);
  }
}

function openCreatePackage() {
  editingPackageId.value = null;
  packageForm.value = {
    name: '',
    description: '',
    durationDays: 7,
    sacCode: '999311',
    gstRate: 0,
    totalPrice: 0,
    isActive: true,
    items: [],
  };
  showPackageForm.value = true;
}

function openEditPackage(pkg: any) {
  editingPackageId.value = pkg.id;
  packageForm.value = {
    name: pkg.name || '',
    description: pkg.description || '',
    durationDays: pkg.durationDays ?? 1,
    sacCode: pkg.sacCode || '999311',
    gstRate: Number(pkg.gstRate || 0),
    totalPrice: Number(pkg.totalPrice || 0),
    isActive: Boolean(pkg.isActive),
    items: (pkg.items || []).map((it: any) => ({
      description: it.description || '',
      hsnSac: it.hsnSac || '999311',
      quantity: Number(it.quantity || 1),
      unitPrice: Number(it.unitPrice || 0),
      gstRate: Number(it.gstRate || 0),
    })),
  };
  showPackageForm.value = true;
}

function addPackageItem() {
  packageForm.value.items.push({
    description: '',
    hsnSac: packageForm.value.sacCode || '999311',
    quantity: 1,
    unitPrice: 0,
    gstRate: packageForm.value.gstRate || 0,
  });
}

async function saveTreatmentPackage() {
  if (!packageForm.value.name.trim()) {
    alert('Package name is required');
    return;
  }
  const validItems = packageForm.value.items.filter((i) => i.description.trim());
  const payload = {
    ...packageForm.value,
    items: validItems,
    totalPrice:
      validItems.length > 0
        ? validItems.reduce((sum, i) => sum + (Number(i.quantity) || 1) * (Number(i.unitPrice) || 0), 0)
        : Number(packageForm.value.totalPrice || 0),
  };
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const url = editingPackageId.value
      ? `${apiBase}/treatment-packages/${editingPackageId.value}`
      : `${apiBase}/treatment-packages`;
    const method = editingPackageId.value ? 'PATCH' : 'POST';
    await $fetch(url, {
      method,
      headers,
      credentials: 'include',
      body: payload,
    });
    showPackageForm.value = false;
    await fetchTreatmentPackages();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to save treatment package');
  }
}

async function deleteTreatmentPackage(id: number) {
  if (!confirm('Delete this treatment package?')) return;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/treatment-packages/${id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    await fetchTreatmentPackages();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to delete treatment package');
  }
}

const shiprocketForm = ref({
  enabled: false,
  email: '',
  password: '',
  pickupLocation: 'Primary',
  pickupPincode: '',
  webhookSecret: '',
  defaultLength: 15,
  defaultBreadth: 12,
  defaultHeight: 8,
  defaultWeightKg: 0.5,
});
const shiprocketPickupLocations = ref<any[]>([]);
const testingShiprocket = ref(false);
const savingShiprocket = ref(false);
const shiprocketTestMsg = ref('');
const shiprocketTestOk = ref(false);

async function fetchShiprocketSettings() {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const res: any = await $fetch(`${apiBase}/settings/shiprocket`, { headers, credentials: 'include' });
    if (res?.config) Object.assign(shiprocketForm.value, res.config);
  } catch {}
}

function onShiprocketPickupChange() {
  const found = shiprocketPickupLocations.value.find(
    (l) => l.pickupLocation === shiprocketForm.value.pickupLocation
  );
  if (found?.pincode) shiprocketForm.value.pickupPincode = String(found.pincode);
}

async function testShiprocket() {
  testingShiprocket.value = true;
  shiprocketTestMsg.value = '';
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const res: any = await $fetch(`${apiBase}/settings/shiprocket/test`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: shiprocketForm.value,
    });
    shiprocketPickupLocations.value = res?.pickupLocations || [];
    if (shiprocketPickupLocations.value.length > 0 && !shiprocketForm.value.pickupPincode) {
      shiprocketForm.value.pickupLocation = shiprocketPickupLocations.value[0].pickupLocation;
      shiprocketForm.value.pickupPincode = String(shiprocketPickupLocations.value[0].pincode || '');
    }
    shiprocketTestOk.value = true;
    shiprocketTestMsg.value = `Connected! Found ${shiprocketPickupLocations.value.length} pickup location(s).`;
  } catch (err: any) {
    shiprocketTestOk.value = false;
    shiprocketTestMsg.value = err?.data?.message || err?.data?.error?.message || 'Connection failed';
  } finally {
    testingShiprocket.value = false;
  }
}

async function saveShiprocketSettings() {
  savingShiprocket.value = true;
  shiprocketTestMsg.value = '';
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/settings/shiprocket`, {
      method: 'PUT',
      headers,
      credentials: 'include',
      body: shiprocketForm.value,
    });
    shiprocketTestOk.value = true;
    shiprocketTestMsg.value = 'Shiprocket settings saved.';
  } catch (err: any) {
    shiprocketTestOk.value = false;
    shiprocketTestMsg.value = err?.data?.message || 'Failed to save Shiprocket settings';
  } finally {
    savingShiprocket.value = false;
  }
}

// ==================== LAB TESTS CATALOG MANAGEMENT ====================
const labTestsCatalog = ref<any[]>([]);
const showLabTestForm = ref(false);
const editingLabTestId = ref<number | null>(null);
const formSelectedChildToAdd = ref<number | null>(null);
const labTestForm = ref({
  name: '',
  category: 'blood_test',
  unit: '',
  referenceRange: '',
  parentIds: [] as number[],
  childIds: [] as number[],
  sortOrder: 0,
  sacCode: '999312',
  gstRate: 0,
  price: 0,
  isActive: true,
});

const labTestParentOptions = computed(() =>
  labTestsCatalog.value.filter(
    (lt: any) => lt.id !== editingLabTestId.value && !labTestForm.value.childIds.includes(lt.id)
  )
);

const labTestFormChildCandidates = computed(() =>
  labTestsCatalog.value.filter(
    (lt: any) =>
      lt.id !== editingLabTestId.value &&
      !labTestForm.value.childIds.includes(lt.id) &&
      !labTestForm.value.parentIds.includes(lt.id)
  )
);

const labTestFormSelectedChildren = computed(() =>
  labTestForm.value.childIds
    .map((cid) => labTestsCatalog.value.find((lt: any) => lt.id === cid))
    .filter(Boolean)
);

function addChildToForm() {
  if (!formSelectedChildToAdd.value) return;
  if (!labTestForm.value.childIds.includes(formSelectedChildToAdd.value)) {
    labTestForm.value.childIds.push(formSelectedChildToAdd.value);
  }
  formSelectedChildToAdd.value = null;
}

function removeChildFromForm(childId: number) {
  labTestForm.value.childIds = labTestForm.value.childIds.filter((id) => id !== childId);
}

const manageSubTestsParent = ref<any | null>(null);
const manageModalChildIds = ref<number[]>([]);
const modalSelectedChildToAdd = ref<number | null>(null);
const savingSubTestsModal = ref(false);

const manageModalChildCandidates = computed(() => {
  if (!manageSubTestsParent.value) return [];
  return labTestsCatalog.value.filter(
    (lt: any) => lt.id !== manageSubTestsParent.value.id && !manageModalChildIds.value.includes(lt.id)
  );
});

const manageModalSelectedChildren = computed(() =>
  manageModalChildIds.value
    .map((cid) => labTestsCatalog.value.find((lt: any) => lt.id === cid))
    .filter(Boolean)
);

function openManageSubTestsModal(lt: any) {
  manageSubTestsParent.value = lt;
  manageModalChildIds.value = Array.isArray(lt.subTests) ? lt.subTests.map((s: any) => s.id) : [];
  modalSelectedChildToAdd.value = null;
}

function addChildToManageModal() {
  if (!modalSelectedChildToAdd.value) return;
  if (!manageModalChildIds.value.includes(modalSelectedChildToAdd.value)) {
    manageModalChildIds.value.push(modalSelectedChildToAdd.value);
  }
  modalSelectedChildToAdd.value = null;
}

function removeChildFromManageModal(childId: number) {
  manageModalChildIds.value = manageModalChildIds.value.filter((id) => id !== childId);
}

async function saveManageSubTests() {
  if (!manageSubTestsParent.value) return;
  savingSubTestsModal.value = true;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/lab-tests/${manageSubTestsParent.value.id}`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: {
        childIds: manageModalChildIds.value,
      },
    });
    manageSubTestsParent.value = null;
    await fetchLabTestsCatalog();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to update sub-tests');
  } finally {
    savingSubTestsModal.value = false;
  }
}

async function fetchLabTestsCatalog() {
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const res: any = await $fetch(`${apiBase}/lab-tests?includeInactive=true`, {
      headers,
      credentials: 'include',
    });
    labTestsCatalog.value = res?.data || [];
  } catch (err) {
    console.error('Failed to load lab tests catalog:', err);
  }
}

function openCreateLabTest() {
  editingLabTestId.value = null;
  formSelectedChildToAdd.value = null;
  labTestForm.value = { name: '', category: 'blood_test', unit: '', referenceRange: '', parentIds: [], childIds: [], sortOrder: 0, sacCode: '999312', gstRate: 0, price: 0, isActive: true };
  showLabTestForm.value = true;
}

function openEditLabTest(lt: any) {
  editingLabTestId.value = lt.id;
  formSelectedChildToAdd.value = null;
  const parentIds = Array.isArray(lt.parentIds)
    ? [...lt.parentIds]
    : lt.parentId
      ? [lt.parentId]
      : [];
  const childIds = Array.isArray(lt.subTests) ? lt.subTests.map((s: any) => s.id) : [];
  labTestForm.value = {
    name: lt.name || '',
    category: lt.category || 'blood_test',
    unit: lt.unit || '',
    referenceRange: lt.referenceRange || '',
    parentIds,
    childIds,
    sortOrder: Number(lt.sortOrder || 0),
    sacCode: lt.sacCode || '999312',
    gstRate: Number(lt.gstRate || 0),
    price: Number(lt.price || 0),
    isActive: Boolean(lt.isActive),
  };
  showLabTestForm.value = true;
}

async function saveLabTest() {
  if (!labTestForm.value.name.trim()) {
    alert('Test name is required');
    return;
  }
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    const url = editingLabTestId.value
      ? `${apiBase}/lab-tests/${editingLabTestId.value}`
      : `${apiBase}/lab-tests`;
    const method = editingLabTestId.value ? 'PATCH' : 'POST';
    await $fetch(url, {
      method,
      headers,
      credentials: 'include',
      body: labTestForm.value,
    });
    showLabTestForm.value = false;
    await fetchLabTestsCatalog();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to save lab test');
  }
}

async function deleteLabTest(id: number) {
  if (!confirm('Delete this lab test from catalog?')) return;
  try {
    const headers: Record<string, string> = authStore.accessToken
      ? { Authorization: `Bearer ${authStore.accessToken}` }
      : {};
    await $fetch(`${apiBase}/lab-tests/${id}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    await fetchLabTestsCatalog();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to delete lab test');
  }
}
</script>
