<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {{ t('cases.title') }}
        </h1>
      </div>

      <div class="flex items-center space-x-3">
        <!-- Board / List View Toggle -->
        <div class="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            @click="setViewMode('board')"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
              viewMode === 'board'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            ]"
          >
            <UIcon name="i-heroicons-view-columns" class="w-4 h-4" />
            <span>Board</span>
          </button>
          <button
            type="button"
            @click="setViewMode('list')"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
              viewMode === 'list'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            ]"
          >
            <UIcon name="i-heroicons-list-bullet" class="w-4 h-4" />
            <span>List</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Stage Pipeline Tabs (List View) -->
    <div v-if="viewMode === 'list'" class="flex items-center space-x-1.5 overflow-x-auto pb-2 scrollbar-thin">
      <button
        v-for="stg in stageTabs"
        :key="stg.key"
        type="button"
        @click="selectedStage = stg.key; page = 1; fetchCases()"
        :class="[
          'px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all min-h-[44px] flex items-center gap-2 cursor-pointer',
          selectedStage === stg.key
            ? 'bg-teal-600 text-white shadow-md shadow-teal-500/20'
            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
        ]"
      >
        <span>{{ stg.label }}</span>
        <span
          :class="[
            'text-xs px-2 py-0.5 rounded-full font-mono font-bold transition-colors',
            selectedStage === stg.key
              ? 'bg-white/20 text-white'
              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
          ]"
        >
          {{ stageCounts[stg.key] ?? 0 }}
        </span>
      </button>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="py-12 flex justify-center items-center">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
    </div>

    <!-- Empty State (List View) -->
    <div
      v-else-if="viewMode === 'list' && cases.length === 0"
      class="bg-white dark:bg-slate-800 rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-700 shadow-sm"
    >
      <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400">
        <UIcon name="i-heroicons-briefcase" class="w-8 h-8" />
      </div>
      <h3 class="text-base font-semibold text-slate-800 dark:text-slate-200">
        {{ t('tasks.no_tasks') }}
      </h3>
      <p class="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
        No patient cases found matching your filters.
      </p>
    </div>

    <!-- Draggable Kanban Board View -->
    <div v-else-if="viewMode === 'board'" class="overflow-x-auto pb-4">
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 min-w-[980px] xl:min-w-0 items-start">
        <div
          v-for="col in kanbanColumns"
          :key="col.key"
          @dragenter.prevent="onDragOver(col.key)"
          @dragover.prevent="onDragOver(col.key)"
          @dragleave="onDragLeave($event, col.key)"
          @drop.prevent="onDropColumn($event, col.key)"
          :class="[
            'rounded-2xl p-3.5 transition-all min-h-[420px] flex flex-col border',
            col.isActionZone
              ? (dragOverColumn === col.key
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-2 border-dashed border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'bg-emerald-50/40 dark:bg-emerald-950/20 border-2 border-dashed border-emerald-300 dark:border-emerald-800')
              : (dragOverColumn === col.key
                  ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-400 ring-2 ring-teal-500/20'
                  : 'bg-slate-100/75 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-700/70')
          ]"
        >
          <!-- Column Header -->
          <div class="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200/70 dark:border-slate-700/70">
            <div class="flex items-center gap-2 min-w-0">
              <span :class="['w-2.5 h-2.5 rounded-full shrink-0', col.dotClass]"></span>
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 truncate">
                {{ col.label }}
              </h3>
            </div>
            <span
              v-if="!col.isActionZone"
              class="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            >
              {{ casesByStage[col.key]?.length || 0 }}
            </span>
            <UIcon
              v-else
              name="i-heroicons-arrow-right-circle"
              class="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0"
            />
          </div>

          <!-- Action Drop Zone Instructions -->
          <div
            v-if="col.isActionZone"
            class="flex-1 flex flex-col items-center justify-center text-center p-6 rounded-xl border border-dashed border-emerald-200 dark:border-emerald-800/70 bg-white/60 dark:bg-slate-800/40"
          >
            <div class="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
              <UIcon name="i-heroicons-building-office-2" class="w-6 h-6" />
            </div>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Drop here to Admit / Start
            </p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-[220px] leading-relaxed">
              Drag a patient card here to admit them to <strong>IPD</strong> or start <strong>Periodic Treatment</strong>.
            </p>
          </div>

          <!-- Cards List -->
          <div v-else class="space-y-3 flex-1">
            <div
              v-if="!casesByStage[col.key] || casesByStage[col.key].length === 0"
              class="py-10 text-center text-xs text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl"
            >
              No cases in this stage
            </div>

            <div
              v-for="c in casesByStage[col.key]"
              :key="c.id"
              :draggable="canAdvanceStage"
              @dragstart="onDragStart($event, c)"
              @dragend="onDragEnd"
              :class="[
                'bg-white dark:bg-slate-800 rounded-xl p-3.5 border border-slate-200 dark:border-slate-700 shadow-2xs hover:shadow-md transition-shadow space-y-2.5 select-none',
                canAdvanceStage ? 'cursor-grab active:cursor-grabbing' : '',
                draggedCase?.id === c.id ? 'opacity-50 ring-2 ring-teal-500' : ''
              ]"
            >
              <!-- Card Top Row -->
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <NuxtLink
                    :to="`/cases/${c.id}`"
                    draggable="false"
                    class="font-semibold text-sm text-slate-900 dark:text-slate-100 hover:text-teal-600 dark:hover:text-teal-400 truncate block"
                  >
                    {{ c.patient?.name }}
                  </NuxtLink>
                  <span class="text-[11px] font-mono text-slate-400">{{ c.patient?.patientCode }}</span>
                </div>
                <span
                  v-if="c.careType === 'in_patient' || c.advisedAdmission"
                  class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 shrink-0"
                >
                  IPD
                </span>
                <span
                  v-else-if="c.careType === 'opd_course'"
                  class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300 shrink-0"
                >
                  Periodic
                </span>
              </div>

              <!-- Meta Info -->
              <div class="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <div class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-phone" class="w-3.5 h-3.5 shrink-0" />
                  <span class="truncate">{{ c.patient?.mobileNorm }}</span>
                </div>
                <div v-if="c.treatingDoctor" class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-user" class="w-3.5 h-3.5 shrink-0" />
                  <span class="truncate">{{ formatDoctorDisplay(c.treatingDoctor) }}</span>
                </div>
                <div v-if="c.department" class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-building-office" class="w-3.5 h-3.5 shrink-0" />
                  <span class="truncate">{{ c.department.labelEn }}</span>
                </div>
              </div>

              <!-- Amount Badge -->
              <div v-if="c.depositAmount || c.estimatedAmount" class="flex items-center gap-1.5 flex-wrap">
                <span
                  v-if="c.depositAmount"
                  class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-mono"
                >
                  Deposit: ₹{{ Number(c.depositAmount).toLocaleString('en-IN') }}
                </span>
                <span
                  v-else-if="c.estimatedAmount"
                  class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300 font-mono"
                >
                  Est: ₹{{ Number(c.estimatedAmount).toLocaleString('en-IN') }}
                </span>
              </div>

              <!-- Card Actions -->
              <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/70">
                <NuxtLink
                  :to="`/cases/${c.id}`"
                  draggable="false"
                  class="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 flex items-center gap-1"
                >
                  <span>View</span>
                  <UIcon name="i-heroicons-arrow-right" class="w-3 h-3" />
                </NuxtLink>

                <button
                  v-if="canAdvanceStage"
                  type="button"
                  @click="openAdvanceModal(c)"
                  class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 transition-colors cursor-pointer"
                >
                  {{ c.stage === 'plan_accepted' ? (c.careType === 'in_patient' ? 'Admit to IPD' : 'Start Treatment') : 'Advance' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Cases List Table / Cards -->
    <div v-else class="space-y-3">
      <div
        v-for="c in cases"
        :key="c.id"
        class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <!-- Patient & Case Info -->
        <div class="flex items-start space-x-4">
          <div class="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center flex-shrink-0 font-semibold text-lg">
            {{ c.patient?.name ? c.patient.name.charAt(0).toUpperCase() : 'P' }}
          </div>

          <div>
            <div class="flex flex-wrap items-center gap-2">
              <NuxtLink
                :to="`/cases/${c.id}`"
                class="font-semibold text-slate-900 dark:text-slate-100 hover:text-teal-600 dark:hover:text-teal-400 transition-colors text-base"
              >
                {{ c.patient?.name }}
              </NuxtLink>

              <span class="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                {{ c.patient?.patientCode }}
              </span>

              <!-- Pathway Badge -->
              <span
                v-if="c.careType === 'in_patient' || c.advisedAdmission"
                class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300/60 dark:border-amber-800"
              >
                IPD Inpatient
              </span>
              <span
                v-else-if="c.careType === 'opd_course'"
                class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300 border border-teal-300/60 dark:border-teal-800"
              >
                Periodic Treatment
              </span>
              <span
                v-else
                class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-300/60 dark:border-blue-800"
              >
                OP Consult
              </span>

              <!-- Stage Badge -->
              <span
                :class="[
                  'text-xs font-semibold px-2.5 py-0.5 rounded-full',
                  getStageBadgeClass(c.stage)
                ]"
              >
                {{ formatStage(c.stage) }}
              </span>

              <!-- Deposit / Amount Badge -->
              <span
                v-if="c.depositAmount"
                class="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center gap-1 font-mono"
              >
                Deposit: ₹{{ Number(c.depositAmount).toLocaleString('en-IN') }}
              </span>
              <span
                v-else-if="c.estimatedAmount"
                class="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300 font-mono"
              >
                Est: ₹{{ Number(c.estimatedAmount).toLocaleString('en-IN') }}
              </span>
            </div>

            <!-- Sub details -->
            <div class="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
              <span class="flex items-center gap-1">
                <UIcon name="i-heroicons-phone" class="w-3.5 h-3.5" />
                {{ c.patient?.mobileNorm }}
              </span>
              <span>•</span>
              <span class="flex items-center gap-1">
                <UIcon name="i-heroicons-building-office" class="w-3.5 h-3.5" />
                {{ c.department ? c.department.labelEn : 'Department' }}
              </span>
              <span v-if="c.treatingDoctor">•</span>
              <span v-if="c.treatingDoctor" class="flex items-center gap-1">
                <UIcon name="i-heroicons-user" class="w-3.5 h-3.5" />
                {{ formatDoctorDisplay(c.treatingDoctor) }}
              </span>
              <span v-if="c.consultationCompletedAt || c.createdAt">•</span>
              <span v-if="c.consultationCompletedAt || c.createdAt" class="flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md border border-emerald-200/60 dark:border-emerald-800/60">
                <UIcon name="i-heroicons-calendar-days" class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Visited: {{ formatVisitedDate(c.consultationCompletedAt || c.createdAt) }}</span>
              </span>
            </div>
          </div>
        </div>

        <!-- Right Side Actions & Badges -->
        <div class="flex items-center space-x-2 self-end md:self-center flex-wrap gap-y-2">
          <UButton
            v-if="canAdvanceStage && c.stage !== 'completed' && c.stage !== 'not_started' && c.stage !== 'aftercare_follow_up'"
            @click="openAdvanceModal(c)"
            color="primary"
            variant="solid"
            class="min-h-[44px]"
          >
            {{ c.stage === 'plan_accepted' && c.careType === 'in_patient' ? 'Admit to IPD' : (c.careType === 'opd_course' && (c.stage === 'plan_given' || c.stage === 'counseling_estimate' || c.stage === 'plan_accepted') ? 'Advance / Start' : 'Advance Stage') }}
          </UButton>
          <NuxtLink
            :to="`/cases/${c.id}`"
            class="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 transition-colors flex items-center gap-1.5 min-h-[44px]"
          >
            <span>View Case</span>
            <UIcon name="i-heroicons-arrow-right" class="w-4 h-4" />
          </NuxtLink>
        </div>
      </div>

      <!-- Pagination Footer -->
      <div v-if="totalPages > 1" class="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between text-xs">
        <span class="text-slate-500 dark:text-slate-400">
          Page {{ page }} of {{ totalPages }} ({{ total }} cases)
        </span>
        <div class="flex items-center space-x-1.5">
          <button
            type="button"
            @click="page--; fetchCases()"
            :disabled="page <= 1"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer"
          >
            Previous
          </button>
          <button
            type="button"
            @click="page++; fetchCases()"
            :disabled="page >= totalPages"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Advance Stage Modal -->
    <UModal v-model="showAdvanceModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Advance Stage: {{ activeCase?.patient?.name }}
          </h3>
          <button @click="showAdvanceModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitAdvanceStage" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Select Next Stage *
            </label>
            <select
              v-model="advanceForm.stage"
              required
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            >
              <option value="counseling_estimate">{{ t('cases.stages.counseling_estimate') }}</option>
              <option value="plan_accepted">{{ t('cases.stages.plan_accepted') }}</option>
              <option value="in_treatment">
                {{ advanceForm.careType === 'in_patient' ? 'Move to IPD' : 'Move to Periodic Treatment' }}
              </option>
              <option value="not_started">{{ t('cases.stages.not_started') }} (Declined)</option>
            </select>
          </div>

          <div v-if="advanceForm.stage === 'plan_accepted'" class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-3">
            <label class="flex items-center space-x-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200 cursor-pointer">
              <input type="checkbox" v-model="advanceForm.depositReceived" class="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4" />
              <span>Deposit Received?</span>
            </label>
            <div v-if="advanceForm.depositReceived">
              <label class="block text-xs font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                Deposit Amount (₹)
              </label>
              <input
                v-model.number="advanceForm.depositAmount"
                type="number"
                min="0"
                placeholder="e.g., 15000"
                class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-sm font-mono min-h-[40px]"
              />
            </div>
          </div>

          <div v-if="advanceForm.stage === 'in_treatment'" class="space-y-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                Move Patient To Section *
              </label>
              <div class="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  @click="advanceForm.careType = 'in_patient'"
                  :class="[
                    'p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5',
                    advanceForm.careType === 'in_patient'
                      ? 'bg-teal-50 border-teal-500 text-teal-900 dark:bg-teal-950/60 dark:border-teal-500 dark:text-teal-200 ring-2 ring-teal-500/20'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  ]"
                >
                  <UIcon name="i-heroicons-building-office-2" class="w-5 h-5 text-teal-600 shrink-0" />
                  <div>
                    <div class="text-xs font-bold">IPD</div>
                    <div class="text-[10px] opacity-75">Admitted Inpatient</div>
                  </div>
                </button>
                <button
                  type="button"
                  @click="advanceForm.careType = 'opd_course'"
                  :class="[
                    'p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5',
                    advanceForm.careType === 'opd_course'
                      ? 'bg-teal-50 border-teal-500 text-teal-900 dark:bg-teal-950/60 dark:border-teal-500 dark:text-teal-200 ring-2 ring-teal-500/20'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  ]"
                >
                  <UIcon name="i-heroicons-calendar-days" class="w-5 h-5 text-teal-600 shrink-0" />
                  <div>
                    <div class="text-xs font-bold">Periodic Treatment</div>
                    <div class="text-[10px] opacity-75">Day Care / Sessions</div>
                  </div>
                </button>
              </div>
            </div>

            <div v-if="advanceForm.careType === 'in_patient'" class="space-y-3">
              <div class="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs text-teal-800 dark:text-teal-200 font-medium">
                Moving to <strong>Admitted in IPD</strong> will transfer this patient to the <strong>IPD</strong> section.
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                    Senior Consultant
                  </label>
                  <select
                    v-model="advanceForm.treatingDoctorId"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold min-h-[42px]"
                  >
                    <option :value="null">-- Unassigned --</option>
                    <option v-for="doc in doctorsList" :key="doc.id" :value="doc.id">
                      Dr. {{ doc.name.replace(/^Dr\.?\s*/i, '') }}
                    </option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                    IPD Doctor (Duty Doctor)
                  </label>
                  <select
                    v-model="advanceForm.dutyDoctorId"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold min-h-[42px]"
                  >
                    <option :value="null">-- Unassigned --</option>
                    <option v-for="doc in doctorsList" :key="doc.id" :value="doc.id">
                      Dr. {{ doc.name.replace(/^Dr\.?\s*/i, '') }}{{ doc.dutyDoctor ? ' (IPD)' : '' }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="space-y-2.5">
                <div class="flex items-center justify-between">
                  <label class="block text-xs font-semibold uppercase text-slate-500">
                    Room &amp; Bed Assignment
                  </label>
                  <NuxtLink
                    to="/admin?tab=rooms"
                    class="text-[11px] font-semibold text-teal-600 hover:underline"
                  >
                    Manage Rooms &amp; Beds
                  </NuxtLink>
                </div>

                <div v-if="loadingAvailableRooms" class="text-xs text-slate-400 py-2">
                  Checking room &amp; bed availability...
                </div>

                <div v-else-if="availableRoomTypesWithBeds.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-500 mb-1">Room Type</label>
                    <select
                      v-model="selectedRoomTypeId"
                      @change="advanceForm.bedId = null"
                      class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold min-h-[42px]"
                    >
                      <option :value="null">All Available Types</option>
                      <option v-for="rt in availableRoomTypesWithBeds" :key="rt.id" :value="rt.id">
                        {{ rt.name }} ({{ rt.availableCount }} avail)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-500 mb-1">Available Bed</label>
                    <select
                      v-model="advanceForm.bedId"
                      class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold min-h-[42px]"
                    >
                      <option :value="null">-- Select Room / Bed --</option>
                      <option v-for="opt in availableBedOptions" :key="opt.id" :value="opt.id">
                        {{ opt.label }}
                      </option>
                    </select>
                  </div>
                </div>

                <div v-else class="space-y-2">
                  <p class="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800">
                    No available beds configured for this branch yet. You can enter a temporary Ward/Bed note or configure rooms in Settings.
                  </p>
                  <input
                    v-model="advanceForm.wardBed"
                    type="text"
                    placeholder="e.g., Room 104 / Bed B"
                    class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[44px]"
                  />
                </div>
              </div>

              <div v-if="!activeCase?.depositReceived && !advanceForm.depositReceived" class="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2.5">
                <div class="flex items-center space-x-2 text-amber-800 dark:text-amber-300 text-xs font-semibold">
                  <UIcon name="i-heroicons-exclamation-triangle" class="w-4 h-4 flex-shrink-0" />
                  <span>Deposit not recorded! Emergency override required to admit without deposit.</span>
                </div>
                <label class="flex items-center space-x-2 text-xs font-semibold text-amber-900 dark:text-amber-200 cursor-pointer">
                  <input type="checkbox" v-model="advanceForm.emergencyAdmission" class="rounded text-amber-600 focus:ring-amber-500 w-4 h-4" />
                  <span>Emergency Admission Override</span>
                </label>
                <div v-if="advanceForm.emergencyAdmission">
                  <input
                    v-model="advanceForm.emergencyReason"
                    type="text"
                    required
                    placeholder="Provide emergency medical/approval reason..."
                    class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs min-h-[40px]"
                  />
                </div>
              </div>
            </div>

            <div v-else class="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs text-teal-800 dark:text-teal-200 font-medium">
              Starting treatment will move this patient into the <strong>Periodic Treatment</strong> section.
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Note / Remarks
            </label>
            <textarea
              v-model="advanceForm.note"
              rows="2"
              placeholder="Stage transition details..."
              class="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>

          <div v-if="advanceError" class="text-xs text-rose-600 dark:text-rose-400 font-medium">
            {{ advanceError }}
          </div>

          <div class="flex items-center justify-end space-x-2 pt-2">
            <UButton @click="showAdvanceModal = false" color="gray" variant="ghost">Cancel</UButton>
            <UButton type="submit" color="primary" :loading="submittingAdvance" class="min-h-[44px] px-6">
              Save Stage
            </UButton>
          </div>
        </form>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '~/stores/auth';

const { t, locale } = useI18n();
const authStore = useAuthStore();
const config = useRuntimeConfig();

const userRoleCode = computed(() => {
  const u = authStore.user as any;
  if (!u) return '';
  if (typeof u.role === 'object' && u.role?.code) return u.role.code;
  return u.roleCode || String(u.role || '');
});

const isDoctor = computed(() => userRoleCode.value === 'doctor');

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

const pipelineConfig = ref<any[]>(DEFAULT_PIPELINE_CONFIG);
const selectedPathway = ref<string>('all');

function canViewPathway(key: string): boolean {
  if (key === 'ipd') return authStore.hasPermission('pathway.ipd.view');
  if (key === 'opd_course') return authStore.hasPermission('pathway.opd_therapy.view');
  if (key === 'consultation_only') return authStore.hasPermission('pathway.opd_consult.view');
  return true;
}

const pathways = computed(() => {
  const activeConfigured = (pipelineConfig.value || []).filter(
    (p: any) => p.active !== false && p.key !== 'consultation_only' && canViewPathway(p.key)
  );
  const list: Array<{ key: string; label: string; icon: string }> = [];
  if (activeConfigured.length > 1) {
    list.push({ key: 'all', label: 'All Cases', icon: '📋' });
  }
  for (const p of activeConfigured) {
    list.push({ key: p.key, label: p.label, icon: p.icon || '📋' });
  }
  return list;
});

const pathwayCounts = ref<Record<string, number>>({});

function selectPathway(key: string) {
  selectedPathway.value = key;
  if (key === 'all') {
    selectedCareType.value = '';
  } else if (key === 'ipd') {
    selectedCareType.value = 'in_patient';
  } else if (key === 'opd_course') {
    selectedCareType.value = 'opd_course';
  } else if (key === 'consultation_only') {
    selectedCareType.value = 'consultation_only';
  } else {
    selectedCareType.value = key;
  }
  selectedStage.value = '';
  page.value = 1;
  fetchCases();
}

function onCareTypeChange() {
  if (selectedCareType.value === 'in_patient') {
    selectedPathway.value = 'ipd';
  } else if (selectedCareType.value === 'opd_course') {
    selectedPathway.value = 'opd_course';
  } else {
    selectedPathway.value = 'all';
  }
  selectedStage.value = '';
  page.value = 1;
  fetchCases();
}

const viewMode = ref<'board' | 'list'>('board');

function setViewMode(mode: 'board' | 'list') {
  viewMode.value = mode;
  if (mode === 'board') {
    selectedStage.value = '';
  }
  page.value = 1;
  fetchCases();
}

const cases = ref<any[]>([]);
const loading = ref(false);
const selectedStage = ref('');
const selectedCareType = ref('');
const searchQuery = ref('');

const kanbanColumns = computed(() => [
  {
    key: 'plan_given',
    label: 'Treatment Advised',
    dotClass: 'bg-teal-500',
    isActionZone: false,
  },
  {
    key: 'counseling_estimate',
    label: 'Counseling & Estimate',
    dotClass: 'bg-amber-500',
    isActionZone: false,
  },
  {
    key: 'plan_accepted',
    label: 'Plan Accepted',
    dotClass: 'bg-emerald-500',
    isActionZone: false,
  },
  {
    key: 'in_treatment',
    label: 'Move to IPD / Start Treatment',
    dotClass: 'bg-emerald-600',
    isActionZone: true,
  },
]);

const casesByStage = computed<Record<string, any[]>>(() => {
  const grouped: Record<string, any[]> = {
    plan_given: [],
    counseling_estimate: [],
    plan_accepted: [],
  };
  for (const c of cases.value) {
    if (grouped[c.stage]) {
      grouped[c.stage].push(c);
    }
  }
  return grouped;
});

const draggedCase = ref<any>(null);
const dragOverColumn = ref<string | null>(null);
let activeDragCaseId: number | null = null;

function onDragStart(event: DragEvent, c: any) {
  if (!canAdvanceStage.value) return;
  activeDragCaseId = c.id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(c.id));
  }
  requestAnimationFrame(() => {
    draggedCase.value = c;
  });
}

