<template>
  <div class="space-y-6">
    <!-- Top Action Bar -->
    <div class="flex items-center justify-end">
      <div class="flex items-center space-x-2">
        <UButton
          v-if="!isCasesSectionView && caseData?.stage === 'aftercare_follow_up'"
          @click="openAftercareCallModal"
          color="emerald"
          variant="solid"
          icon="i-heroicons-clipboard-document-check"
          class="min-h-[44px]"
        >
          {{ t('aftercare.log_aftercare_call') }}
        </UButton>

        <UButton
          v-else-if="!isCasesSectionView && authStore.hasPermission('interaction.create')"
          @click="showLogCall = true"
          color="teal"
          icon="i-heroicons-phone"
          class="min-h-[44px]"
        >
          {{ t('common.log_call') }}
        </UButton>

        <UButton
          v-if="!isCasesSectionView && canRecordOutcome"
          @click="showOutcomeModal = true"
          color="primary"
          variant="solid"
          icon="i-heroicons-clipboard-document-check"
          class="min-h-[44px]"
        >
          {{ t('cases.record_outcome') }}
        </UButton>

        <UButton
          v-if="!isCasesSectionView && canRecordOutcome && caseData && caseData.consultationLayer !== 'specialist' && ['visited', 'completed', 'plan_given', 'counseling_estimate'].includes(caseData.stage)"
          @click="openReferSpecialistModal"
          color="violet"
          variant="soft"
          icon="i-heroicons-arrow-up-right"
          class="min-h-[44px]"
        >
          Refer to Specialist
        </UButton>

        <UButton
          v-if="!isCasesSectionView && canMarkTreatmentCompleted"
          @click="openTreatmentModal"
          color="emerald"
          variant="solid"
          icon="i-heroicons-check-circle"
          class="min-h-[44px]"
        >
          {{ t('aftercare.mark_treatment_completed') }}
        </UButton>

        <UButton
          v-if="caseData?.careType === 'in_patient' && (caseData?.dischargeDate || caseData?.stage === 'aftercare_follow_up' || caseData?.stage === 'completed')"
          @click="showDischargeSummaryModal = true"
          color="indigo"
          variant="soft"
          icon="i-heroicons-document-text"
          class="min-h-[44px]"
        >
          Discharge Summary
        </UButton>

        <UButton
          v-if="canCloseCase"
          @click="openCloseModal"
          color="gray"
          variant="soft"
          icon="i-heroicons-archive-box-x-mark"
          class="min-h-[44px]"
        >
          {{ t('aftercare.close_case') }}
        </UButton>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="py-12 flex justify-center items-center">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
    </div>

    <div v-else-if="caseData" class="space-y-6">
      <!-- Patient & Case Header Card -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200 dark:border-slate-700">
        <div class="flex flex-col md:flex-row md:items-stretch justify-between gap-6">
          <div class="flex items-start space-x-4">
            <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-400 text-white flex items-center justify-center font-semibold text-2xl shadow-lg shadow-teal-500/20 flex-shrink-0">
              {{ caseData.patient?.name ? caseData.patient.name.charAt(0).toUpperCase() : 'P' }}
            </div>

            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h1 class="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {{ caseData.patient?.name }}
                </h1>
                <span class="text-xs font-mono px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-700 font-semibold text-slate-700 dark:text-slate-300">
                  {{ caseData.patient?.patientCode }}
                </span>
                <span
                  :class="[
                    'text-xs font-semibold px-3 py-1 rounded-full',
                    getStageBadgeClass(caseData.stage)
                  ]"
                >
                  {{ formatStage(caseData.stage) }}
                </span>
                <span
                  v-if="caseData.advisedAdmission"
                  class="text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 flex items-center gap-1"
                >
                  <UIcon name="i-heroicons-exclamation-triangle" class="w-3.5 h-3.5" />
                  {{ t('cases.advised_admission') }}
                </span>
                <span
                  v-if="caseData.consultationMode === 'online'"
                  class="text-xs font-semibold px-3 py-1 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 flex items-center gap-1"
                >
                  <UIcon name="i-heroicons-video-camera" class="w-3.5 h-3.5" />
                  Online Consultation
                </span>
              </div>

              <!-- Sub details -->
              <div class="flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400 mt-2">
                <span class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-phone" class="w-4 h-4 text-slate-400" />
                  <a :href="`tel:${caseData.patient?.mobileNorm}`" class="hover:underline font-semibold text-slate-700 dark:text-slate-300">
                    {{ caseData.patient?.mobileNorm }}
                  </a>
                </span>
                <span>•</span>
                <span class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-building-office" class="w-4 h-4 text-slate-400" />
                  {{ caseData.branch?.name }}
                </span>
                <span>•</span>
                <span class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-user" class="w-4 h-4 text-slate-400" />
                  Treating: {{ caseData.treatingDoctor ? formatDoctorDisplay(caseData.treatingDoctor) : 'Not assigned' }}
                </span>
                <span
                  v-if="caseData.stage === 'visited'"
                  :class="[
                    'text-[11px] font-semibold px-2.5 py-0.5 rounded-full',
                    caseData.consultationLayer === 'specialist'
                      ? 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
                      : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
                  ]"
                >
                  {{ caseData.consultationLayer === 'specialist' ? 'Layer 2 · Specialist' : 'Layer 1 · Normal / Duty' }}
                </span>
                <span v-if="caseData.dutyDoctor && caseData.consultationLayer === 'specialist'" class="text-xs text-slate-500">
                  (Initial: {{ formatDoctorDisplay(caseData.dutyDoctor) }})
                </span>
                <span v-if="caseData.owner">•</span>
                <span v-if="caseData.owner" class="flex items-center gap-1.5">
                  <UIcon name="i-heroicons-user-group" class="w-4 h-4 text-slate-400" />
                  Desk Owner: {{ caseData.owner.name }} ({{ caseData.team }})
                </span>
                <span v-if="caseData.consultationCompletedAt || caseData.createdAt">•</span>
                <span v-if="caseData.consultationCompletedAt || caseData.createdAt" class="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 rounded-md border border-emerald-200/60 dark:border-emerald-800/60">
                  <UIcon name="i-heroicons-calendar-days" class="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Visited: {{ formatVisitedDate(caseData.consultationCompletedAt || caseData.createdAt) }}</span>
                </span>
              </div>
            </div>
          </div>

          <!-- Quick Actions & Status -->
          <div class="flex flex-col items-start md:items-end justify-between gap-3 shrink-0">
            <div class="flex flex-wrap items-center gap-2">
              <a
                v-if="caseData.consultationMode === 'online' && caseData.meetingLink"
                :href="caseData.meetingLink"
                target="_blank"
                rel="noopener noreferrer"
                class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold flex items-center gap-2 min-h-[44px] transition-colors shadow-xs"
              >
                <UIcon name="i-heroicons-video-camera" class="w-4 h-4" />
                <span>Join Video Call</span>
              </a>
              <button
                v-if="caseData.consultationMode === 'online' && !editingMeetingLink"
                type="button"
                @click="openMeetingLinkEditor"
                class="px-3.5 py-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/50 dark:hover:bg-violet-900/50 text-violet-700 dark:text-violet-300 text-sm font-semibold flex items-center gap-1.5 min-h-[44px] transition-colors"
              >
                <UIcon name="i-heroicons-link" class="w-4 h-4" />
                <span>{{ caseData.meetingLink ? 'Edit Link' : 'Add Meeting Link' }}</span>
              </button>
              <a
                :href="`tel:${caseData.patient?.mobileNorm}`"
                class="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-sm font-semibold flex items-center gap-2 min-h-[44px] transition-colors"
              >
                <UIcon name="i-heroicons-phone" class="w-4 h-4" />
                <span>{{ t('common.call') }}</span>
              </a>
              <a
                :href="`https://wa.me/${caseData.patient?.mobileNorm?.replace(/[^0-9]/g, '')}`"
                target="_blank"
                class="px-4 py-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/50 dark:hover:bg-teal-900/50 text-teal-700 dark:text-teal-300 text-sm font-semibold flex items-center gap-2 min-h-[44px] transition-colors"
              >
                <UIcon name="i-heroicons-chat-bubble-left-right" class="w-4 h-4" />
                <span>{{ t('common.whatsapp') }}</span>
              </a>
            </div>
            <div v-if="editingMeetingLink" class="flex items-center gap-2 w-full md:w-auto">
              <input
                v-model="meetingLinkInput"
                type="url"
                placeholder="https://meet.google.com/..."
                class="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-violet-300 dark:border-violet-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button
                type="button"
                @click="saveMeetingLink"
                :disabled="savingMeetingLink"
                class="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {{ savingMeetingLink ? 'Saving...' : 'Save' }}
              </button>
              <button
                type="button"
                @click="editingMeetingLink = false"
                class="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Status</span>
              <span
                class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-teal-500"></span>
                <span>{{ currentStageLabel }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Case Sections Tab Bar -->
      <div class="bg-white dark:bg-slate-800 p-2 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-wrap gap-1.5">
        <button
          type="button"
          @click="activeCaseTab = 'overview'"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5',
            activeCaseTab === 'overview'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60',
          ]"
        >
          <UIcon name="i-heroicons-clipboard-document-check" class="w-4 h-4" />
          <span>Overview &amp; Clinical</span>
        </button>

        <button
          type="button"
          @click="activeCaseTab = 'therapy'"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5',
            activeCaseTab === 'therapy'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60',
          ]"
        >
          <UIcon name="i-heroicons-sparkles" class="w-4 h-4" />
          <span>Therapy</span>
          <span
            v-if="caseTherapySessions.length + (caseData.schedules?.length || 0) > 0"
            :class="['px-1.5 py-0.5 rounded-full text-[10px] font-bold', activeCaseTab === 'therapy' ? 'bg-white/20 text-white' : 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300']"
          >
            {{ caseTherapySessions.length + (caseData.schedules?.length || 0) }}
          </span>
        </button>

        <button
          type="button"
          @click="activeCaseTab = 'physiotherapy'"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5',
            activeCaseTab === 'physiotherapy'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60',
          ]"
        >
          <UIcon name="i-heroicons-bolt" class="w-4 h-4" />
          <span>Physiotherapy</span>
          <span
            v-if="casePhysioSessions.length > 0"
            :class="['px-1.5 py-0.5 rounded-full text-[10px] font-bold', activeCaseTab === 'physiotherapy' ? 'bg-white/20 text-white' : 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300']"
          >
            {{ casePhysioSessions.length }}
          </span>
        </button>

        <button
          type="button"
          @click="activeCaseTab = 'labs'"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5',
            activeCaseTab === 'labs'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60',
          ]"
        >
          <UIcon name="i-heroicons-beaker" class="w-4 h-4" />
          <span>Labs</span>
          <span
            v-if="caseData.labInvestigations?.length"
            :class="['px-1.5 py-0.5 rounded-full text-[10px] font-bold', activeCaseTab === 'labs' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300']"
          >
            {{ caseData.labInvestigations.length }}
          </span>
        </button>

        <button
          type="button"
          @click="activeCaseTab = 'pharmacy'"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5',
            activeCaseTab === 'pharmacy'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60',
          ]"
        >
          <UIcon name="i-heroicons-building-storefront" class="w-4 h-4" />
          <span>Pharmacy &amp; Rx</span>
          <span
            v-if="casePrescriptions?.length"
            :class="['px-1.5 py-0.5 rounded-full text-[10px] font-bold', activeCaseTab === 'pharmacy' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300']"
          >
            {{ casePrescriptions.length }}
          </span>
        </button>

        <button
          type="button"
          @click="activeCaseTab = 'packages'"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5',
            activeCaseTab === 'packages'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60',
          ]"
        >
          <UIcon name="i-heroicons-cube-transparent" class="w-4 h-4" />
          <span>Packages</span>
        </button>

        <button
          type="button"
          @click="activeCaseTab = 'timeline'"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5',
            activeCaseTab === 'timeline'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60',
          ]"
        >
          <UIcon name="i-heroicons-clock" class="w-4 h-4" />
          <span>Tasks &amp; Timeline</span>
          <span
            v-if="caseData.tasks?.length"
            :class="['px-1.5 py-0.5 rounded-full text-[10px] font-bold', activeCaseTab === 'timeline' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200']"
          >
            {{ caseData.tasks.length }}
          </span>
        </button>
      </div>

      <!-- Consultation Outcome Card -->
      <div v-show="activeCaseTab === 'overview'" class="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center space-x-2">
            <div class="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <UIcon name="i-heroicons-clipboard-document-check" class="w-5 h-5" />
            </div>
            <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {{ t('cases.consultation_outcome') }}
            </h2>
          </div>

          <UButton
            v-if="canRecordOutcome"
            @click="showOutcomeModal = true"
            color="teal"
            variant="ghost"
            size="sm"
            icon="i-heroicons-pencil-square"
          >
            Edit Outcome
          </UButton>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800">
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
              {{ t('cases.care_type') }}
            </p>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1 capitalize">
              {{ formatCareType(caseData.careType) }}
            </p>
          </div>

          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
              {{ t('cases.treating_doctor') }}
            </p>
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
              {{ caseData.treatingDoctor ? formatDoctorDisplay(caseData.treatingDoctor) : 'Not assigned' }}
            </p>
          </div>

          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
              {{ t('cases.advised_admission') }}
            </p>
            <p class="text-sm font-semibold mt-1" :class="caseData.advisedAdmission ? 'text-amber-600 dark:text-amber-400' : 'text-slate-600'">
              {{ caseData.advisedAdmission ? 'Yes (In-Patient)' : 'No' }}
            </p>
          </div>
        </div>

        <div v-if="caseData.consultationCompletedAt" class="mt-3 text-xs text-slate-400">
          Recorded on {{ new Date(caseData.consultationCompletedAt).toLocaleString() }}
        </div>
      </div>

      <!-- Clinical Assessment: Diagnosis & Blood Pressure (BP) -->
      <div v-show="activeCaseTab === 'overview'" class="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center space-x-2">
            <div class="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <UIcon name="i-heroicons-heart" class="w-5 h-5" />
            </div>
            <div>
              <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Clinical Assessment: Diagnosis &amp; Blood Pressure (BP)
              </h2>
              <p class="text-xs text-slate-500">
                Track clinical diagnosis and blood pressure readings across consultations, IPD rounds, and periodic visits.
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <UButton
              v-if="canRecordBp"
              @click="showBpModal = true"
              color="teal"
              variant="soft"
              size="sm"
              icon="i-heroicons-heart"
            >
              Record BP
            </UButton>
            <UButton
              v-if="canEditDiagnosis"
              @click="showDiagnosisModal = true"
              color="indigo"
              variant="soft"
              size="sm"
              icon="i-heroicons-document-text"
            >
              {{ caseData.diagnosis ? 'Update Diagnosis' : 'Record Diagnosis' }}
            </UButton>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <!-- Diagnosis Panel -->
          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70 space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Primary Diagnosis</span>
              <NuxtLink
                v-if="caseData.diagnoses && caseData.diagnoses.length > 0"
                :to="`/cases/diagnosis-history?caseId=${caseData.id}`"
                class="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                View History ({{ caseData.diagnoses.length }}) &rarr;
              </NuxtLink>
            </div>

            <div v-if="caseData.diagnosis">
              <p class="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-pre-line">
                {{ caseData.diagnosis }}
              </p>
              <p v-if="caseData.diagnosisUpdatedAt" class="text-[11px] text-slate-400 mt-1.5">
                Updated {{ new Date(caseData.diagnosisUpdatedAt).toLocaleString() }}
                <span v-if="caseData.diagnosisUpdatedBy"> by {{ caseData.diagnosisUpdatedBy.name }}</span>
              </p>
            </div>
            <p v-else class="text-xs text-slate-400 italic">
              No diagnosis recorded yet.
            </p>
          </div>

          <!-- Blood Pressure (BP) Panel -->
          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70 space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Latest Blood Pressure</span>
              <span
                v-if="latestVital"
                :class="['text-[11px] font-semibold px-2.5 py-0.5 rounded-full', classifyBloodPressure(latestVital.systolic, latestVital.diastolic).badgeClass]"
              >
                {{ classifyBloodPressure(latestVital.systolic, latestVital.diastolic).label }}
              </span>
            </div>

            <div v-if="latestVital" class="flex flex-wrap items-baseline gap-3">
              <span class="text-2xl font-mono font-bold text-slate-900 dark:text-slate-100">
                {{ latestVital.systolic }}/{{ latestVital.diastolic }} <span class="text-xs font-normal text-slate-500">mmHg</span>
              </span>
              <span v-if="latestVital.pulse" class="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
                Pulse: {{ latestVital.pulse }} bpm
              </span>
              <span class="text-[11px] px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {{ formatVitalContext(latestVital.context) }}
              </span>
            </div>
            <p v-else class="text-xs text-slate-400 italic">
              No blood pressure readings recorded yet.
            </p>

            <!-- BP History List -->
            <div v-if="caseData.vitals && caseData.vitals.length > 0" class="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5 max-h-48 overflow-y-auto">
              <div
                v-for="v in caseData.vitals"
                :key="v.id"
                class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 text-xs"
              >
                <div class="flex items-center gap-2">
                  <span class="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {{ v.systolic }}/{{ v.diastolic }}
                  </span>
                  <span v-if="v.pulse" class="text-[11px] font-mono text-slate-500">({{ v.pulse }} bpm)</span>
                  <span :class="['text-[10px] font-semibold px-1.5 py-0.5 rounded-full', classifyBloodPressure(v.systolic, v.diastolic).badgeClass]">
                    {{ classifyBloodPressure(v.systolic, v.diastolic).label }}
                  </span>
                  <span class="text-[11px] text-slate-500">{{ formatVitalContext(v.context) }}</span>
                </div>
                <div class="text-right text-[11px] text-slate-400 shrink-0">
                  <div>{{ new Date(v.recordedAt).toLocaleString() }}</div>
                  <div v-if="v.recordedBy">{{ v.recordedBy.name }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Clinical Module 1: Therapy Sessions & OPD Course Tracker -->
      <!-- Clinical Module 1: Unified Therapy & Physiotherapy Section -->
      <div v-show="activeCaseTab === 'therapy' || activeCaseTab === 'physiotherapy'" class="space-y-6">
        <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-center space-x-3">
              <div
                :class="[
                  'w-10 h-10 rounded-xl flex items-center justify-center',
                  activeCaseTab === 'physiotherapy'
                    ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400'
                    : 'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400',
                ]"
              >
                <UIcon :name="activeCaseTab === 'physiotherapy' ? 'i-heroicons-bolt' : 'i-heroicons-sparkles'" class="w-6 h-6" />
              </div>
              <div>
                <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>{{ activeCaseTab === 'physiotherapy' ? 'Physiotherapy' : 'Therapy' }}</span>
                  <span
                    v-if="currentCategorySchedules.length > 0"
                    :class="[
                      'text-xs px-2.5 py-0.5 rounded-full font-semibold',
                      activeCaseTab === 'physiotherapy'
                        ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300'
                        : 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300',
                    ]"
                  >
                    {{ currentCategorySchedules.length }} Plan{{ currentCategorySchedules.length === 1 ? '' : 's' }}
                  </span>
                </h2>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Schedule single or multi-day {{ activeCaseTab === 'physiotherapy' ? 'physiotherapy' : 'therapy' }} with a dedicated {{ activeCaseTab === 'physiotherapy' ? 'physiotherapist' : 'therapist' }} throughout.
                </p>
              </div>
            </div>

            <UButton
              v-if="authStore.hasPermission('schedule.manage') || authStore.hasPermission('therapy.manage')"
              @click="openSetupPlanModal(activeCaseTab === 'physiotherapy' ? 'physiotherapy' : 'therapy')"
              :color="activeCaseTab === 'physiotherapy' ? 'violet' : 'teal'"
              variant="solid"
              icon="i-heroicons-plus"
              class="min-h-[40px] text-xs font-bold"
            >
              Setup {{ activeCaseTab === 'physiotherapy' ? 'Physiotherapy' : 'Therapy' }}
            </UButton>
          </div>

          <div
            v-if="currentCategorySchedules.length === 0 && currentCategoryLegacySessions.length === 0"
            class="text-center py-8 text-slate-400 text-sm border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl"
          >
            <UIcon :name="activeCaseTab === 'physiotherapy' ? 'i-heroicons-bolt' : 'i-heroicons-sparkles'" class="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p>No {{ activeCaseTab === 'physiotherapy' ? 'physiotherapy' : 'therapy' }} scheduled for this case yet.</p>
            <button
              v-if="authStore.hasPermission('schedule.manage') || authStore.hasPermission('therapy.manage')"
              type="button"
              @click="openSetupPlanModal(activeCaseTab === 'physiotherapy' ? 'physiotherapy' : 'therapy')"
              :class="[
                'mt-2 text-xs font-semibold hover:underline cursor-pointer',
                activeCaseTab === 'physiotherapy' ? 'text-violet-600' : 'text-teal-600',
              ]"
            >
              + Setup {{ activeCaseTab === 'physiotherapy' ? 'physiotherapy' : 'therapy' }}
            </button>
          </div>

          <div v-if="currentCategorySchedules.length > 0" class="space-y-6">
            <div
              v-for="sched in currentCategorySchedules"
              :key="sched.id"
              class="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4 bg-slate-50/40 dark:bg-slate-900/30"
            >
              <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-base font-bold text-slate-900 dark:text-white">
                      {{ sched.therapy?.labelEn || 'Treatment Course' }}
                    </span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 capitalize">
                      {{ sched.status }}
                    </span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {{ sched.windowStart === 'TBD' ? 'Time: Assign in Daily Timetable' : `${sched.windowStart} – ${sched.windowEnd}` }}
                    </span>
                  </div>
                  <div class="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span class="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                      <UIcon name="i-heroicons-user" class="w-3.5 h-3.5 text-teal-600" />
                      Assigned {{ activeCaseTab === 'physiotherapy' ? 'Physiotherapist' : 'Therapist' }}:
                      <strong>{{ sched.therapist?.name || 'Unassigned' }}</strong>
                    </span>
                    <span>•</span>
                    <span class="font-mono font-semibold">
                      {{ getScheduleAttendedCount(sched) }} / {{ getScheduleActiveCount(sched) }} Sessions Completed
                    </span>
                  </div>
                </div>

                <div v-if="authStore.hasPermission('schedule.manage') || authStore.hasPermission('therapy.manage')" class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    @click="openExtendPlanModal(sched)"
                    class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
                  >
                    + Increase Days
                  </button>
                  <button
                    type="button"
                    @click="openReducePlanModal(sched)"
                    class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer"
                  >
                    − Decrease Days
                  </button>
                  <button
                    v-if="getFirstPlannedVisit(sched)"
                    type="button"
                    @click="openEmergencyTherapistModal(sched, getFirstPlannedVisit(sched), 'future')"
                    class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer"
                  >
                    Emergency Therapist Change
                  </button>
                  <button
                    type="button"
                    @click="deleteTherapyPlan(sched)"
                    class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                  >
                    Delete Plan
                  </button>
                </div>
              </div>

              <div class="w-full bg-slate-200/70 dark:bg-slate-700/60 h-2 rounded-full overflow-hidden">
                <div
                  class="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-500"
                  :style="{ width: `${getScheduleProgressPct(sched)}%` }"
                ></div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div
                  v-for="v in (sched.visits || []).filter((x: any) => x.status !== 'cancelled')"
                  :key="v.id"
                  :class="[
                    'p-4 rounded-2xl border transition-all bg-white dark:bg-slate-800',
                    v.status === 'attended'
                      ? 'border-emerald-200 dark:border-emerald-800/50'
                      : v.status === 'missed'
                      ? 'border-rose-200 dark:border-rose-800/50'
                      : 'border-slate-200 dark:border-slate-700 hover:border-teal-300'
                  ]"
                >
                  <div class="flex items-center justify-between mb-2">
                    <span class="text-xs font-bold font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                      Day #{{ v.sessionNo }}
                    </span>
                    <span
                      :class="[
                        'text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full',
                        v.status === 'attended'
                          ? 'bg-emerald-100 text-emerald-800'
                          : v.status === 'missed'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-sky-100 text-sky-800'
                      ]"
                    >
                      {{ v.status }}
                    </span>
                  </div>

                  <div class="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mb-1">
                    <span>{{ v.therapy?.labelEn || sched.therapy?.labelEn }}</span>
                    <span
                      v-if="v.therapyId && v.therapyId !== sched.therapyId"
                      class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold"
                    >
                      Switched
                    </span>
                  </div>

                  <div class="text-xs text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                    <UIcon name="i-heroicons-calendar" class="w-3.5 h-3.5" />
                    <span>{{ formatVisitDate(v.scheduledDate) }}</span>
                  </div>

                  <div class="text-xs text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                    <UIcon name="i-heroicons-user" class="w-3.5 h-3.5 text-teal-600" />
                    <span>{{ v.therapists?.length ? v.therapists.map((t: any) => t.therapist?.name).filter(Boolean).join(', ') : (v.therapist?.name || sched.therapist?.name || 'Unassigned') }}</span>
                  </div>

                  <div v-if="v.status === 'planned' || v.status === 'reminded'" class="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-1.5">
                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        @click="openAttendanceModal(v)"
                        class="flex-1 py-1.5 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <UIcon name="i-heroicons-check" class="w-3.5 h-3.5" />
                        <span>Punch In</span>
                      </button>
                      <button
                        type="button"
                        @click="openMissedModal(v)"
                        class="py-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200 text-xs font-semibold cursor-pointer"
                      >
                        Missed
                      </button>
                    </div>
                    <div v-if="authStore.hasPermission('schedule.manage') || authStore.hasPermission('visit.mark')" class="flex items-center gap-1.5">
                      <button
                        type="button"
                        @click="openSwitchTherapyModal(v, sched)"
                        class="flex-1 py-1 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold cursor-pointer"
                      >
                        Change Therapy
                      </button>
                      <button
                        type="button"
                        @click="openEmergencyTherapistModal(sched, v, 'single')"
                        class="flex-1 py-1 px-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold cursor-pointer"
                      >
                        Change Therapist
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Previously Booked Single Sessions (if any exist) -->
          <div v-if="currentCategoryLegacySessions.length > 0" class="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-2">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Single Sessions</h3>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="border-b border-slate-200 dark:border-slate-700 text-slate-400 uppercase tracking-wider font-semibold">
                    <th class="py-2.5 px-3">Session #</th>
                    <th class="py-2.5 px-3">Service</th>
                    <th class="py-2.5 px-3">Scheduled</th>
                    <th class="py-2.5 px-3">Staff</th>
                    <th class="py-2.5 px-3">Status</th>
                    <th class="py-2.5 px-3 text-right">Fee</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr v-for="s in currentCategoryLegacySessions" :key="s.id" class="hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                    <td class="py-2.5 px-3 font-mono font-semibold text-slate-800 dark:text-slate-100">{{ s.sessionNumber }}</td>
                    <td class="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-100">{{ s.therapy?.labelEn || 'Session' }}</td>
                    <td class="py-2.5 px-3 text-slate-600 dark:text-slate-300">{{ new Date(s.scheduledDate).toLocaleString() }}</td>
                    <td class="py-2.5 px-3 text-slate-600 dark:text-slate-300">{{ s.therapist?.name || 'Unassigned' }}</td>
                    <td class="py-2.5 px-3 capitalize">{{ String(s.executionStatus || 'queued').replace('_', ' ') }}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold">₹{{ Number(s.billingAmount || 0).toLocaleString('en-IN') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Clinical Module 2: Medical Labs & Diagnostic Scans Register -->
      <div v-show="activeCaseTab === 'labs'" class="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div class="flex items-center space-x-3">
            <div class="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <UIcon name="i-heroicons-beaker" class="w-6 h-6" />
            </div>
            <div>
              <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Medical Labs & Diagnostic Scans</span>
                <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                  {{ caseData.labInvestigations?.length || 0 }} Ordered
                </span>
              </h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                Blood investigations, biochemistry panels, and diagnostic radiology scans.
              </p>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <span v-if="totalLabBilling > 0" class="text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-3 py-1.5 rounded-xl font-mono">
              Total: ₹{{ totalLabBilling.toLocaleString('en-IN') }}
            </span>
            <UButton
              @click="openLabOrderModal"
              color="indigo"
              variant="solid"
              icon="i-heroicons-plus"
              class="min-h-[40px] text-xs font-bold"
            >
              Order Investigation
            </UButton>
          </div>
        </div>

        <div v-if="!caseData.labInvestigations || caseData.labInvestigations.length === 0" class="text-center py-8 text-slate-400 text-sm border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
          <UIcon name="i-heroicons-beaker" class="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p>No lab investigations or diagnostic scans ordered yet.</p>
          <button
            type="button"
            @click="openLabOrderModal"
            class="mt-2 text-xs text-indigo-600 font-semibold hover:underline"
          >
            + Order first test
          </button>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-slate-400 uppercase tracking-wider font-semibold">
                <th class="py-3 px-3">Test & Category</th>
                <th class="py-3 px-3">Charges (₹)</th>
                <th class="py-3 px-3">Status</th>
                <th class="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              <tr v-for="lab in caseData.labInvestigations" :key="lab.id" class="hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                <td class="py-3 px-3">
                  <div class="font-bold text-slate-800 dark:text-slate-100">{{ lab.testName }}</div>
                  <div class="text-[11px] text-slate-500 capitalize">{{ (lab.category || 'other').replace('_', ' ') }}</div>
                </td>
                <td class="py-3 px-3 font-mono font-bold text-slate-700 dark:text-slate-200">
                  ₹{{ Number(lab.billingAmount || 0).toLocaleString('en-IN') }}
                  <span :class="['ml-1 text-[10px] px-1.5 py-0.5 rounded font-sans uppercase font-bold', lab.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800']">
                    {{ lab.paymentStatus }}
                  </span>
                </td>
                <td class="py-3 px-3">
                  <span
                    :class="[
                      'px-2 py-0.5 rounded-full text-[11px] font-bold capitalize',
                      lab.status === 'reviewed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                      lab.status === 'report_uploaded' ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' :
                      lab.status === 'sample_collected' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' :
                      'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    ]"
                  >
                    {{ (lab.status || 'ordered').replace('_', ' ') }}
                  </span>
                </td>
                <td class="py-3 px-3 text-right">
                  <div class="inline-flex items-center justify-end gap-1.5">
                    <button
                      v-if="hasLabReportResults(lab)"
                      type="button"
                      @click="openReportPreview(lab)"
                      class="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-semibold text-xs transition-colors cursor-pointer"
                    >
                      View Results
                    </button>
                    <span v-else class="text-slate-400 text-[11px] mr-1">Pending</span>

                    <button
                      v-if="authStore.hasPermission('case.edit') || authStore.hasPermission('lab.manage')"
                      type="button"
                      @click="openEditLabOrderModal(lab)"
                      class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
                      title="Edit test"
                    >
                      Edit
                    </button>
                    <button
                      v-if="authStore.hasPermission('case.edit') || authStore.hasPermission('lab.manage')"
                      type="button"
                      @click="deleteLabOrder(lab)"
                      class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 font-semibold text-xs transition-colors cursor-pointer"
                      title="Delete test"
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

      <!-- Clinical Module 3: Prescriptions & Pharmacy Dispensation Desk -->
      <div v-show="activeCaseTab === 'pharmacy'" class="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div class="flex items-center space-x-3">
            <div class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <UIcon name="i-heroicons-building-storefront" class="w-6 h-6" />
            </div>
            <div>
              <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Prescriptions & Pharmacy Dispensation</span>
                <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {{ casePrescriptions.length }} Orders
                </span>
              </h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                1-click prescription handoff into hospital counter dispensary for stock deduction and billing.
              </p>
            </div>
          </div>

          <UButton
            @click="openPrescriptionModal"
            color="emerald"
            variant="solid"
            icon="i-heroicons-plus"
            class="min-h-[40px] text-xs font-bold"
          >
            Dispense at Pharmacy
          </UButton>
        </div>

        <div v-if="casePrescriptions.length === 0" class="text-center py-8 text-slate-400 text-sm border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
          <UIcon name="i-heroicons-building-storefront" class="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p>No medicines prescribed or dispensed for this case yet.</p>
          <button
            type="button"
            @click="openPrescriptionModal"
            class="mt-2 text-xs text-emerald-600 font-semibold hover:underline"
          >
            + Dispense prescription
          </button>
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="ord in casePrescriptions"
            :key="ord.id"
            class="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60"
          >
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-3 border-b border-slate-200/60 dark:border-slate-800">
              <div class="flex items-center gap-2">
                <span class="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">#{{ ord.orderNumber }}</span>
                <span :class="['text-[11px] font-bold px-2 py-0.5 rounded-full', ord.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800']">
                  {{ ord.status === 'completed' ? 'Dispensed' : 'Dispensary Queue' }}
                </span>
              </div>
              <div class="flex items-center gap-3 text-xs">
                <span class="text-slate-500">{{ new Date(ord.createdAt).toLocaleDateString('en-GB') }}</span>
                <span class="font-mono font-bold text-emerald-700 dark:text-emerald-300">₹{{ Number(ord.totalAmount).toLocaleString('en-IN') }}</span>
                <span class="text-[11px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 font-semibold uppercase">{{ ord.paymentMethod }} ({{ ord.paymentStatus }})</span>
              </div>
            </div>

            <!-- Items -->
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              <div v-for="item in ord.items" :key="item.id" class="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div class="font-bold text-slate-800 dark:text-slate-100">{{ item.product?.name || 'Medicine' }}</div>
                <div class="flex items-center justify-between text-slate-500 mt-1">
                  <span>Qty: {{ item.quantity }}</span>
                  <span class="font-mono font-semibold">₹{{ Number(item.totalPrice).toLocaleString('en-IN') }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Columns: Activity Timeline & Tasks -->
      <!-- Tab: Packages -->
      <CasePackagesTab v-if="activeCaseTab === 'packages' && caseData?.id" :case-id="caseData.id" :case-stage="caseData?.stage" />

      <div v-show="activeCaseTab === 'timeline'" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Open Tasks Column -->
        <div class="lg:col-span-1 space-y-4">
          <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center justify-between">
              <span>{{ t('tasks.title') }}</span>
              <span class="text-xs px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 font-semibold">
                {{ openTasks.length }} Open
              </span>
            </h2>

            <div v-if="openTasks.length === 0" class="text-center py-8 text-slate-400 text-sm">
              {{ t('tasks.no_tasks') }}
            </div>

            <div v-else class="space-y-3">
              <div
                v-for="task in openTasks"
                :key="task.id"
                class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2"
              >
                <div class="flex items-center justify-between">
                  <span class="text-xs font-semibold px-2 py-0.5 rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 uppercase">
                    {{ task.type }}
                  </span>
                  <span class="text-xs font-semibold text-slate-500">
                    {{ new Date(task.dueAt).toLocaleDateString() }}
                  </span>
                </div>
                <p class="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {{ task.title }}
                </p>
                <div class="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800 text-xs">
                  <span class="text-slate-400">
                    Assigned: {{ task.owner?.name || 'Unassigned' }}
                  </span>
                  <div v-if="canManageTasks" class="flex items-center gap-1.5">
                    <button
                      type="button"
                      @click="cancelTaskItem(task)"
                      class="px-2 py-1 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 font-semibold text-[11px] flex items-center gap-1 transition-colors"
                      title="Cancel reminder early"
                    >
                      <UIcon name="i-heroicons-x-mark" class="w-3 h-3" />
                      <span>Cancel</span>
                    </button>
                    <button
                      type="button"
                      @click="completeTaskItem(task)"
                      class="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-semibold text-[11px] flex items-center gap-1 transition-colors"
                      title="Mark completed"
                    >
                      <UIcon name="i-heroicons-check" class="w-3 h-3" />
                      <span>Done</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Activity Timeline Column -->
        <div class="lg:col-span-2 space-y-4">
          <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Activity Timeline
            </h2>

            <div v-if="!caseData.interactions || caseData.interactions.length === 0" class="text-center py-8 text-slate-400 text-sm">
              No activity logged yet.
            </div>

            <div v-else class="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700">
              <div
                v-for="item in caseData.interactions"
                :key="item.id"
                class="relative group"
              >
                <!-- Dot Icon -->
                <div class="absolute -left-[27px] top-1 w-6 h-6 rounded-full bg-white dark:bg-slate-800 border-2 border-teal-500 flex items-center justify-center">
                  <div class="w-2 h-2 rounded-full bg-teal-500"></div>
                </div>

                <div class="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                      {{ item.type }}
                    </span>
                    <div v-if="canManageTasks" class="flex items-center gap-1.5">
                      <span class="text-xs text-slate-400">
                        {{ new Date(item.occurredAt).toLocaleString() }}
                      </span>
                      <button
                        v-if="canDeleteInteraction(item)"
                        type="button"
                        @click="deleteInteraction(item.id)"
                        class="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete log"
                      >
                        <UIcon name="i-heroicons-trash" class="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p class="text-sm text-slate-800 dark:text-slate-200 mt-1 font-medium">
                    {{ item.note }}
                  </p>

                  <div class="text-xs text-slate-400 mt-2 flex items-center gap-2">
                    <span>Logged by: {{ item.user?.name || 'System' }}</span>
                    <span v-if="item.outcome">• Outcome: {{ item.outcome.labelEn }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Consultation Outcome Modal -->
    <UModal v-model="showOutcomeModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {{ t('cases.record_outcome') }}
          </h3>
          <button @click="showOutcomeModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitOutcome" class="space-y-4">
          <!-- Care Type -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              {{ t('cases.care_type') }} *
            </label>
            <select
              v-model="outcomeForm.careType"
              required
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            >
              <option value="consultation_only">{{ t('cases.consultation_only') }}</option>
              <option value="opd_course">{{ t('cases.opd_course') }}</option>
              <option value="in_patient">{{ t('cases.in_patient') }}</option>
              <option value="procedure">{{ t('cases.procedure') }}</option>
            </select>
          </div>

          <!-- Diagnosis -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Diagnosis</label>
            <input
              v-model="outcomeForm.diagnosis"
              type="text"
              maxlength="2000"
              placeholder="Primary diagnosis..."
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            />
          </div>

          <!-- Clinical / Plan Notes -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              {{ t('cases.plan_notes') }}
            </label>
            <textarea
              v-model="outcomeForm.planNote"
              rows="3"
              placeholder="Details of medical advice, procedures or medicines prescribed..."
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-teal-500"
            ></textarea>
          </div>

          <!-- Actions -->
          <div class="flex items-center justify-end space-x-3 pt-3">
            <UButton
              type="button"
              @click="showOutcomeModal = false"
              color="gray"
              variant="soft"
              class="min-h-[44px]"
            >
              {{ t('common.cancel') }}
            </UButton>
            <UButton
              type="submit"
              :loading="submittingOutcome"
              color="teal"
              class="min-h-[44px]"
            >
              {{ t('common.save') }}
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Refer to Specialist Modal -->
    <UModal v-model="showReferSpecialistModal">
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">Refer to Specialist Doctor</h3>
            <p class="text-xs text-slate-500 mt-0.5">Moves this case from Layer 1 (Normal / Duty) to Layer 2 (Specialist).</p>
          </div>
          <button type="button" @click="showReferSpecialistModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>
        <form @submit.prevent="submitReferSpecialist" class="space-y-3.5">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Specialist Doctor *</label>
            <select
              v-model="referSpecialistForm.specialistDoctorId"
              required
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option :value="null">-- Select Specialist Doctor --</option>
              <option v-for="doc in specialistDoctors" :key="doc.id" :value="doc.id">
                Dr. {{ doc.name.replace(/^Dr\.?\s*/i, '') }}{{ doc.doctorTier === 'specialist' ? ' (Specialist)' : '' }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Preliminary Diagnosis</label>
            <input
              v-model="referSpecialistForm.diagnosis"
              type="text"
              placeholder="Primary findings / provisional diagnosis..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Handover / Referral Notes</label>
            <textarea
              v-model="referSpecialistForm.notes"
              rows="3"
              placeholder="Notes for the specialist doctor..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>
          <div v-if="referSpecialistError" class="text-xs text-rose-600 font-medium">{{ referSpecialistError }}</div>
          <div class="flex justify-end gap-2 pt-2">
            <UButton type="button" @click="showReferSpecialistModal = false" color="gray" variant="soft">Cancel</UButton>
            <UButton type="submit" color="violet" :loading="submittingReferSpecialist" :disabled="!referSpecialistForm.specialistDoctorId">
              Refer to Specialist
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Advance Stage Modal -->
    <UModal v-model="showAdvanceModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {{ t('admission.advance_stage') }}
          </h3>
          <button @click="showAdvanceModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitAdvanceStage" class="space-y-4">
          <!-- Next Stage Selection -->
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
              <option value="in_treatment">{{ t('cases.stages.in_treatment') }}</option>
              <option value="not_started">{{ t('cases.stages.not_started') }} (Declined)</option>
            </select>
          </div>

          <!-- Plan Accepted fields -->
          <div v-if="advanceForm.stage === 'plan_accepted'" class="space-y-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Expected Admission Date
              </label>
              <input
                v-model="advanceForm.expectedAdmissionDate"
                type="date"
                class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[44px]"
              />
            </div>
          </div>

          <!-- Declined (Not Started) -->
          <div v-if="advanceForm.stage === 'not_started'" class="space-y-3">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Decline Reason *
              </label>
              <select
                v-model="advanceForm.notStartedReasonId"
                required
                class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[44px]"
              >
                <option :value="null" disabled>Select Reason</option>
                <option v-for="dr in declineReasons" :key="dr.id" :value="dr.id">
                  {{ dr.labelEn }}
                </option>
              </select>
            </div>
          </div>

          <!-- Notes -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Transition Note (Optional)
            </label>
            <input
              v-model="advanceForm.note"
              type="text"
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs min-h-[44px]"
            />
          </div>

          <div class="flex items-center justify-end space-x-2 pt-3">
            <UButton
              type="button"
              @click="showAdvanceModal = false"
              color="gray"
              variant="soft"
              class="min-h-[44px]"
            >
              Cancel
            </UButton>
            <UButton
              type="submit"
              :loading="submittingAdvance"
              color="primary"
              class="min-h-[44px]"
            >
              Update Stage
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Mark Treatment Completed Modal -->
    <UModal v-model="showTreatmentModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {{ t('aftercare.mark_treatment_completed') }}
          </h3>
          <button @click="showTreatmentModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitTreatmentCompleted" class="space-y-4">
          <div class="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-900/60 text-xs text-teal-900 dark:text-teal-200 space-y-1">
            <p class="font-semibold flex items-center gap-1.5">
              <UIcon name="i-heroicons-information-circle" class="w-4 h-4 text-teal-600" />
              After Care Routing & Follow-up Cadence
            </p>
            <p v-if="caseData?.careType === 'in_patient'">
              Marking treatment completed for In-Patient care requires a <strong>Discharge Date</strong>. The case will automatically transition to <strong>After Care Follow-up</strong>, round-robin assign to an After Care executive, and schedule cadence calls on <strong>Day 2, Day 7, Day 30, and Day 90</strong> post-discharge.
            </p>
            <p v-else>
              Marking treatment completed will transition this case to <strong>After Care Follow-up</strong>, round-robin assign to an After Care executive, and schedule OPD cadence calls on <strong>Day 7, Day 30, and Day 90</strong>.
            </p>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Treatment Completed Date & Time *
            </label>
            <input
              v-model="treatmentForm.treatmentCompletedAt"
              type="datetime-local"
              required
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            />
          </div>

          <div v-if="caseData?.careType === 'in_patient'">
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Discharge Date * <span class="text-rose-500 font-semibold">(Required for In-Patient)</span>
            </label>
            <input
              v-model="treatmentForm.dischargeDate"
              type="date"
              required
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Completion & Discharge Summary Notes
            </label>
            <textarea
              v-model="treatmentForm.notes"
              rows="3"
              placeholder="Post-discharge instructions, medical summary, review timeline..."
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-teal-500"
            ></textarea>
          </div>

          <label
            v-if="caseData?.careType === 'in_patient'"
            class="flex items-center gap-2.5 p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200/70 dark:border-teal-800 cursor-pointer"
          >
            <input
              v-model="treatmentForm.generateSummary"
              type="checkbox"
              class="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
            />
            <span class="text-xs font-semibold text-teal-900 dark:text-teal-200">
              Generate &amp; open printable Discharge Summary after confirming
            </span>
          </label>

          <div class="flex items-center justify-end space-x-2 pt-2">
            <UButton
              type="button"
              @click="showTreatmentModal = false"
              color="gray"
              variant="soft"
              class="min-h-[44px]"
            >
              Cancel
            </UButton>
            <UButton
              type="submit"
              :loading="submittingTreatment"
              color="emerald"
              class="min-h-[44px]"
            >
              Confirm Treatment Completed
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Close Case Modal -->
    <UModal v-model="showCloseModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {{ t('aftercare.close_case') }}
          </h3>
          <button @click="showCloseModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitCloseCase" class="space-y-4">
          <div class="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200">
            Closing this case marks the stage as <strong>Completed</strong> and cancels any remaining scheduled tasks.
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              {{ t('aftercare.closure_code') }} *
            </label>
            <select
              v-model="closeForm.closureCodeId"
              required
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            >
              <option value="" disabled>Select Closure Code</option>
              <option v-for="c in closureCodes" :key="c.id" :value="c.id">
                {{ c.labelEn }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Closure Note (Optional)
            </label>
            <textarea
              v-model="closeForm.note"
              rows="3"
              placeholder="Final patient condition, recovery assessment or summary..."
              class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-teal-500"
            ></textarea>
          </div>

          <div class="flex items-center justify-end space-x-2 pt-2">
            <UButton
              type="button"
              @click="showCloseModal = false"
              color="gray"
              variant="soft"
              class="min-h-[44px]"
            >
              Cancel
            </UButton>
            <UButton
              type="submit"
              :loading="submittingClose"
              color="rose"
              class="min-h-[44px]"
            >
              Close Case
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Log Aftercare Call Modal -->
    <UModal v-model="showAftercareCallModal" :ui="{ width: 'sm:max-w-xl' }">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {{ t('aftercare.log_aftercare_call') }}
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">
              {{ caseData?.patient?.name }} ({{ caseData?.patient?.mobileNorm }})
            </p>
          </div>
          <button @click="showAftercareCallModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitAftercareCall" class="space-y-4">
          <!-- 1. General Condition -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              {{ t('aftercare.general_condition') }} *
            </label>
            <div class="grid grid-cols-3 gap-2">
              <button
                type="button"
                @click="aftercareForm.generalCondition = 'better'"
                :class="[
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  aftercareForm.generalCondition === 'better'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                😊 {{ t('aftercare.better') }}
              </button>

              <button
                type="button"
                @click="aftercareForm.generalCondition = 'same'"
                :class="[
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  aftercareForm.generalCondition === 'same'
                    ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                😐 {{ t('aftercare.same') }}
              </button>

              <button
                type="button"
                @click="aftercareForm.generalCondition = 'worse'"
                :class="[
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  aftercareForm.generalCondition === 'worse'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                😟 {{ t('aftercare.worse') }}
              </button>
            </div>
          </div>

          <!-- 2. Medicines Taken -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              {{ t('aftercare.medicines_taken') }} *
            </label>
            <div class="grid grid-cols-3 gap-2">
              <button
                type="button"
                @click="aftercareForm.medicinesTaken = 'full'"
                :class="[
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  aftercareForm.medicinesTaken === 'full'
                    ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                💊 {{ t('aftercare.full') }}
              </button>

              <button
                type="button"
                @click="aftercareForm.medicinesTaken = 'partial'"
                :class="[
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  aftercareForm.medicinesTaken === 'partial'
                    ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                ⚠️ {{ t('aftercare.partial') }}
              </button>

              <button
                type="button"
                @click="aftercareForm.medicinesTaken = 'stopped'"
                :class="[
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all min-h-[44px]',
                  aftercareForm.medicinesTaken === 'stopped'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                ]"
              >
                🛑 {{ t('aftercare.stopped') }}
              </button>
            </div>
          </div>

          <!-- 3. Complications -->
          <div class="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
            <div>
              <p class="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {{ t('aftercare.complications') }}
              </p>
              <p class="text-[11px] text-slate-400">
                Any fever, acute pain, bleeding, or wound issues
              </p>
            </div>
            <input
              v-model="aftercareForm.complications"
              type="checkbox"
              class="w-5 h-5 rounded text-rose-600 focus:ring-rose-500"
            />
          </div>

          <!-- 4. Escalate to Doctor (Red Flag) -->
          <div
            :class="[
              'p-4 rounded-2xl border transition-all space-y-3',
              aftercareForm.escalateToDoctor || aftercareForm.generalCondition === 'worse' || aftercareForm.complications
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-900/60'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
            ]"
          >
            <div class="flex items-center justify-between">
              <div>
                <span class="text-xs font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1.5 uppercase tracking-wider">
                  <UIcon name="i-heroicons-exclamation-triangle" class="w-4 h-4" />
                  {{ t('aftercare.escalate_to_doctor') }}
                </span>
                <p class="text-[11px] text-rose-600 dark:text-rose-300">
                  Creates an urgent clinical escalation for duty doctor with 1-hour SLA
                </p>
              </div>
              <input
                v-model="aftercareForm.escalateToDoctor"
                type="checkbox"
                class="w-5 h-5 rounded text-rose-600 focus:ring-rose-500"
              />
            </div>

            <div v-if="aftercareForm.escalateToDoctor || aftercareForm.generalCondition === 'worse' || aftercareForm.complications">
              <label class="block text-xs font-semibold uppercase text-rose-700 dark:text-rose-400 mb-1">
                {{ t('aftercare.escalation_reason') }} *
              </label>
              <textarea
                v-model="aftercareForm.escalationReason"
                rows="2"
                required
                placeholder="Describe red flag symptoms, vitals, or clinical complications..."
                class="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 text-xs focus:ring-2 focus:ring-rose-500"
              ></textarea>
            </div>
          </div>

          <!-- 5. Feedback Score (1-10) -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-xs font-semibold uppercase text-slate-500">
                {{ t('aftercare.feedback_score') }} (1 to 10)
              </label>
              <span class="text-xs font-semibold font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {{ aftercareForm.feedbackScore }} / 10
              </span>
            </div>
            <div class="grid grid-cols-10 gap-1">
              <button
                v-for="num in 10"
                :key="num"
                type="button"
                @click="aftercareForm.feedbackScore = num"
                :class="[
                  'py-2 rounded-lg text-xs font-semibold transition-all min-h-[38px]',
                  aftercareForm.feedbackScore === num
                    ? num <= 6
                      ? 'bg-rose-600 text-white'
                      : 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                ]"
              >
                {{ num }}
              </button>
            </div>
            <p v-if="aftercareForm.feedbackScore <= 6" class="text-[11px] font-semibold text-rose-600 dark:text-rose-400 mt-1.5 flex items-center gap-1">
              <UIcon name="i-heroicons-bell-alert" class="w-3.5 h-3.5" />
              Score ≤ 6 automatically creates a 24-hour callback task for Telecaller Manager.
            </p>
          </div>

          <!-- 6. Review Visit Booked -->
          <div class="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {{ t('aftercare.review_visit_booked') }}
                </p>
                <p class="text-[11px] text-slate-400">
                  Patient scheduled for OPD review with doctor
                </p>
              </div>
              <input
                v-model="aftercareForm.reviewVisitBooked"
                type="checkbox"
                class="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500"
              />
            </div>

            <div v-if="aftercareForm.reviewVisitBooked" class="pt-2">
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
                {{ t('aftercare.review_date') }} *
              </label>
              <input
                v-model="aftercareForm.reviewDate"
                type="date"
                required
                class="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs min-h-[44px]"
              />
            </div>
          </div>

          <!-- 7. Close Case Checkbox -->
          <div class="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Close Case Now
                </p>
                <p class="text-[11px] text-slate-400">
                  Patient has fully recovered or completed aftercare cycle
                </p>
              </div>
              <input
                v-model="aftercareForm.closeCase"
                type="checkbox"
                class="w-5 h-5 rounded text-teal-600 focus:ring-teal-500"
              />
            </div>

            <div v-if="aftercareForm.closeCase" class="pt-2">
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Closure Code *
              </label>
              <select
                v-model="aftercareForm.closureCodeId"
                required
                class="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs min-h-[44px]"
              >
                <option value="" disabled>Select Closure Code</option>
                <option v-for="c in closureCodes" :key="c.id" :value="c.id">
                  {{ c.labelEn }}
                </option>
              </select>
            </div>
          </div>

          <!-- Notes -->
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">
              {{ t('common.notes') }}
            </label>
            <textarea
              v-model="aftercareForm.notes"
              rows="2"
              placeholder="Summary of conversation, recovery feedback, diet notes..."
              class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:ring-2 focus:ring-emerald-500"
            ></textarea>
          </div>

          <div class="flex items-center justify-end space-x-2 pt-2">
            <UButton
              type="button"
              @click="showAftercareCallModal = false"
              color="gray"
              variant="soft"
              class="min-h-[44px]"
            >
              Cancel
            </UButton>
            <UButton
              type="submit"
              :loading="submittingAftercareCall"
              color="emerald"
              class="min-h-[44px]"
            >
              Save After Care Interaction
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- 1. Punch In Attendance Modal -->
    <UModal v-model="showAttendanceModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <div>
            <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100">
              Punch In Session Attendance
            </h3>
            <p class="text-xs text-slate-500">
              Session #{{ selectedVisit?.sessionNumber }} • {{ selectedVisit ? formatVisitDate(selectedVisit.scheduledDate) : '' }}
            </p>
          </div>
          <button @click="showAttendanceModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitAttendance" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Performing Therapist *
            </label>
            <select
              v-model="attendanceForm.therapistId"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            >
              <option value="" disabled>Select therapist</option>
              <option v-for="staff in staffList" :key="staff.id" :value="staff.id">
                {{ staff.name }} ({{ staff.role?.name || staff.role?.code || 'Staff' }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Patient Comfort & Treatment Rating *
            </label>
            <div class="flex items-center gap-2">
              <button
                v-for="star in 5"
                :key="star"
                type="button"
                @click="attendanceForm.therapistRating = star"
                class="p-2 rounded-xl transition-all"
                :class="star <= attendanceForm.therapistRating ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-500' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'"
              >
                <UIcon name="i-heroicons-star" class="w-6 h-6 fill-current" />
              </button>
              <span class="text-xs font-bold font-mono text-slate-700 dark:text-slate-300 ml-2">
                {{ attendanceForm.therapistRating }} / 5 Stars
              </span>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Clinical Session Notes
            </label>
            <textarea
              v-model="attendanceForm.note"
              rows="3"
              placeholder="e.g. Abhyangam completed smoothly. Patient reports relief in lower back pain."
              class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
            ></textarea>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <UButton type="button" @click="showAttendanceModal = false" color="gray" variant="soft" class="text-xs">
              Cancel
            </UButton>
            <UButton type="submit" :loading="submittingAttendance" color="emerald" class="text-xs font-bold">
              Confirm Punch In
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- 2. Mark Session Missed Modal -->
    <UModal v-model="showMissedModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <div>
            <h3 class="text-lg font-bold text-rose-700 dark:text-rose-400">
              Mark Session Missed
            </h3>
            <p class="text-xs text-slate-500">
              Session #{{ selectedVisit?.sessionNumber }} • {{ selectedVisit ? formatVisitDate(selectedVisit.scheduledDate) : '' }}
            </p>
          </div>
          <button @click="showMissedModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitMissed" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Missed Reason *
            </label>
            <select
              v-model="missedForm.missedReasonId"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-rose-500"
            >
              <option value="" disabled>Select reason</option>
              <option v-for="reason in missedReasons" :key="reason.id" :value="reason.id">
                {{ reason.reason }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Staff Note
            </label>
            <textarea
              v-model="missedForm.note"
              rows="3"
              placeholder="e.g. Patient called and reported urgent outstation travel. Rescheduled next visit."
              class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-rose-500"
            ></textarea>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <UButton type="button" @click="showMissedModal = false" color="gray" variant="soft" class="text-xs">
              Cancel
            </UButton>
            <UButton type="submit" :loading="submittingMissed" color="rose" class="text-xs font-bold">
              Mark as Missed
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- 3. Order Lab Investigation Modal -->
    <UModal v-model="showLabOrderModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UIcon name="i-heroicons-beaker" class="w-5 h-5 text-indigo-600" />
            <span>{{ editingLabOrderId ? 'Edit Lab Investigation' : 'Order Lab Investigation' }}</span>
          </h3>
          <button @click="showLabOrderModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitLabOrder" class="space-y-4">
          <!-- Multi-test picker when ordering new lab tests -->
          <div v-if="!editingLabOrderId" class="space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Tests / Scans *
              </label>
              <span v-if="selectedOrderTests.length > 0" class="text-xs font-bold text-indigo-700 dark:text-indigo-400">
                {{ selectedOrderTests.length }} selected · Total ₹{{ selectedOrderTotal.toFixed(2) }}
              </span>
            </div>

            <div class="relative">
              <div class="relative">
                <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  v-model="labTestPickerSearch"
                  @focus="isTestDropdownOpen = true"
                  @input="isTestDropdownOpen = true"
                  @blur="closeTestDropdownDelayed"
                  type="text"
                  placeholder="Search & add test / scan..."
                  class="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  @mousedown.prevent="isTestDropdownOpen = !isTestDropdownOpen"
                  class="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <UIcon name="i-heroicons-chevron-down" class="w-4 h-4" />
                </button>
              </div>
              <div
                v-if="isTestDropdownOpen"
                class="absolute z-30 mt-1.5 w-full max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl divide-y divide-slate-100 dark:divide-slate-700/60"
              >
                <div v-if="filteredLabTestsForPicker.length === 0" class="px-3 py-2.5 text-xs text-slate-400 text-center">
                  No matching tests found.
                </div>
                <button
                  v-for="lt in filteredLabTestsForPicker"
                  :key="lt.id"
                  type="button"
                  @mousedown.prevent="addOrderTestItem(lt)"
                  :disabled="isOrderTestSelected(lt.name)"
                  class="w-full text-left px-3 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-50 disabled:cursor-default transition-colors flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div class="min-w-0 flex-1">
                    <span class="text-xs font-semibold text-slate-800 dark:text-slate-200">{{ lt.name }}</span>
                    <span v-if="lt.subTests?.length" class="ml-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                      ({{ lt.subTests.length }} sub-tests)
                    </span>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="text-xs font-mono font-semibold text-indigo-700 dark:text-indigo-400">
                      ₹{{ Number(lt.price || 0).toFixed(0) }}
                    </span>
                    <span v-if="isOrderTestSelected(lt.name)" class="text-[11px] font-bold text-emerald-600">✓ Added</span>
                    <span v-else class="text-[11px] font-semibold text-indigo-600">+ Add</span>
                  </div>
                </button>
              </div>
            </div>

            <div v-if="selectedOrderTests.length > 0" class="space-y-2 max-h-60 overflow-y-auto pr-1">
              <div
                v-for="(item, idx) in selectedOrderTests"
                :key="item.testName"
                class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3 space-y-2"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="min-w-0 flex-1 flex items-center gap-2 flex-wrap">
                    <span class="text-xs font-semibold text-slate-900 dark:text-slate-100">{{ item.testName }}</span>
                    <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 uppercase">
                      {{ item.category.replace('_', ' ') }}
                    </span>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="text-xs font-mono font-semibold text-indigo-700 dark:text-indigo-400">
                      ₹{{ Number(item.billingAmount || 0).toFixed(2) }}
                    </span>
                    <button
                      type="button"
                      @click="removeOrderTest(idx)"
                      class="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                      title="Remove test"
                    >
                      <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div
                  v-if="item.subTests.length > 0"
                  class="rounded-lg border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/50 dark:bg-indigo-950/20 p-2.5 space-y-1.5"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-semibold text-indigo-900 dark:text-indigo-200">
                      Included Sub-Tests ({{ item.selectedSubTestNames.length }} / {{ item.subTests.length }})
                    </span>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        @click="item.selectedSubTestNames = item.subTests.map((s: any) => s.name)"
                        class="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Select All
                      </button>
                      <span class="text-slate-300 dark:text-slate-600">|</span>
                      <button
                        type="button"
                        @click="item.selectedSubTestNames = []"
                        class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
                      >
                        Deselect All
                      </button>
                    </div>
                  </div>
                  <div class="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1 pr-1">
                    <label
                      v-for="sub in item.subTests"
                      :key="sub.id"
                      class="flex items-start gap-1.5 rounded border border-white/80 dark:border-slate-700/60 bg-white/80 dark:bg-slate-900/60 px-2 py-1 text-[11px] cursor-pointer"
                    >
                      <input
                        v-model="item.selectedSubTestNames"
                        type="checkbox"
                        :value="sub.name"
                        class="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span class="min-w-0 flex-1 truncate text-slate-800 dark:text-slate-200">{{ sub.name }}</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-else
              class="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-400"
            >
              Select one or more tests from the dropdown above to add them to this order.
            </div>
          </div>

          <!-- Single-test editor when editing an existing lab investigation -->
          <template v-else>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Test / Scan Name *
              </label>
              <select
                v-model="labOrderForm.testName"
                @change="onLabTestSelected"
                required
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-indigo-500"
              >
                <option value="" disabled>-- Select Test / Scan --</option>
                <option v-for="lt in labTestsCatalog" :key="lt.id" :value="lt.name">
                  {{ lt.name }}{{ lt.subTests?.length ? ` (${lt.subTests.length} sub-tests)` : '' }}
                </option>
              </select>
            </div>

            <div
              v-if="selectedCatalogSubTests.length > 0"
              class="rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/50 dark:bg-indigo-950/20 p-3 space-y-2"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                  Included Sub-Tests ({{ selectedOrderSubTestNames.length }} / {{ selectedCatalogSubTests.length }})
                </span>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    @click="selectAllOrderSubTests"
                    class="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Select All
                  </button>
                  <span class="text-slate-300 dark:text-slate-600">|</span>
                  <button
                    type="button"
                    @click="deselectAllOrderSubTests"
                    class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:underline"
                  >
                    Deselect All
                  </button>
                </div>
              </div>
              <div class="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                <label
                  v-for="sub in selectedCatalogSubTests"
                  :key="sub.id"
                  class="flex items-start gap-2 rounded-lg border border-white/80 dark:border-slate-700/60 bg-white/80 dark:bg-slate-900/60 px-2.5 py-1.5 text-xs cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-700"
                >
                  <input
                    v-model="selectedOrderSubTestNames"
                    type="checkbox"
                    :value="sub.name"
                    class="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span class="min-w-0 flex-1">
                    <span class="block font-medium text-slate-800 dark:text-slate-200 truncate">{{ sub.name }}</span>
                    <span v-if="sub.unit || sub.referenceRange" class="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {{ [sub.unit, sub.referenceRange].filter(Boolean).join(' • ') }}
                    </span>
                  </span>
                </label>
              </div>
            </div>
          </template>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Clinical Indication / Doctor Notes
            </label>
            <textarea
              v-model="labOrderForm.clinicalNotes"
              rows="2"
              placeholder="e.g. Check for inflammatory markers and ESR prior to Kizhi therapy"
              class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs"
            ></textarea>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <UButton type="button" @click="showLabOrderModal = false" color="gray" variant="soft" class="text-xs">
              Cancel
            </UButton>
            <UButton type="submit" :loading="submittingLabOrder" color="indigo" class="text-xs font-bold">
              {{ editingLabOrderId ? 'Save Changes' : (selectedOrderTests.length > 1 ? `Place Lab Order (${selectedOrderTests.length} Tests)` : 'Place Lab Order') }}
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- 4. Update Lab Investigation & Doctor Review Modal -->
    <UModal v-model="showLabUpdateModal">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <div>
            <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100">
              Update Investigation & Review
            </h3>
            <p class="text-xs text-slate-500">
              {{ selectedLab?.testName }}
            </p>
          </div>
          <button @click="showLabUpdateModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitLabUpdate" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Report Document / File
            </label>
            <div
              v-if="labUpdateForm.reportUrl && labUpdateForm.reportUrl.startsWith('data:')"
              class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            >
              <div class="flex items-center gap-2 min-w-0">
                <UIcon
                  :name="isImageReport(labUpdateForm.reportUrl, labUpdateForm.reportFileName) ? 'i-heroicons-photo' : 'i-heroicons-document-text'"
                  class="w-4 h-4 text-indigo-600 flex-shrink-0"
                />
                <span class="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {{ labUpdateForm.reportFileName || 'Uploaded Report File' }}
                </span>
              </div>
              <button
                type="button"
                @click="clearLabUpdateFile"
                class="text-rose-500 hover:text-rose-700 font-semibold text-[11px] flex-shrink-0 cursor-pointer"
              >
                Remove
              </button>
            </div>
            <input
              v-else
              v-model="labUpdateForm.reportUrl"
              type="text"
              placeholder="e.g. https://storage.hospital.in/reports/cbc-102.pdf"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs"
            />
            <div class="mt-2 flex items-center gap-2">
              <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[11px] cursor-pointer transition-colors">
                <UIcon name="i-heroicons-arrow-up-tray" class="w-3.5 h-3.5 text-indigo-600" />
                <span>{{ labUpdateForm.reportUrl ? 'Replace File' : 'Upload PDF / Image' }}</span>
                <input
                  type="file"
                  @change="handleLabFileUpload"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  class="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Treating Doctor Clinical Review Notes
            </label>
            <textarea
              v-model="labUpdateForm.doctorReview"
              rows="3"
              placeholder="e.g. Hb 12.8, ESR mildly elevated at 28 mm/hr. Cleared for therapeutic Kashaya Dhara."
              class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs"
            ></textarea>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <UButton type="button" @click="showLabUpdateModal = false" color="gray" variant="soft" class="text-xs">
              Cancel
            </UButton>
            <UButton type="submit" :loading="submittingLabUpdate" color="indigo" class="text-xs font-bold">
              Save Lab Status
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- 4b. Lab Report Preview Modal (PDF & Image) -->
    <UModal v-model="showReportPreviewModal" :ui="{ width: 'sm:max-w-4xl' }">
      <div class="p-5 space-y-4 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <div class="min-w-0">
            <h3 class="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {{ reportPreview.fileName || 'Lab Report Preview' }}
            </h3>
            <p class="text-xs text-slate-500 truncate">{{ reportPreview.testName }}</p>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0">
            <button
              v-if="reportPreview.type === 'structured'"
              type="button"
              @click="printCurrentCaseLabReport"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <UIcon name="i-heroicons-printer" class="w-4 h-4" />
              <span>Print Report</span>
            </button>
            <a
              v-if="reportPreview.rawUrl"
              :href="reportPreview.rawUrl"
              :download="reportPreview.fileName || 'lab-report'"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-xs font-semibold transition-colors"
            >
              <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" />
              <span>Download</span>
            </a>
            <button @click="closeReportPreview" class="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>
        </div>

        <div class="bg-slate-50 dark:bg-slate-900 rounded-2xl p-4 min-h-[240px]">
          <div v-if="reportPreview.type === 'structured'" class="space-y-4">
            <template v-if="parseLabReport(reportPreview.clinicalNotes)">
              <div class="overflow-x-auto bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <table class="w-full text-left text-xs">
                  <thead>
                    <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-[11px] uppercase text-slate-500 font-semibold">
                      <th class="py-2.5 px-3.5">Parameter</th>
                      <th class="py-2.5 px-3.5">Result</th>
                      <th class="py-2.5 px-3.5">Reference Range</th>
                      <th class="py-2.5 px-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
                    <tr v-for="(row, rIdx) in parseLabReport(reportPreview.clinicalNotes)!.rows" :key="rIdx">
                      <td class="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-slate-100">{{ row.parameter }}</td>
                      <td class="py-2.5 px-3.5 font-mono font-bold text-slate-900 dark:text-white">{{ row.value }} {{ row.unit || '' }}</td>
                      <td class="py-2.5 px-3.5 text-slate-500">{{ row.referenceRange || '—' }}</td>
                      <td class="py-2.5 px-3.5">
                        <span
                          v-if="row.flag"
                          :class="[
                            'px-2 py-0.5 rounded-full text-[10px] font-bold',
                            String(row.flag).toLowerCase() === 'normal'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
                          ]"
                        >
                          {{ row.flag }}
                        </span>
                        <span v-else class="text-slate-400">—</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-if="parseLabReport(reportPreview.clinicalNotes)!.impression" class="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                <span class="font-semibold text-slate-500 uppercase text-[10px] block mb-0.5">Lab Impression</span>
                <p class="text-slate-800 dark:text-slate-200">{{ parseLabReport(reportPreview.clinicalNotes)!.impression }}</p>
              </div>
            </template>
            <div v-else-if="reportPreview.clinicalNotes" class="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs whitespace-pre-line font-mono text-slate-800 dark:text-slate-200">
              {{ reportPreview.clinicalNotes }}
            </div>
            <div v-else class="text-center py-8 text-xs text-slate-400">
              No result values recorded yet.
            </div>
            <div v-if="reportPreview.doctorReview" class="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-xs">
              <span class="font-semibold text-indigo-700 dark:text-indigo-300 block mb-0.5">Doctor Review</span>
              <p class="text-slate-700 dark:text-slate-200">{{ reportPreview.doctorReview }}</p>
            </div>
          </div>
          <div v-else-if="reportPreview.type === 'image'" class="flex items-center justify-center">
            <img
              :src="reportPreview.displayUrl"
              :alt="reportPreview.fileName || 'Lab report image'"
              class="max-h-[72vh] w-auto rounded-xl object-contain"
            />
          </div>
          <iframe
            v-else-if="reportPreview.type === 'pdf'"
            :src="reportPreview.displayUrl"
            class="w-full h-[72vh] rounded-xl border border-slate-200 dark:border-slate-700 bg-white"
          ></iframe>
          <div v-else class="text-center py-10 space-y-3">
            <UIcon name="i-heroicons-document-text" class="w-10 h-10 text-slate-400 mx-auto" />
            <p class="text-xs text-slate-500">Preview not available for this file format.</p>
            <a
              v-if="reportPreview.rawUrl"
              :href="reportPreview.rawUrl"
              target="_blank"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              Open Document
            </a>
          </div>
        </div>
      </div>
    </UModal>

    <!-- 5. Prescribe & Dispense Medicine Modal -->
    <UModal v-model="showPrescriptionModal" :ui="{ width: 'sm:max-w-3xl' }">
      <div class="p-6 space-y-5 bg-white dark:bg-slate-800 rounded-3xl">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UIcon name="i-heroicons-building-storefront" class="w-5 h-5 text-emerald-600" />
            <span>Dispense Medicine at Pharmacy</span>
          </h3>
          <button @click="showPrescriptionModal = false" class="text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitPrescription" class="space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Medicines ({{ prescriptionForm.items.length }})
            </span>
            <button
              type="button"
              @click="addPrescriptionItem"
              class="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 transition"
            >
              + Add Medicine
            </button>
          </div>

          <div class="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
            <div
              v-for="(item, idx) in prescriptionForm.items"
              :key="idx"
              class="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 space-y-2.5"
            >
              <div class="grid grid-cols-12 gap-2.5 items-end">
                <div class="col-span-12 sm:col-span-6">
                  <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Medicine / Product *
                  </label>
                  <select
                    v-model="item.productId"
                    required
                    @change="onPrescriptionProductChange(item)"
                    class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="" disabled>Select medicine from catalog</option>
                    <option v-for="prod in availableProducts" :key="prod.id" :value="prod.id">
                      {{ prod.name }} (SKU: {{ prod.sku }}) — ₹{{ prod.price }} / {{ prod.unit || 'pcs' }}
                    </option>
                  </select>
                </div>

                <div class="col-span-5 sm:col-span-2">
                  <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Quantity *
                  </label>
                  <input
                    v-model.number="item.quantity"
                    type="number"
                    min="1"
                    required
                    class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-mono font-bold text-center"
                  />
                </div>

                <div class="col-span-5 sm:col-span-3">
                  <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Unit *
                  </label>
                  <select
                    v-model="item.unit"
                    class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs"
                  >
                    <option value="pcs">pcs</option>
                    <option value="ml">ml</option>
                    <option value="strip">strip</option>
                    <option value="tab">tab</option>
                    <option value="bottle">bottle</option>
                    <option value="pack">pack</option>
                    <option value="box">box</option>
                    <option value="g">g</option>
                    <option value="kg">kg</option>
                    <option value="sachet">sachet</option>
                  </select>
                </div>

                <div class="col-span-2 sm:col-span-1 flex justify-end">
                  <button
                    v-if="prescriptionForm.items.length > 1"
                    type="button"
                    @click="removePrescriptionItem(idx)"
                    class="p-2 text-rose-500 hover:text-rose-700 text-sm font-bold"
                    title="Remove medicine"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Dosage &amp; Administration Instructions *
                </label>
                <input
                  v-model="item.dosageInstructions"
                  type="text"
                  required
                  placeholder="e.g. 1 tablet twice daily after meals for 14 days"
                  class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs"
                />
              </div>
            </div>
          </div>

          <div class="flex justify-end pt-1">
            <div class="px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-right">
              <div class="text-[10px] uppercase font-semibold text-emerald-700 dark:text-emerald-300">Estimated Total</div>
              <div class="text-base font-bold font-mono text-emerald-800 dark:text-emerald-200">
                ₹{{ prescriptionEstimatedTotal.toLocaleString('en-IN') }}
              </div>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <UButton type="button" @click="showPrescriptionModal = false" color="gray" variant="soft" class="text-xs">
              Cancel
            </UButton>
            <UButton type="submit" :loading="submittingPrescription" color="emerald" class="text-xs font-bold">
              Dispense & Queue at Counter
            </UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Log Call Slide-over Drawer -->
    <InteractionLogCallDrawer
      :is-open="showLogCall"
      :case-id="caseData?.id"
      :recipient-name="caseData?.patient?.name"
      :recipient-phone="caseData?.patient?.mobileNorm"
      @close="showLogCall = false"
      @call-logged="handleCallLogged"
    />

    <CasesRecordBpModal
      v-model="showBpModal"
      :case-id="caseData?.id || null"
      :patient-name="caseData?.patient?.name"
      :default-context="defaultBpContext"
      @saved="fetchCaseDetails"
    />

    <CasesRecordDiagnosisModal
      v-model="showDiagnosisModal"
      :case-id="caseData?.id || null"
      :patient-name="caseData?.patient?.name"
      initial-diagnosis=""
      @saved="fetchCaseDetails"
    />

    <CasesDischargeSummaryModal
      v-model="showDischargeSummaryModal"
      :case-id="caseData?.id || null"
    />

    <!-- Setup IPD/OPD Treatment Plan Modal -->
    <UModal v-model="showSetupPlanModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">
            Setup {{ setupPlanCategory === 'physiotherapy' ? 'Physiotherapy' : 'Therapy' }} Treatment Plan
          </h2>
          <button type="button" @click="showSetupPlanModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {{ setupPlanCategory === 'physiotherapy' ? 'Physiotherapy' : 'Therapy' }} *
            </label>
            <select v-model="setupPlanForm.therapyId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null" disabled>Select service...</option>
              <option v-for="th in therapyCatalogOptions" :key="th.id" :value="th.id">
                {{ th.labelEn }} ({{ th.durationMinutes }}m)
              </option>
            </select>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {{ setupPlanCategory === 'physiotherapy' ? 'Physiotherapist (Optional — can allocate daily)' : 'Therapist *' }}
            </label>
            <select v-model="setupPlanForm.therapistId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option v-if="setupPlanCategory === 'physiotherapy'" :value="null">Unassigned (Physiotherapist allocates daily)</option>
              <option v-else :value="null" disabled>Select therapist...</option>
              <option v-for="t in therapistOptions" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
            <p v-if="setupPlanCategory === 'physiotherapy'" class="text-[11px] text-violet-600 dark:text-violet-400 mt-1">
              Daily time slots will be allocated by the Physiotherapist on the Physiotherapy / Daily Timetable page.
            </p>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Start Date *</label>
              <input v-model="setupPlanForm.startDate" type="date" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Duration (Days / Sessions) *</label>
              <input v-model.number="setupPlanForm.totalSessions" type="number" min="1" max="150" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              <div class="flex gap-1.5 mt-1.5">
                <button v-for="d in [1, 5, 7, 10, 14]" :key="d" type="button" @click="setupPlanForm.totalSessions = d" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-teal-100 text-[11px] font-semibold">
                  {{ d === 1 ? '1d (Single)' : `${d}d` }}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Frequency</label>
            <select v-model="setupPlanForm.frequencyType" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="daily">Daily</option>
              <option value="alternate_days">Alternate Days</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="setupPlanForm.notes" type="text" placeholder="Clinical instructions..." class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="planActionError" class="text-xs font-semibold text-rose-600">{{ planActionError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showSetupPlanModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
          <button type="button" :disabled="submittingPlanAction" @click="submitSetupPlan" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ submittingPlanAction ? 'Saving...' : 'Create Plan' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Increase Days Modal -->
    <UModal v-model="showExtendPlanModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Increase Treatment Days</h2>
          <button type="button" @click="showExtendPlanModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Additional Days / Sessions *</label>
            <input v-model.number="extendPlanForm.additionalSessions" type="number" min="1" max="150" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Reason *</label>
            <input v-model="extendPlanForm.reason" type="text" placeholder="e.g. Patient needs 3 more days of recovery" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>
        <p v-if="planActionError" class="text-xs font-semibold text-rose-600">{{ planActionError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showExtendPlanModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
          <button type="button" :disabled="submittingPlanAction" @click="submitExtendPlan" class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ submittingPlanAction ? 'Saving...' : 'Add Days' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Decrease Days Modal -->
    <UModal v-model="showReducePlanModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Decrease Treatment Days</h2>
          <button type="button" @click="showReducePlanModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Days / Sessions to Remove *</label>
            <input v-model.number="reducePlanForm.removeSessions" type="number" min="1" max="150" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Reason *</label>
            <input v-model="reducePlanForm.reason" type="text" placeholder="e.g. Early discharge / doctor advised stopping" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>
        <p v-if="planActionError" class="text-xs font-semibold text-rose-600">{{ planActionError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showReducePlanModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
          <button type="button" :disabled="submittingPlanAction" @click="submitReducePlan" class="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ submittingPlanAction ? 'Removing...' : 'Remove Days' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Switch Therapy Mid-Course Modal -->
    <UModal v-model="showSwitchTherapyModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Change Therapy Mid-Treatment</h2>
          <button type="button" @click="showSwitchTherapyModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">New Service *</label>
            <select v-model="switchTherapyForm.therapyId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null" disabled>Select new service...</option>
              <option v-for="th in therapyCatalogOptions" :key="th.id" :value="th.id">{{ th.labelEn }}</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Apply To</label>
            <select v-model="switchTherapyForm.applyTo" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="future">This day &amp; all remaining days</option>
              <option value="single">This day only</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Reason *</label>
            <input v-model="switchTherapyForm.reason" type="text" placeholder="e.g. Doctor switched therapy based on response" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>
        <p v-if="planActionError" class="text-xs font-semibold text-rose-600">{{ planActionError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showSwitchTherapyModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
          <button type="button" :disabled="submittingPlanAction" @click="submitSwitchTherapy" class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ submittingPlanAction ? 'Updating...' : 'Update Therapy' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Emergency Therapist Change Modal -->
    <UModal v-model="showEmergencyTherapistModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-rose-700 dark:text-rose-400">Emergency Therapist Change</h2>
          <button type="button" @click="showEmergencyTherapistModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <p class="text-xs text-slate-500">
          Patients normally keep the same therapist throughout treatment. Use this only for emergencies or staff unavailability.
        </p>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Replacement Staff *</label>
            <select v-model="emergencyTherapistForm.therapistId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null" disabled>Select replacement...</option>
              <option v-for="t in therapistOptions" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Scope</label>
            <select v-model="emergencyTherapistForm.applyTo" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="single">This day only (emergency cover)</option>
              <option value="future">All remaining days</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Emergency Reason *</label>
            <input v-model="emergencyTherapistForm.reason" type="text" placeholder="e.g. Primary therapist on emergency leave" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>
        <p v-if="planActionError" class="text-xs font-semibold text-rose-600">{{ planActionError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showEmergencyTherapistModal = false" class="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
          <button type="button" :disabled="submittingPlanAction" @click="submitEmergencyTherapist" class="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold disabled:opacity-50">
            {{ submittingPlanAction ? 'Saving...' : 'Confirm Change' }}
          </button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '~/stores/auth';
import { classifyBloodPressure, formatVitalContext, formatDiagnosisType } from '~/utils/bp-helpers';
import { printProfessionalLabReport } from '~/utils/lab-report-print';
import CasePackagesTab from '~/components/cases/CasePackagesTab.vue';

const route = useRoute();
const isCasesSectionView = computed(() => !route.query.from || route.query.from === 'cases');
const { t } = useI18n();
const authStore = useAuthStore();
const config = useRuntimeConfig();

const caseId = route.params.id as string;
const caseData = ref<any>(null);
const loading = ref(true);

const showLogCall = ref(false);
const showOutcomeModal = ref(false);
const submittingOutcome = ref(false);
const showBpModal = ref(false);
const showDiagnosisModal = ref(false);
const showDischargeSummaryModal = ref(false);
const activeCaseTab = ref<'overview' | 'therapy' | 'physiotherapy' | 'labs' | 'pharmacy' | 'packages' | 'timeline'>('overview');

const caseTherapySessions = computed(() =>
  (caseData.value?.therapySessions || []).filter((s: any) => s.therapy?.category !== 'physiotherapy')
);
const casePhysioSessions = computed(() =>
  (caseData.value?.therapySessions || []).filter((s: any) => s.therapy?.category === 'physiotherapy')
);

const therapyCatalogOptions = ref<any[]>([]);
const therapistOptions = ref<any[]>([]);

const currentCategoryLegacySessions = computed(() =>
  activeCaseTab.value === 'physiotherapy' ? casePhysioSessions.value : caseTherapySessions.value
);

const currentCategorySchedules = computed(() => {
  const isPhysio = activeCaseTab.value === 'physiotherapy';
  return (caseData.value?.schedules || []).filter(
    (s: any) => s.status !== 'cancelled' && (isPhysio ? s.therapy?.category === 'physiotherapy' : s.therapy?.category !== 'physiotherapy')
  );
});

function getScheduleActiveCount(sched: any) {
  return (sched.visits || []).filter((v: any) => v.status !== 'cancelled').length;
}
function getScheduleAttendedCount(sched: any) {
  return (sched.visits || []).filter((v: any) => v.status === 'attended').length;
}
function getScheduleProgressPct(sched: any) {
  const total = getScheduleActiveCount(sched);
  return total > 0 ? Math.round((getScheduleAttendedCount(sched) / total) * 100) : 0;
}
function getFirstPlannedVisit(sched: any) {
  return (sched.visits || []).find((v: any) => v.status === 'planned' || v.status === 'reminded') || null;
}

const showSetupPlanModal = ref(false);
const setupPlanCategory = ref<'therapy' | 'physiotherapy'>('therapy');
const submittingPlanAction = ref(false);
const planActionError = ref('');
const setupPlanForm = ref({
  therapyId: null as number | null,
  therapistId: null as number | null,
  startDate: new Date().toLocaleDateString('en-CA'),
  totalSessions: 7,
  frequencyType: 'daily',
  windowStart: 'TBD',
  windowEnd: 'TBD',
  notes: '',
});

async function loadPlanCatalogAndStaff(category: 'therapy' | 'physiotherapy') {
  const headers: Record<string, string> = authStore.token ? { authorization: `Bearer ${authStore.token}` } : {};
  const [catalogRes, therapistsRes] = await Promise.all([
    $fetch<any>(`${config.public.apiBase}/therapy/catalog?category=${category}`, { headers, credentials: 'include' }),
    $fetch<any>(`${config.public.apiBase}/therapists?category=${category}&activeOnly=true`, { headers, credentials: 'include' }),
  ]);
  therapyCatalogOptions.value = catalogRes?.data || [];
  therapistOptions.value = therapistsRes?.data || [];
}

async function openSetupPlanModal(category: 'therapy' | 'physiotherapy') {
  setupPlanCategory.value = category;
  planActionError.value = '';
  setupPlanForm.value = {
    therapyId: null,
    therapistId: null,
    startDate: new Date().toLocaleDateString('en-CA'),
    totalSessions: 7,
    frequencyType: 'daily',
    windowStart: 'TBD',
    windowEnd: 'TBD',
    notes: '',
  };
  showSetupPlanModal.value = true;
  await loadPlanCatalogAndStaff(category);
}

async function submitSetupPlan() {
  if (!setupPlanForm.value.therapyId || (setupPlanCategory.value !== 'physiotherapy' && !setupPlanForm.value.therapistId)) {
    planActionError.value =
      setupPlanCategory.value === 'physiotherapy'
        ? 'Please select a physiotherapy service.'
        : 'Please select both a service and a dedicated therapist.';
    return;
  }
  submittingPlanAction.value = true;
  planActionError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/cases/${caseData.value.id}/schedules`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        setting: caseData.value.careType === 'in_patient' ? 'inpatient' : 'opd',
        therapyId: setupPlanForm.value.therapyId,
        therapistId: setupPlanForm.value.therapistId,
        startDate: setupPlanForm.value.startDate,
        totalSessions: Number(setupPlanForm.value.totalSessions || 7),
        frequencyType: setupPlanForm.value.frequencyType,
        windowStart: setupPlanForm.value.windowStart,
        windowEnd: setupPlanForm.value.windowEnd,
        notes: setupPlanForm.value.notes || undefined,
      },
    });
    showSetupPlanModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    planActionError.value = err?.data?.error?.message || 'Failed to create treatment plan.';
  } finally {
    submittingPlanAction.value = false;
  }
}

const activePlanSchedule = ref<any>(null);
const activePlanVisit = ref<any>(null);

const showExtendPlanModal = ref(false);
const extendPlanForm = ref({ additionalSessions: 2, reason: '' });
function openExtendPlanModal(sched: any) {
  activePlanSchedule.value = sched;
  planActionError.value = '';
  extendPlanForm.value = { additionalSessions: 2, reason: '' };
  showExtendPlanModal.value = true;
}
async function submitExtendPlan() {
  if (!extendPlanForm.value.reason.trim()) {
    planActionError.value = 'Reason is required.';
    return;
  }
  submittingPlanAction.value = true;
  planActionError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/schedules/${activePlanSchedule.value.id}/extend`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        additionalSessions: Number(extendPlanForm.value.additionalSessions || 1),
        reason: extendPlanForm.value.reason.trim(),
      },
    });
    showExtendPlanModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    planActionError.value = err?.data?.error?.message || 'Failed to extend plan.';
  } finally {
    submittingPlanAction.value = false;
  }
}

const showReducePlanModal = ref(false);
const reducePlanForm = ref({ removeSessions: 1, reason: '' });
async function deleteTherapyPlan(sched: any) {
  const label = sched.therapy?.labelEn || 'this therapy plan';
  if (!confirm(`Delete "${label}" and all its scheduled sessions?`)) return;
  try {
    await $fetch(`${config.public.apiBase}/schedules/${sched.id}`, {
      method: 'DELETE',
      headers: authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {},
      credentials: 'include',
    });
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to delete therapy plan');
  }
}

function openReducePlanModal(sched: any) {
  activePlanSchedule.value = sched;
  planActionError.value = '';
  reducePlanForm.value = { removeSessions: 1, reason: '' };
  showReducePlanModal.value = true;
}
async function submitReducePlan() {
  if (!reducePlanForm.value.reason.trim()) {
    planActionError.value = 'Reason is required.';
    return;
  }
  submittingPlanAction.value = true;
  planActionError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/schedules/${activePlanSchedule.value.id}/reduce`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        removeSessions: Number(reducePlanForm.value.removeSessions || 1),
        reason: reducePlanForm.value.reason.trim(),
      },
    });
    showReducePlanModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    planActionError.value = err?.data?.error?.message || 'Failed to reduce plan.';
  } finally {
    submittingPlanAction.value = false;
  }
}

const showSwitchTherapyModal = ref(false);
const switchTherapyForm = ref({ therapyId: null as number | null, applyTo: 'future' as 'single' | 'future', reason: '' });
async function openSwitchTherapyModal(visit: any, sched: any) {
  activePlanVisit.value = visit;
  activePlanSchedule.value = sched;
  planActionError.value = '';
  switchTherapyForm.value = { therapyId: visit.therapyId || sched.therapyId, applyTo: 'future', reason: '' };
  showSwitchTherapyModal.value = true;
  const cat = sched.therapy?.category === 'physiotherapy' ? 'physiotherapy' : 'therapy';
  await loadPlanCatalogAndStaff(cat);
}
async function submitSwitchTherapy() {
  if (!switchTherapyForm.value.therapyId || !switchTherapyForm.value.reason.trim()) {
    planActionError.value = 'Service and reason are required.';
    return;
  }
  submittingPlanAction.value = true;
  planActionError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/visits/${activePlanVisit.value.id}/switch-therapy`, {
      method: 'PATCH',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: switchTherapyForm.value,
    });
    showSwitchTherapyModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    planActionError.value = err?.data?.error?.message || 'Failed to switch therapy.';
  } finally {
    submittingPlanAction.value = false;
  }
}

const showEmergencyTherapistModal = ref(false);
const emergencyTherapistForm = ref({ therapistId: null as number | null, applyTo: 'single' as 'single' | 'future', reason: '' });
async function openEmergencyTherapistModal(sched: any, visit: any, defaultApplyTo: 'single' | 'future') {
  activePlanSchedule.value = sched;
  activePlanVisit.value = visit;
  planActionError.value = '';
  emergencyTherapistForm.value = { therapistId: null, applyTo: defaultApplyTo, reason: '' };
  showEmergencyTherapistModal.value = true;
  const cat = sched.therapy?.category === 'physiotherapy' ? 'physiotherapy' : 'therapy';
  await loadPlanCatalogAndStaff(cat);
}
async function submitEmergencyTherapist() {
  if (!emergencyTherapistForm.value.therapistId || !emergencyTherapistForm.value.reason.trim()) {
    planActionError.value = 'Replacement staff and emergency reason are required.';
    return;
  }
  submittingPlanAction.value = true;
  planActionError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/visits/${activePlanVisit.value.id}/assign-therapist`, {
      method: 'PATCH',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: emergencyTherapistForm.value,
    });
    showEmergencyTherapistModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    planActionError.value = err?.data?.error?.message || 'Failed to change therapist.';
  } finally {
    submittingPlanAction.value = false;
  }
}

const showAdvanceModal = ref(false);
const submittingAdvance = ref(false);
const declineReasons = ref<any[]>([]);

const showTreatmentModal = ref(false);
const submittingTreatment = ref(false);
const localToday = () => new Date().toLocaleDateString('en-CA');

const treatmentForm = ref({
  treatmentCompletedAt: '',
  dischargeDate: localToday(),
  notes: '',
  generateSummary: true,
});

const showCloseModal = ref(false);
const submittingClose = ref(false);
const closeForm = ref({
  closureCodeId: '',
  note: '',
});
const closureCodes = ref<any[]>([]);

const showAftercareCallModal = ref(false);
const submittingAftercareCall = ref(false);
const aftercareForm = ref({
  generalCondition: 'better' as 'better' | 'same' | 'worse',
  medicinesTaken: 'full' as 'full' | 'partial' | 'stopped',
  complications: false,
  escalateToDoctor: false,
  escalationReason: '',
  feedbackScore: 9,
  reviewVisitBooked: false,
  reviewDate: localToday(),
  closeCase: false,
  closureCodeId: '',
  notes: '',
});

const advanceForm = ref({
  stage: 'counseling_estimate',
  expectedAdmissionDate: localToday(),
  notStartedReasonId: null as string | null,
  note: '',
});

const outcomeForm = ref({
  careType: 'consultation_only' as 'consultation_only' | 'opd_course' | 'in_patient' | 'procedure',
  diagnosis: '',
  diagnosisType: 'provisional' as 'provisional' | 'working' | 'final',
  systolic: undefined as number | undefined,
  diastolic: undefined as number | undefined,
  pulse: undefined as number | undefined,
  planNote: '',
});

const casePrescriptions = ref<any[]>([]);
const staffList = ref<any[]>([]);

const specialistDoctors = computed(() => {
  const allDocs = staffList.value.filter(
    (u: any) => u.role?.code === 'doctor' || u.roleCode === 'doctor' || u.dutyDoctor || (u.role?.name || '').toLowerCase().includes('doctor')
  );
  const specs = allDocs.filter((d: any) => d.doctorTier === 'specialist');
  return specs.length > 0 ? specs : (allDocs.length > 0 ? allDocs : staffList.value);
});

const showReferSpecialistModal = ref(false);
const submittingReferSpecialist = ref(false);
const referSpecialistError = ref('');
const referSpecialistForm = ref({
  specialistDoctorId: null as number | null,
  diagnosis: '',
  notes: '',
});

function openReferSpecialistModal() {
  referSpecialistForm.value = {
    specialistDoctorId: specialistDoctors.value[0]?.id ?? null,
    diagnosis: caseData.value?.diagnosis || '',
    notes: '',
  };
  referSpecialistError.value = '';
  showReferSpecialistModal.value = true;
}

async function submitReferSpecialist() {
  if (!caseData.value || !referSpecialistForm.value.specialistDoctorId) return;
  submittingReferSpecialist.value = true;
  referSpecialistError.value = '';
  try {
    await $fetch(`${config.public.apiBase}/cases/${caseData.value.id}/refer-specialist`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        specialistDoctorId: referSpecialistForm.value.specialistDoctorId,
        diagnosis: referSpecialistForm.value.diagnosis.trim() || null,
        notes: referSpecialistForm.value.notes.trim() || null,
      },
    });
    showReferSpecialistModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    referSpecialistError.value = err?.data?.error?.message || 'Failed to refer to specialist';
  } finally {
    submittingReferSpecialist.value = false;
  }
}
const missedReasons = ref<any[]>([]);
const availableProducts = ref<any[]>([]);

const showAttendanceModal = ref(false);
const submittingAttendance = ref(false);
const selectedVisit = ref<any>(null);
const attendanceForm = ref({
  therapistId: '' as string | number,
  therapistRating: 5,
  note: '',
});

const showMissedModal = ref(false);
const submittingMissed = ref(false);
const missedForm = ref({
  missedReasonId: '' as string | number,
  note: '',
});

const showLabOrderModal = ref(false);
const submittingLabOrder = ref(false);
const labTestsCatalog = ref<any[]>([]);
const labOrderForm = ref({
  testName: '',
  category: 'blood_test',
  provider: 'in_house',
  billingAmount: 0,
  sacCode: '999312',
  gstRate: 0,
  clinicalNotes: '',
  paymentStatus: 'pending',
});

const showLabUpdateModal = ref(false);
const submittingLabUpdate = ref(false);
const selectedLab = ref<any>(null);
const labUpdateForm = ref({
  status: 'report_uploaded',
  reportUrl: '',
  reportFileName: '',
  doctorReview: '',
});

const showReportPreviewModal = ref(false);
const reportPreview = ref({
  testName: '',
  fileName: '',
  rawUrl: '',
  displayUrl: '',
  type: 'other' as 'image' | 'pdf' | 'structured' | 'other',
  isBlob: false,
  clinicalNotes: '',
  doctorReview: '',
});

const showPrescriptionModal = ref(false);
const submittingPrescription = ref(false);
const prescriptionForm = ref({
  items: [
    {
      productId: '' as string | number,
      quantity: 1,
      unit: 'pcs',
      dosageInstructions: '1 tablet twice daily after meals',
    },
  ],
  paymentMethod: 'upi' as 'cash' | 'upi' | 'card',
  paymentStatus: 'pending' as 'pending' | 'paid',
  customerNotes: '',
});

const prescriptionEstimatedTotal = computed(() => {
  return prescriptionForm.value.items.reduce((sum, item) => {
    const prod = availableProducts.value.find((p: any) => p.id === Number(item.productId));
    const price = prod ? Number(prod.price || 0) : 0;
    return sum + price * Math.max(1, Number(item.quantity || 1));
  }, 0);
});

const activeSchedule = computed(() => {
  if (caseData.value?.schedules && caseData.value.schedules.length > 0) {
    return caseData.value.schedules[0];
  }
  return null;
});

const totalVisitsCount = computed(() => activeSchedule.value?.visits?.length || 0);
const attendedVisitsCount = computed(() => (activeSchedule.value?.visits || []).filter((v: any) => v.status === 'attended').length);
const progressPercentage = computed(() => totalVisitsCount.value > 0 ? Math.round((attendedVisitsCount.value / totalVisitsCount.value) * 100) : 0);
const totalLabBilling = computed(() => (caseData.value?.labInvestigations || []).reduce((acc: number, item: any) => acc + Number(item.billingAmount || 0), 0));

function formatVisitDate(dateStr?: string | Date | null) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const userRoleCode = computed(() => {
  const u = authStore.user as any;
  if (!u) return '';
  if (typeof u.role === 'object' && u.role?.code) return u.role.code;
  return u.roleCode || String(u.role || '');
});

const canRecordOutcome = computed(() => {
  const role = userRoleCode.value;
  return (
    role === 'doctor' ||
    role === 'owner' ||
    role === 'admin' ||
    role === 'telecaller_manager' ||
    role === 'center_head' ||
    role === 'admission_specialist'
  );
});

const canEditDiagnosis = computed(() =>
  ['doctor', 'owner', 'admin', 'center_head'].includes(userRoleCode.value)
);

const canRecordBp = computed(() =>
  ['doctor', 'owner', 'admin', 'center_head', 'treatment_followup_executive', 'aftercare_executive', 'admission_specialist', 'front_office'].includes(userRoleCode.value) ||
  authStore.hasPermission('case.edit')
);

const latestVital = computed(() =>
  caseData.value?.vitals && caseData.value.vitals.length > 0 ? caseData.value.vitals[0] : null
);

const defaultBpContext = computed(() => {
  const ct = caseData.value?.careType;
  if (ct === 'in_patient') return 'inpatient_round';
  if (ct === 'opd_course') return 'periodic_visit';
  return 'consultation';
});

const outcomeBpPreview = computed(() => {
  if (
    typeof outcomeForm.value.systolic === 'number' &&
    typeof outcomeForm.value.diastolic === 'number' &&
    outcomeForm.value.systolic > 0 &&
    outcomeForm.value.diastolic > 0
  ) {
    return classifyBloodPressure(outcomeForm.value.systolic, outcomeForm.value.diastolic);
  }
  return null;
});

const canManageTasks = computed(() => authStore.hasPermission('task.manage'));

const canMarkTreatmentCompleted = computed(() => {
  if (!caseData.value) return false;
  const stage = caseData.value.stage;
  return stage === 'in_treatment' || stage === 'plan_accepted' || stage === 'plan_given';
});

const canCloseCase = computed(() => {
  if (!caseData.value) return false;
  return caseData.value.stage !== 'completed' && caseData.value.stage !== 'not_started';
});

const openTasks = computed(() => {
  return (caseData.value?.tasks || []).filter((t: any) => t.status === 'open');
});

const stagesList = computed(() => {
  const c = caseData.value;
  if (!c) return [];

  // Before consultation outcome is decided, or for Consultation-Only cases,
  // only show the 2-step Consultation journey (no IPD steps).
  if (c.careType === 'consultation_only' || (c.stage === 'visited' && !c.careType && !c.advisedAdmission)) {
    return [
      { key: 'visited', label: 'Checked In / Visited' },
      { key: 'completed', label: c.careType === 'consultation_only' ? 'Consultation Completed' : 'Consultation Outcome' },
    ];
  }

  if (c.careType === 'opd_course') {
    return [
      { key: 'visited', label: 'Checked In / Visited' },
      { key: 'plan_given', label: 'Periodic Treatment Advised' },
      { key: 'counseling_estimate', label: 'Counseling & Estimate' },
      { key: 'plan_accepted', label: 'Plan Accepted' },
      { key: 'in_treatment', label: 'In Periodic Treatment' },
      { key: 'aftercare_follow_up', label: 'After Care Follow-up' },
      { key: 'completed', label: 'Completed' },
    ];
  }

  return [
    { key: 'visited', label: 'Checked In / Visited' },
    { key: 'plan_given', label: 'IPD Advised' },
    { key: 'counseling_estimate', label: 'IPD Counseling & Estimate' },
    { key: 'plan_accepted', label: 'Plan Accepted / Deposit' },
    { key: 'in_treatment', label: 'Admitted to IPD' },
    { key: 'aftercare_follow_up', label: 'Discharged / After Care' },
    { key: 'completed', label: 'Completed' },
  ];
});

const currentStageLabel = computed(() => {
  const stage = caseData.value?.stage;
  if (!stage) return '—';
  return stagesList.value.find((s) => s.key === stage)?.label || stage;
});

function getStepOrder(stage: string): number {
  const map: Record<string, number> = {
    visited: 1,
    plan_given: 2,
    counseling_estimate: 3,
    plan_accepted: 4,
    in_treatment: 5,
    aftercare_follow_up: 6,
    completed: 7,
  };
  return map[stage] || 0;
}

function isStepCompleted(stageKey: string): boolean {
  if (!caseData.value) return false;
  return getStepOrder(caseData.value.stage) > getStepOrder(stageKey);
}

function getStepClass(stageKey: string): string {
  if (!caseData.value) return 'bg-slate-200 text-slate-600';
  const currentOrder = getStepOrder(caseData.value.stage);
  const thisOrder = getStepOrder(stageKey);

  if (thisOrder < currentOrder) {
    return 'bg-emerald-500 text-white';
  } else if (thisOrder === currentOrder) {
    return 'bg-teal-600 text-white ring-4 ring-teal-100 dark:ring-teal-950';
  } else {
    return 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700';
  }
}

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

function formatDoctorDisplay(doc?: any) {
  if (!doc) return '';
  const name = (doc.name || '').trim();
  if (name.startsWith('Dr.') || name.startsWith('Dr ')) return name;
  const roleCode = (doc.role?.code || '').toLowerCase();
  const roleName = (doc.role?.name || '').toLowerCase();
  const isDoc = roleCode === 'doctor' || roleName.includes('doctor');
  return isDoc ? `Dr. ${name}` : name;
}

function formatStage(stage: string) {
  return t(`cases.stages.${stage}`, stage);
}

function formatCareType(careType: string) {
  return t(`cases.${careType}`, careType);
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

function openAdvanceModal() {
  if (!caseData.value) return;
  const cur = caseData.value.stage;
  let nextStage = 'counseling_estimate';
  if (cur === 'plan_given') nextStage = 'counseling_estimate';
  else if (cur === 'counseling_estimate') nextStage = 'plan_accepted';
  else if (cur === 'plan_accepted') nextStage = 'in_treatment';
  else nextStage = cur;

  advanceForm.value = {
    stage: nextStage,
    expectedAdmissionDate: caseData.value.expectedAdmissionDate ? new Date(caseData.value.expectedAdmissionDate).toLocaleDateString('en-CA') : localToday(),
    notStartedReasonId: caseData.value.notStartedReasonId || null,
    note: '',
  };
  showAdvanceModal.value = true;
}

async function fetchDeclineReasons() {
  try {
    const token = authStore.token || authStore.accessToken || (typeof window !== 'undefined' ? localStorage.getItem('hospital_crm_token') : null);
    const res = await $fetch<any>(`${config.public.apiBase}/picklists/decline-reasons`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    declineReasons.value = res.data || res || [];
  } catch (err) {
    console.error('Failed to fetch decline reasons:', err);
  }
}

async function submitAdvanceStage() {
  submittingAdvance.value = true;
  try {
    const payload: any = {
      stage: advanceForm.value.stage,
      note: advanceForm.value.note || undefined,
    };

    if (advanceForm.value.stage === 'plan_accepted') {
      if (advanceForm.value.expectedAdmissionDate) {
        payload.expectedAdmissionDate = new Date(advanceForm.value.expectedAdmissionDate).toISOString();
      }
    } else if (advanceForm.value.stage === 'not_started') {
      payload.notStartedReasonId = advanceForm.value.notStartedReasonId;
    }

    await $fetch(`${config.public.apiBase}/cases/${caseId}/advance-stage`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: payload,
    });

    showAdvanceModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to advance case stage');
  } finally {
    submittingAdvance.value = false;
  }
}

async function fetchCaseDetails() {
  loading.value = true;
  try {
    const res = await $fetch<any>(`${config.public.apiBase}/cases/${caseId}`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    caseData.value = res;
    if (res) {
      outcomeForm.value.careType = res.careType || 'consultation_only';
    }
  } catch (err) {
    console.error('Failed to fetch case:', err);
  } finally {
    loading.value = false;
  }
}

const editingMeetingLink = ref(false);
const meetingLinkInput = ref('');
const savingMeetingLink = ref(false);

function openMeetingLinkEditor() {
  meetingLinkInput.value = caseData.value?.meetingLink || '';
  editingMeetingLink.value = true;
}

async function saveMeetingLink() {
  savingMeetingLink.value = true;
  try {
    await $fetch(`${config.public.apiBase}/cases/${caseId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(authStore.token ? { authorization: `Bearer ${authStore.token}` } : {}),
      },
      credentials: 'include',
      body: JSON.stringify({
        meetingLink: meetingLinkInput.value.trim() || null,
      }),
    });
    editingMeetingLink.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to update meeting link');
  } finally {
    savingMeetingLink.value = false;
  }
}

async function completeTaskItem(task: any) {
  try {
    await $fetch(`${config.public.apiBase}/tasks/${task.id}/complete`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to complete reminder');
  }
}

async function cancelTaskItem(task: any) {
  if (!confirm(`Are you sure you want to cancel the reminder "${task.title}"?`)) return;
  try {
    await $fetch(`${config.public.apiBase}/tasks/${task.id}/cancel`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to cancel reminder');
  }
}

function canDeleteInteraction(item: any) {
  const role = userRoleCode.value;
  if (role === 'owner' || role === 'admin' || role === 'center_head') return true;
  const currentUserId = (authStore.user as any)?.id;
  return item.userId === currentUserId;
}

async function deleteInteraction(id: number) {
  if (!confirm('Are you sure you want to remove this activity log entry?')) return;
  try {
    await $fetch(`${config.public.apiBase}/interactions/${id}`, {
      method: 'DELETE',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to delete activity entry');
  }
}

async function submitOutcome() {
  submittingOutcome.value = true;
  try {
    const payload = {
      careType: outcomeForm.value.careType,
      departmentId: caseData.value.departmentId,
      diagnosis: outcomeForm.value.diagnosis.trim() || null,
      diagnosisType: outcomeForm.value.diagnosisType,
      planNote: outcomeForm.value.planNote,
    };

    await $fetch(`${config.public.apiBase}/cases/${caseId}/consultation-outcome`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: payload,
    });

    showOutcomeModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to record consultation outcome');
  } finally {
    submittingOutcome.value = false;
  }
}

function handleCallLogged() {
  showLogCall.value = false;
  fetchCaseDetails();
}

function openTreatmentModal() {
  if (!caseData.value) return;
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  const nowLocal = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  treatmentForm.value = {
    treatmentCompletedAt: nowLocal,
    dischargeDate: new Date().toISOString().split('T')[0],
    notes: '',
    generateSummary: true,
  };
  showTreatmentModal.value = true;
}

async function submitTreatmentCompleted() {
  submittingTreatment.value = true;
  const shouldOpenSummary = caseData.value?.careType === 'in_patient' && treatmentForm.value.generateSummary;
  try {
    const payload: any = {
      treatmentCompletedAt: new Date(treatmentForm.value.treatmentCompletedAt).toISOString(),
      dischargeDate: treatmentForm.value.dischargeDate ? new Date(treatmentForm.value.dischargeDate).toISOString() : undefined,
      note: treatmentForm.value.notes || undefined,
      dischargeSummary: treatmentForm.value.notes || undefined,
    };

    await $fetch(`${config.public.apiBase}/cases/${caseId}/treatment-completed`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: payload,
    });

    showTreatmentModal.value = false;
    await fetchCaseDetails();
    if (shouldOpenSummary) {
      showDischargeSummaryModal.value = true;
    }
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to mark treatment completed');
  } finally {
    submittingTreatment.value = false;
  }
}

function openCloseModal() {
  closeForm.value = {
    closureCodeId: closureCodes.value[0]?.id || '',
    note: '',
  };
  showCloseModal.value = true;
}

async function submitCloseCase() {
  if (!closeForm.value.closureCodeId) return;
  submittingClose.value = true;
  try {
    await $fetch(`${config.public.apiBase}/cases/${caseId}/close`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        closureCodeId: closeForm.value.closureCodeId,
        note: closeForm.value.note || undefined,
      },
    });

    showCloseModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to close case');
  } finally {
    submittingClose.value = false;
  }
}

function openAftercareCallModal() {
  aftercareForm.value = {
    generalCondition: 'better',
    medicinesTaken: 'full',
    complications: false,
    escalateToDoctor: false,
    escalationReason: '',
    feedbackScore: 9,
    reviewVisitBooked: false,
    reviewDate: localToday(),
    closeCase: false,
    closureCodeId: closureCodes.value[0]?.id || '',
    notes: '',
  };
  showAftercareCallModal.value = true;
}

async function submitAftercareCall() {
  submittingAftercareCall.value = true;
  try {
    const payload: any = {
      caseId: Number(caseId),
      generalCondition: aftercareForm.value.generalCondition,
      medicinesTaken: aftercareForm.value.medicinesTaken,
      complications: aftercareForm.value.complications,
      escalateToDoctor: aftercareForm.value.escalateToDoctor || aftercareForm.value.generalCondition === 'worse' || aftercareForm.value.complications,
      escalationReason: aftercareForm.value.escalationReason || undefined,
      feedbackScore: aftercareForm.value.feedbackScore,
      reviewVisitBooked: aftercareForm.value.reviewVisitBooked,
      reviewDate: aftercareForm.value.reviewDate ? new Date(aftercareForm.value.reviewDate).toISOString() : undefined,
      closeCase: aftercareForm.value.closeCase,
      closureCodeId: aftercareForm.value.closeCase ? aftercareForm.value.closureCodeId : undefined,
      notes: aftercareForm.value.notes || undefined,
    };

    await $fetch(`${config.public.apiBase}/interactions/aftercare-call`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: payload,
    });

    showAftercareCallModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to log aftercare call');
  } finally {
    submittingAftercareCall.value = false;
  }
}

async function fetchClosureCodes() {
  try {
    const res = await $fetch<any>(`${config.public.apiBase}/picklists/closure-codes`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    closureCodes.value = res.data || res || [];
  } catch (err) {
    console.error('Failed to fetch closure codes:', err);
  }
}

function hasLabReportResults(lab: any): boolean {
  if (lab.reportUrl || ['report_uploaded', 'reviewed'].includes(lab.status)) return true;
  const parsed = parseLabReport(lab.clinicalNotes);
  if (!parsed || !Array.isArray(parsed.rows)) return false;
  return parsed.rows.some((r: any) => String(r?.value || '').trim().length > 0);
}

function parseLabReport(raw: string | null | undefined): { rows: any[]; impression?: string } | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.format === 'lab_report_v1' && Array.isArray(parsed.rows)) {
      return parsed;
    }
  } catch {}
  return null;
}

async function fetchPrescriptions() {
  try {
    const res = await $fetch<any>(`${config.public.apiBase}/cases/${caseId}/prescriptions`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    casePrescriptions.value = res.orders || res.prescriptions || (Array.isArray(res) ? res : []);
  } catch (err) {
    console.error('Failed to load prescriptions:', err);
  }
}

async function fetchStaff() {
  try {
    const res = await $fetch<any>(`${config.public.apiBase}/users/staff`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    staffList.value = res.items || res.staff || res.users || res || [];
  } catch (err) {
    console.error('Failed to load staff list:', err);
  }
}

async function fetchMissedReasons() {
  try {
    const res = await $fetch<any>(`${config.public.apiBase}/treatment/missed-reasons?active=true`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    missedReasons.value = res.missedReasons || res || [];
  } catch (err) {
    console.error('Failed to load missed reasons:', err);
  }
}

async function fetchProducts() {
  try {
    const res = await $fetch<any>(`${config.public.apiBase}/products?pageSize=1000`, {
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    availableProducts.value = res.products || res || [];
  } catch (err) {
    console.error('Failed to load products:', err);
  }
}

function openAttendanceModal(visit: any) {
  selectedVisit.value = visit;
  attendanceForm.value = {
    therapistId: visit.therapistId || (staffList.value[0]?.id || ''),
    therapistRating: visit.therapistRating || 5,
    note: visit.note || '',
  };
  showAttendanceModal.value = true;
}

async function submitAttendance() {
  if (!selectedVisit.value) return;
  submittingAttendance.value = true;
  try {
    await $fetch(`${config.public.apiBase}/treatment/visits/${selectedVisit.value.id}/mark`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        status: 'attended',
        therapistId: Number(attendanceForm.value.therapistId),
        therapistRating: Number(attendanceForm.value.therapistRating),
        note: attendanceForm.value.note || undefined,
      },
    });
    showAttendanceModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to punch in session attendance');
  } finally {
    submittingAttendance.value = false;
  }
}

function openMissedModal(visit: any) {
  selectedVisit.value = visit;
  missedForm.value = {
    missedReasonId: missedReasons.value[0]?.id || '',
    note: '',
  };
  showMissedModal.value = true;
}

async function submitMissed() {
  if (!selectedVisit.value) return;
  submittingMissed.value = true;
  try {
    await $fetch(`${config.public.apiBase}/treatment/visits/${selectedVisit.value.id}/mark`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        status: 'missed',
        missedReasonId: Number(missedForm.value.missedReasonId),
        note: missedForm.value.note || undefined,
      },
    });
    showMissedModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to record missed session');
  } finally {
    submittingMissed.value = false;
  }
}

async function fetchLabTestsCatalog() {
  try {
    const token = authStore.accessToken;
    const res: any = await $fetch(`${config.public.apiBase}/lab-tests`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    labTestsCatalog.value = res?.data || [];
  } catch {
    labTestsCatalog.value = [];
  }
}

const selectedOrderSubTestNames = ref<string[]>([]);
const existingOrderReportRows = ref<any[]>([]);

const selectedCatalogSubTests = computed(() => {
  const found = labTestsCatalog.value.find((lt) => lt.name === labOrderForm.value.testName);
  return Array.isArray(found?.subTests) ? found.subTests : [];
});

function selectAllOrderSubTests() {
  selectedOrderSubTestNames.value = selectedCatalogSubTests.value.map((s: any) => s.name);
}

function deselectAllOrderSubTests() {
  selectedOrderSubTestNames.value = [];
}

function onLabTestSelected() {
  const found = labTestsCatalog.value.find((lt) => lt.name === labOrderForm.value.testName);
  if (found) {
    labOrderForm.value.category = found.category || 'blood_test';
    labOrderForm.value.billingAmount = Number(found.price || 0);
    labOrderForm.value.sacCode = found.sacCode || '999312';
    labOrderForm.value.gstRate = Number(found.gstRate || 0);
    selectedOrderSubTestNames.value = Array.isArray(found.subTests)
      ? found.subTests.map((s: any) => s.name)
      : [];
  } else {
    selectedOrderSubTestNames.value = [];
  }
}

interface SelectedOrderTestItem {
  testName: string;
  category: string;
  billingAmount: number;
  sacCode: string;
  gstRate: number;
  subTests: any[];
  selectedSubTestNames: string[];
}

const labTestPickerSearch = ref('');
const isTestDropdownOpen = ref(false);
const selectedOrderTests = ref<SelectedOrderTestItem[]>([]);

const filteredLabTestsForPicker = computed(() => {
  const q = labTestPickerSearch.value.trim().toLowerCase();
  if (!q) return labTestsCatalog.value;
  return labTestsCatalog.value.filter((lt) => (lt.name || '').toLowerCase().includes(q));
});

const selectedOrderTotal = computed(() =>
  selectedOrderTests.value.reduce((sum, t) => sum + Number(t.billingAmount || 0), 0)
);

function isOrderTestSelected(testName: string) {
  return selectedOrderTests.value.some((t) => t.testName === testName);
}

function closeTestDropdownDelayed() {
  setTimeout(() => {
    isTestDropdownOpen.value = false;
  }, 150);
}

function addOrderTestItem(found: any) {
  if (!found || isOrderTestSelected(found.name)) return;
  const subTests = Array.isArray(found.subTests) ? found.subTests : [];
  selectedOrderTests.value.push({
    testName: found.name,
    category: found.category || 'blood_test',
    billingAmount: Number(found.price || 0),
    sacCode: found.sacCode || '999312',
    gstRate: Number(found.gstRate || 0),
    subTests,
    selectedSubTestNames: subTests.map((s: any) => s.name),
  });
  labTestPickerSearch.value = '';
  isTestDropdownOpen.value = false;
}

function removeOrderTest(index: number) {
  selectedOrderTests.value.splice(index, 1);
}

const editingLabOrderId = ref<number | null>(null);

async function openLabOrderModal() {
  editingLabOrderId.value = null;
  existingOrderReportRows.value = [];
  selectedOrderSubTestNames.value = [];
  labTestPickerSearch.value = '';
  isTestDropdownOpen.value = false;
  selectedOrderTests.value = [];
  await fetchLabTestsCatalog();
  labOrderForm.value = {
    testName: '',
    category: 'blood_test',
    provider: 'in_house',
    billingAmount: 0,
    sacCode: '999312',
    gstRate: 0,
    clinicalNotes: '',
    paymentStatus: 'pending',
  };
  showLabOrderModal.value = true;
}

async function openEditLabOrderModal(lab: any) {
  editingLabOrderId.value = lab.id;
  await fetchLabTestsCatalog();
  const parsed = parseLabReport(lab.clinicalNotes);
  existingOrderReportRows.value = parsed?.rows || [];
  const found = labTestsCatalog.value.find((lt) => lt.name === lab.testName);
  if (parsed && parsed.rows.length > 0) {
    selectedOrderSubTestNames.value = parsed.rows.map((r: any) => String(r.parameter || '')).filter(Boolean);
  } else if (found && Array.isArray(found.subTests)) {
    selectedOrderSubTestNames.value = found.subTests.map((s: any) => s.name);
  } else {
    selectedOrderSubTestNames.value = [];
  }
  labOrderForm.value = {
    testName: lab.testName || '',
    category: lab.category || 'blood_test',
    provider: lab.provider || 'in_house',
    billingAmount: Number(lab.billingAmount || 0),
    sacCode: lab.sacCode || '999312',
    gstRate: Number(lab.gstRate || 0),
    clinicalNotes: parsed ? (parsed.impression || '') : (lab.clinicalNotes || ''),
    paymentStatus: lab.paymentStatus || 'pending',
  };
  showLabOrderModal.value = true;
}

function buildOrderClinicalNotesPayload(): string | undefined {
  const plainNotes = (labOrderForm.value.clinicalNotes || '').trim();
  const subTests = selectedCatalogSubTests.value;
  if (subTests.length > 0 && selectedOrderSubTestNames.value.length > 0) {
    const selectedSet = new Set(selectedOrderSubTestNames.value);
    const existingByParam = new Map<string, any>(
      existingOrderReportRows.value.map((r: any) => [String(r.parameter || ''), r])
    );
    const rows = subTests
      .filter((s: any) => selectedSet.has(s.name))
      .map((s: any) => {
        const prev = existingByParam.get(s.name);
        return {
          parameter: s.name,
          value: prev ? String(prev.value || '') : '',
          unit: s.unit || (prev ? String(prev.unit || '') : ''),
          referenceRange: s.referenceRange || (prev ? String(prev.referenceRange || '') : ''),
          flag: prev ? String(prev.flag ?? 'Normal') : 'Normal',
        };
      });
    return JSON.stringify({
      format: 'lab_report_v1',
      rows,
      impression: plainNotes,
    });
  }
  return plainNotes || undefined;
}

async function deleteLabOrder(lab: any) {
  if (!confirm(`Delete "${lab.testName}" from this case?`)) return;
  try {
    await $fetch(`${config.public.apiBase}/labs/${lab.id}`, {
      method: 'DELETE',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
    });
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to delete lab investigation');
  }
}

function buildOrderClinicalNotesForItem(item: SelectedOrderTestItem): string | undefined {
  const plainNotes = (labOrderForm.value.clinicalNotes || '').trim();
  if (item.subTests.length > 0 && item.selectedSubTestNames.length > 0) {
    const selectedSet = new Set(item.selectedSubTestNames);
    const rows = item.subTests
      .filter((s: any) => selectedSet.has(s.name))
      .map((s: any) => ({
        parameter: s.name,
        value: '',
        unit: s.unit || '',
        referenceRange: s.referenceRange || '',
        flag: 'Normal',
      }));
    return JSON.stringify({
      format: 'lab_report_v1',
      rows,
      impression: plainNotes,
    });
  }
  return plainNotes || undefined;
}

async function submitLabOrder() {
  if (!editingLabOrderId.value && selectedOrderTests.value.length === 0) {
    alert('Please add at least one test or scan.');
    return;
  }
  submittingLabOrder.value = true;
  try {
    if (editingLabOrderId.value) {
      const clinicalNotesPayload = buildOrderClinicalNotesPayload();
      await $fetch(`${config.public.apiBase}/labs/${editingLabOrderId.value}`, {
        method: 'PATCH',
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
        body: {
          testName: labOrderForm.value.testName,
          category: labOrderForm.value.category,
          billingAmount: Number(labOrderForm.value.billingAmount || 0),
          sacCode: labOrderForm.value.sacCode || undefined,
          gstRate: Number(labOrderForm.value.gstRate || 0),
          clinicalNotes: clinicalNotesPayload,
        },
      });
    } else {
      await $fetch(`${config.public.apiBase}/cases/${caseId}/labs`, {
        method: 'POST',
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
        body: {
          tests: selectedOrderTests.value.map((item) => ({
            testName: item.testName,
            category: item.category,
            provider: labOrderForm.value.provider,
            billingAmount: Number(item.billingAmount || 0),
            sacCode: item.sacCode || undefined,
            gstRate: Number(item.gstRate || 0),
            clinicalNotes: buildOrderClinicalNotesForItem(item),
            paymentStatus: labOrderForm.value.paymentStatus,
          })),
        },
      });
    }
    showLabOrderModal.value = false;
    editingLabOrderId.value = null;
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to save lab order');
  } finally {
    submittingLabOrder.value = false;
  }
}

function isImageReport(url?: string, fileName?: string): boolean {
  const u = (url || '').toLowerCase();
  const f = (fileName || '').toLowerCase();
  return (
    u.startsWith('data:image/') ||
    /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/.test(u) ||
    /\.(png|jpe?g|gif|webp|bmp|svg)$/.test(f)
  );
}

function isPdfReport(url?: string, fileName?: string): boolean {
  const u = (url || '').toLowerCase();
  const f = (fileName || '').toLowerCase();
  return u.startsWith('data:application/pdf') || /\.pdf(\?|$)/.test(u) || /\.pdf$/.test(f);
}

async function openReportPreview(lab: any) {
  if (reportPreview.value.isBlob && reportPreview.value.displayUrl) {
    URL.revokeObjectURL(reportPreview.value.displayUrl);
  }
  const rawUrl = lab.reportUrl || '';
  const fileName = lab.reportFileName || (rawUrl.startsWith('data:') ? 'Lab_Report' : rawUrl.split('/').pop() || 'Lab_Report');

  if (!rawUrl) {
    reportPreview.value = {
      testName: lab.testName || '',
      fileName: `${lab.testName || 'Lab'} Result`,
      rawUrl: '',
      displayUrl: '',
      type: 'structured',
      isBlob: false,
      clinicalNotes: lab.clinicalNotes || '',
      doctorReview: lab.doctorReview || '',
    };
  } else if (isImageReport(rawUrl, fileName)) {
    reportPreview.value = {
      testName: lab.testName || '',
      fileName,
      rawUrl,
      displayUrl: rawUrl,
      type: 'image',
      isBlob: false,
      clinicalNotes: lab.clinicalNotes || '',
      doctorReview: lab.doctorReview || '',
    };
  } else if (isPdfReport(rawUrl, fileName)) {
    let displayUrl = rawUrl;
    let isBlob = false;
    if (rawUrl.startsWith('data:')) {
      try {
        const res = await fetch(rawUrl);
        const blob = await res.blob();
        displayUrl = URL.createObjectURL(blob);
        isBlob = true;
      } catch {
        displayUrl = rawUrl;
      }
    }
    reportPreview.value = {
      testName: lab.testName || '',
      fileName,
      rawUrl,
      displayUrl,
      type: 'pdf',
      isBlob,
      clinicalNotes: lab.clinicalNotes || '',
      doctorReview: lab.doctorReview || '',
    };
  } else {
    reportPreview.value = {
      testName: lab.testName || '',
      fileName,
      rawUrl,
      displayUrl: rawUrl,
      type: 'other',
      isBlob: false,
      clinicalNotes: lab.clinicalNotes || '',
      doctorReview: lab.doctorReview || '',
    };
  }
  showReportPreviewModal.value = true;
}

function closeReportPreview() {
  if (reportPreview.value.isBlob && reportPreview.value.displayUrl) {
    URL.revokeObjectURL(reportPreview.value.displayUrl);
  }
  showReportPreviewModal.value = false;
}

function printCurrentCaseLabReport() {
  const docName = caseData.value?.treatingDoctor?.name
    ? `Dr. ${String(caseData.value.treatingDoctor.name).replace(/^Dr\.?\s*/i, '')}`
    : null;
  printProfessionalLabReport({
    testName: reportPreview.value.testName,
    clinicalNotes: reportPreview.value.clinicalNotes,
    doctorReview: reportPreview.value.doctorReview,
    caseId: caseData.value?.id,
    patientName: caseData.value?.patient?.name,
    patientCode: caseData.value?.patient?.patientCode,
    patientPhone: caseData.value?.patient?.mobileNorm,
    doctorName: docName,
    hospitalName: caseData.value?.branch?.name,
    hospitalAddress: caseData.value?.branch?.address,
  });
}

function handleLabFileUpload(e: Event) {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  labUpdateForm.value.reportFileName = file.name;
  const reader = new FileReader();
  reader.onload = () => {
    labUpdateForm.value.reportUrl = reader.result as string;
  };
  reader.readAsDataURL(file);
}

function clearLabUpdateFile() {
  labUpdateForm.value.reportUrl = '';
  labUpdateForm.value.reportFileName = '';
}

function openLabUpdateModal(lab: any) {
  selectedLab.value = lab;
  labUpdateForm.value = {
    status: lab.status || 'report_uploaded',
    reportUrl: lab.reportUrl || '',
    reportFileName: lab.reportFileName || '',
    doctorReview: lab.doctorReview || '',
  };
  showLabUpdateModal.value = true;
}

async function submitLabUpdate() {
  if (!selectedLab.value) return;
  submittingLabUpdate.value = true;
  try {
    const nextStatus = labUpdateForm.value.doctorReview?.trim()
      ? 'reviewed'
      : labUpdateForm.value.reportUrl && (selectedLab.value.status === 'ordered' || selectedLab.value.status === 'sample_collected')
      ? 'report_uploaded'
      : selectedLab.value.status || 'report_uploaded';

    const resolvedFileName =
      labUpdateForm.value.reportFileName ||
      (labUpdateForm.value.reportUrl && !labUpdateForm.value.reportUrl.startsWith('data:')
        ? labUpdateForm.value.reportUrl.split('/').pop()
        : undefined);

    await $fetch(`${config.public.apiBase}/labs/${selectedLab.value.id}`, {
      method: 'PATCH',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        status: nextStatus,
        reportUrl: labUpdateForm.value.reportUrl || undefined,
        reportFileName: resolvedFileName,
        doctorReview: labUpdateForm.value.doctorReview || undefined,
      },
    });
    showLabUpdateModal.value = false;
    await fetchCaseDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to update lab investigation');
  } finally {
    submittingLabUpdate.value = false;
  }
}

function onPrescriptionProductChange(item: { productId: string | number; unit: string }) {
  const prod = availableProducts.value.find((p: any) => p.id === Number(item.productId));
  if (prod?.unit) {
    item.unit = prod.unit;
  }
}

function openPrescriptionModal() {
  const firstProd = availableProducts.value[0];
  prescriptionForm.value = {
    items: [
      {
        productId: firstProd?.id || '',
        quantity: 1,
        unit: firstProd?.unit || 'pcs',
        dosageInstructions: '1 tablet twice daily after meals',
      },
    ],
    paymentMethod: 'upi',
    paymentStatus: 'pending',
    customerNotes: '',
  };
  showPrescriptionModal.value = true;
}

function addPrescriptionItem() {
  const firstProd = availableProducts.value[0];
  prescriptionForm.value.items.push({
    productId: firstProd?.id || '',
    quantity: 1,
    unit: firstProd?.unit || 'pcs',
    dosageInstructions: '1 tablet twice daily after meals',
  });
}

function removePrescriptionItem(idx: number) {
  if (prescriptionForm.value.items.length > 1) {
    prescriptionForm.value.items.splice(idx, 1);
  }
}

async function submitPrescription() {
  const validItems = prescriptionForm.value.items.filter((i) => i.productId && Number(i.quantity) > 0);
  if (validItems.length === 0) {
    alert('Please select at least one medicine.');
    return;
  }
  submittingPrescription.value = true;
  try {
    await $fetch(`${config.public.apiBase}/cases/${caseId}/prescriptions`, {
      method: 'POST',
      headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
      credentials: 'include',
      body: {
        items: validItems.map((i) => ({
          productId: Number(i.productId),
          quantity: Number(i.quantity),
          unit: i.unit || 'pcs',
          dosageInstructions: i.dosageInstructions,
        })),
        paymentMethod: prescriptionForm.value.paymentMethod,
        paymentStatus: prescriptionForm.value.paymentStatus,
        customerNotes: `Prescription issued for Case #${caseId}`,
      },
    });
    showPrescriptionModal.value = false;
    await fetchCaseDetails();
    await fetchPrescriptions();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to dispense prescription');
  } finally {
    submittingPrescription.value = false;
  }
}

onMounted(() => {
  fetchCaseDetails();
  fetchDeclineReasons();
  fetchClosureCodes();
  fetchPrescriptions();
  fetchStaff();
  fetchMissedReasons();
  fetchProducts();
});
</script>