function onDragEnd() {
  activeDragCaseId = null;
  draggedCase.value = null;
  dragOverColumn.value = null;
}

function onDragOver(colKey: string) {
  if ((activeDragCaseId === null && !draggedCase.value) || !canAdvanceStage.value) return;
  dragOverColumn.value = colKey;
}

function onDragLeave(event: DragEvent, colKey: string) {
  const currentTarget = event.currentTarget as HTMLElement | null;
  const related = event.relatedTarget as Node | null;
  if (currentTarget && related && currentTarget.contains(related)) {
    return;
  }
  if (dragOverColumn.value === colKey) {
    dragOverColumn.value = null;
  }
}

async function onDropColumn(event: DragEvent, targetStage: string) {
  const transferredId = event.dataTransfer?.getData('text/plain');
  const resolvedId = activeDragCaseId ?? draggedCase.value?.id ?? (transferredId ? Number(transferredId) : null);
  const item =
    draggedCase.value ||
    (resolvedId !== null ? cases.value.find((x) => x.id === resolvedId) : null);

  activeDragCaseId = null;
  dragOverColumn.value = null;
  draggedCase.value = null;

  if (!item || !canAdvanceStage.value) return;
  if (item.stage === targetStage) return;

  // Drops onto Plan Accepted or Move to IPD / Start Treatment open the modal
  // so staff can capture deposit / ward-bed / emergency override.
  if (targetStage === 'plan_accepted' || targetStage === 'in_treatment') {
    openAdvanceModal(item, targetStage);
    return;
  }

  // Instant move for Treatment Advised / Counseling & Estimate with optimistic update
  const prevStage = item.stage;
  item.stage = targetStage;

  try {
    await $fetch(`${config.public.apiBase}/cases/${item.id}/advance-stage`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        stage: targetStage,
      },
    });
    await fetchCases();
  } catch (err: any) {
    item.stage = prevStage;
    alert(err?.data?.error?.message || 'Failed to move case stage');
  }
}

const selectedDateRange = ref<'all' | 'today' | 'week' | 'month' | 'custom'>('all');
const customStartDate = ref('');
const customEndDate = ref('');

const dateRanges = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'custom', label: 'Custom' },
];

function initCustomDates() {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 7);
  customEndDate.value = formatLocalDateYMD(end);
  customStartDate.value = formatLocalDateYMD(start);
}

function selectDateRange(rangeKey: any) {
  selectedDateRange.value = rangeKey;
  if (rangeKey === 'custom') {
    if (!customStartDate.value || !customEndDate.value) {
      initCustomDates();
    }
  }
  page.value = 1;
  fetchCases();
}

function applyCustomDateFilter() {
  if (customStartDate.value && customEndDate.value) {
    if (customStartDate.value > customEndDate.value) {
      const temp = customStartDate.value;
      customStartDate.value = customEndDate.value;
      customEndDate.value = temp;
    }
    page.value = 1;
    fetchCases();
  }
}

function getDateParams() {
  let startDate: string | undefined;
  let endDate: string | undefined;

  if (selectedDateRange.value === 'today') {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    startDate = d.toISOString();
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    endDate = end.toISOString();
  } else if (selectedDateRange.value === 'week') {
    const d = new Date();
    const day = d.getDay(); // 0 is Sunday, 1 is Monday...
    const diff = d.getDate() - (day === 0 ? 6 : day - 1); // Monday
    const monday = new Date(d.getFullYear(), d.getMonth(), diff, 0, 0, 0, 0);
    startDate = monday.toISOString();
    const end = new Date(d.getFullYear(), d.getMonth(), diff + 6, 23, 59, 59, 999);
    endDate = end.toISOString();
  } else if (selectedDateRange.value === 'month') {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    startDate = d.toISOString();
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    endDate = end.toISOString();
  } else if (selectedDateRange.value === 'custom') {
    if (customStartDate.value) {
      startDate = `${customStartDate.value}T00:00:00.000+05:30`;
    }
    if (customEndDate.value) {
      endDate = `${customEndDate.value}T23:59:59.999+05:30`;
    }
  }

  return { startDate, endDate };
}

const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const totalPages = ref(1);
const stageCounts = ref<Record<string, number>>({});

const PRE_ADMISSION_STAGES = new Set(['plan_given', 'counseling_estimate', 'plan_accepted']);

const stageTabs = computed(() => {
  const role = userRoleCode.value;
  if (selectedPathway.value !== 'all') {
    const cfg = (pipelineConfig.value || []).find((p: any) => p.key === selectedPathway.value);
    if (cfg && Array.isArray(cfg.stages)) {
      const allLabel =
        selectedPathway.value === 'ipd'
          ? 'All IPD Pipeline'
          : selectedPathway.value === 'opd_course'
          ? 'All Periodic Pipeline'
          : `All ${cfg.label || selectedPathway.value}`;
      const visibleStages = cfg.stages
        .filter(
          (s: any) =>
            s.active !== false &&
            PRE_ADMISSION_STAGES.has(s.key) &&
            (!s.allowedRoles || s.allowedRoles.length === 0 || s.allowedRoles.includes(role))
        )
        .map((s: any) => ({ key: s.key, label: s.label }));
      return [{ key: '', label: allLabel }, ...visibleStages];
    }
  }
  return [
    { key: '', label: t('cases.all_stages') },
    { key: 'plan_given', label: t('cases.stages.plan_given') },
    { key: 'counseling_estimate', label: t('cases.stages.counseling_estimate') },
    { key: 'plan_accepted', label: t('cases.stages.plan_accepted') },
  ];
});

function getStageBadgeClass(stage: string) {
  switch (stage) {
    case 'visited':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300';
    case 'plan_given':
      return 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300';
    case 'counseling_estimate':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
    case 'plan_accepted':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    case 'in_treatment':
      return 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300';
    case 'aftercare_follow_up':
      return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300';
    case 'completed':
      return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300';
    default:
      return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300';
  }
}

function formatStage(stage: string) {
  for (const p of pipelineConfig.value || []) {
    const found = Array.isArray(p.stages) ? p.stages.find((s: any) => s.key === stage) : null;
    if (found?.label) return found.label;
  }
  return t(`cases.stages.${stage}`, stage);
}

function formatDoctorDisplay(doc?: any) {
  if (!doc) return '';
  const name = (doc.name || '').trim();
  if (name.startsWith('Dr.') || name.startsWith('Dr ')) return name;
  const roleCode = (doc.role?.code || '').toLowerCase();
  const roleName = (doc.role?.name || '').toLowerCase();
  const isDoc = roleCode === 'doctor' || roleName.includes('doctor');
  return isDoc ? `Dr. ${name}` : name;
}

function formatVisitedDate(dateStr?: string | Date | null) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

async function fetchCases() {
  loading.value = true;
  try {
    const effectivePageSize = viewMode.value === 'board' ? 100 : pageSize.value;
    const params = new URLSearchParams();
    params.append('page', page.value.toString());
    params.append('pageSize', effectivePageSize.toString());
    if (viewMode.value === 'list' && selectedStage.value) {
      params.append('stage', selectedStage.value);
    } else {
      params.append('stages', 'plan_given,counseling_estimate,plan_accepted');
    }
    if (selectedCareType.value) {
      params.append('careType', selectedCareType.value);
    } else {
      params.append('excludeConsultationOnly', 'true');
    }
    if (searchQuery.value.trim()) params.append('search', searchQuery.value.trim());

    const { startDate, endDate } = getDateParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const res = await $fetch<{
      cases: any[];
      total: number;
      totalPages?: number;
      stageCounts?: Record<string, number>;
    }>(
      `${config.public.apiBase}/cases?${params.toString()}`,
      {
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
      }
    );
    if (res) {
      cases.value = res.cases || [];
      total.value = res.total ?? cases.value.length;
      totalPages.value = res.totalPages || Math.ceil(total.value / pageSize.value) || 1;
      if (selectedPathway.value === 'all') {
        pathwayCounts.value.all = total.value;
      } else {
        pathwayCounts.value[selectedPathway.value] = total.value;
      }
      if (res.stageCounts) {
        stageCounts.value = res.stageCounts;
      }
    }
  } catch (err) {
    console.error('Failed to load cases:', err);
  } finally {
    loading.value = false;
  }
}

async function loadPipelineConfig() {
  try {
    const res = await $fetch<{ key: string; value: any }>(
      `${config.public.apiBase}/settings/pipeline_config`,
      {
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
      }
    );
    if (res && Array.isArray(res.value) && res.value.length > 0) {
      pipelineConfig.value = res.value;
    }
  } catch {
    // Use default pipeline config
  }
  if (pathways.value.length > 0 && !pathways.value.some((p) => p.key === selectedPathway.value)) {
    selectPathway(pathways.value[0].key);
    return;
  }
  fetchCases();
}

const canAdvanceStage = computed(() => authStore.hasPermission('case.edit'));

const showAdvanceModal = ref(false);
const activeCase = ref<any>(null);
const submittingAdvance = ref(false);
const advanceError = ref('');
const advanceForm = ref({
  stage: 'counseling_estimate',
  careType: 'in_patient' as 'in_patient' | 'opd_course',
  depositReceived: false,
  depositAmount: undefined as number | undefined,
  bedId: null as number | null,
  wardBed: '',
  treatingDoctorId: null as number | null,
  dutyDoctorId: null as number | null,
  emergencyAdmission: false,
  emergencyReason: '',
  note: '',
});

const doctorsList = ref<any[]>([]);

async function loadDoctorsList() {
  if (doctorsList.value.length > 0) return;
  try {
    const res = await $fetch<any>(`${config.public.apiBase}/users`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    const users = Array.isArray(res) ? res : res?.data || [];
    doctorsList.value = users.filter((u: any) => (u.role?.code || u.roleCode) === 'doctor');
  } catch (err) {
    console.error('Failed to load doctors:', err);
  }
}

const availableRooms = ref<any[]>([]);
const loadingAvailableRooms = ref(false);
const selectedRoomTypeId = ref<number | null>(null);

const availableRoomTypesWithBeds = computed(() => {
  const map = new Map<number, { id: number; name: string; availableCount: number }>();
  for (const r of availableRooms.value) {
    const availBeds = (r.beds || []).filter((b: any) => b.active && b.status === 'available');
    if (availBeds.length === 0 || !r.roomType) continue;
    const existing = map.get(r.roomType.id);
    if (existing) {
      existing.availableCount += availBeds.length;
    } else {
      map.set(r.roomType.id, {
        id: r.roomType.id,
        name: r.roomType.name,
        availableCount: availBeds.length,
      });
    }
  }
  return Array.from(map.values());
});

const availableBedOptions = computed(() => {
  const opts: { id: number; label: string }[] = [];
  for (const r of availableRooms.value) {
    if (selectedRoomTypeId.value && r.roomTypeId !== selectedRoomTypeId.value) continue;
    for (const b of r.beds || []) {
      if (b.active && b.status === 'available') {
        opts.push({
          id: b.id,
          label: `${r.roomType?.name || 'Room'} • ${r.roomNumber} / ${b.bedLabel}${r.floor ? ` (${r.floor})` : ''}`,
        });
      }
    }
  }
  return opts;
});

async function loadAvailableRooms(branchId?: number) {
  loadingAvailableRooms.value = true;
  try {
    const params = new URLSearchParams();
    params.append('onlyAvailable', 'true');
    if (branchId) params.append('branchId', String(branchId));
    const res = await $fetch<any[]>(`${config.public.apiBase}/rooms?${params.toString()}`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    availableRooms.value = Array.isArray(res) ? res : [];
  } catch (err) {
    console.error('Failed to load available rooms:', err);
    availableRooms.value = [];
  } finally {
    loadingAvailableRooms.value = false;
  }
}

function openAdvanceModal(c: any, presetStage?: string) {
  activeCase.value = c;
  let nextStage = presetStage || 'counseling_estimate';
  if (!presetStage) {
    if (c.stage === 'counseling_estimate') nextStage = 'plan_accepted';
    else if (c.stage === 'plan_accepted') nextStage = 'in_treatment';
    else if (c.stage === 'in_treatment') nextStage = 'in_treatment';
    else if (c.careType === 'opd_course' && c.stage === 'plan_given') nextStage = 'in_treatment';
  }

  selectedRoomTypeId.value = null;
  advanceForm.value = {
    stage: nextStage,
    careType: c.careType === 'opd_course' ? 'opd_course' : 'in_patient',
    depositReceived: Boolean(c.depositReceived),
    depositAmount: c.depositAmount ? Number(c.depositAmount) : undefined,
    bedId: c.bedId || null,
    wardBed: c.wardBed || '',
    treatingDoctorId: c.treatingDoctorId || c.specialistDoctorId || null,
    dutyDoctorId: c.dutyDoctorId || null,
    emergencyAdmission: false,
    emergencyReason: '',
    note: '',
  };
  advanceError.value = '';
  showAdvanceModal.value = true;
  loadAvailableRooms(c.branchId);
  loadDoctorsList();
}

async function submitAdvanceStage() {
  if (!activeCase.value) return;
  submittingAdvance.value = true;
  advanceError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/cases/${activeCase.value.id}/advance-stage`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        stage: advanceForm.value.stage,
        careType: advanceForm.value.stage === 'in_treatment' ? advanceForm.value.careType : undefined,
        depositReceived: advanceForm.value.depositReceived,
        depositAmount: advanceForm.value.depositAmount || undefined,
        bedId: advanceForm.value.bedId || undefined,
        wardBed: advanceForm.value.bedId ? undefined : (advanceForm.value.wardBed || undefined),
        treatingDoctorId: advanceForm.value.careType === 'in_patient' ? (advanceForm.value.treatingDoctorId || null) : undefined,
        dutyDoctorId: advanceForm.value.careType === 'in_patient' ? (advanceForm.value.dutyDoctorId || null) : undefined,
        emergencyAdmission: advanceForm.value.emergencyAdmission,
        emergencyReason: advanceForm.value.emergencyReason || undefined,
        note: advanceForm.value.note || undefined,
      },
    });
    showAdvanceModal.value = false;
    await fetchCases();
  } catch (err: any) {
    advanceError.value = err?.data?.error?.message || 'Failed to advance stage';
  } finally {
    submittingAdvance.value = false;
  }
}

onMounted(() => {
  loadPipelineConfig();
});
</script>
