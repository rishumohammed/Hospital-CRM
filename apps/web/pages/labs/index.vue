<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-16">
    <!-- Top Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
          <span>{{ t('nav.labs') }}</span>
          <span class="text-xs px-2.5 py-1 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold font-mono">
            {{ totalItems }} Total
          </span>
        </h1>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center flex-wrap gap-2.5">
        <NuxtLink
          to="/labs/stock"
          class="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-all flex items-center gap-1.5 shadow-2xs"
        >
          <UIcon name="i-heroicons-cube" class="w-4 h-4 text-indigo-600" />
          <span>Lab Stock</span>
        </NuxtLink>

        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || items.length === 0"
          class="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-all flex items-center gap-1.5 shadow-2xs disabled:opacity-50 cursor-pointer"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-teal-600" />
          <span>Export CSV</span>
        </button>

        <NuxtLink
          to="/labs/new"
          class="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-semibold text-xs transition-all shadow-md shadow-teal-500/20 flex items-center gap-1.5 active:scale-95"
        >
          <span class="text-base leading-none font-bold">+</span>
          <span>Order Investigation</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Status KPI Metrics Banner -->
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      <div
        @click="setStatusFilter('all')"
        :class="[
          'p-3.5 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          selectedStatus === 'all'
            ? 'bg-teal-50/70 dark:bg-teal-950/40 border-teal-500 ring-2 ring-teal-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <div class="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">All Tests</div>
        <div class="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{{ counters.all || 0 }}</div>
        <div class="text-[10px] text-slate-400 mt-0.5">Hospital Wide</div>
      </div>

      <div
        @click="setStatusFilter('ordered')"
        :class="[
          'p-3.5 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          selectedStatus === 'ordered'
            ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <div class="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
          <UIcon name="i-heroicons-clipboard-document-list" class="w-3.5 h-3.5" />
          <span>Ordered</span>
        </div>
        <div class="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">{{ counters.ordered || 0 }}</div>
        <div class="text-[10px] text-amber-600/70 mt-0.5">Sample Pending</div>
      </div>

      <div
        @click="setStatusFilter('sample_collected')"
        :class="[
          'p-3.5 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          selectedStatus === 'sample_collected'
            ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <div class="text-[11px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
          <UIcon name="i-heroicons-beaker" class="w-3.5 h-3.5" />
          <span>Sample Collected</span>
        </div>
        <div class="text-2xl font-bold text-blue-700 dark:text-blue-300 mt-1">{{ counters.sample_collected || 0 }}</div>
        <div class="text-[10px] text-blue-600/70 mt-0.5">In Processing</div>
      </div>

      <div
        @click="setStatusFilter('report_uploaded')"
        :class="[
          'p-3.5 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          selectedStatus === 'report_uploaded'
            ? 'bg-purple-50/70 dark:bg-purple-950/40 border-purple-500 ring-2 ring-purple-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <div class="text-[11px] font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
          <UIcon name="i-heroicons-document-text" class="w-3.5 h-3.5" />
          <span>Report Uploaded</span>
        </div>
        <div class="text-2xl font-bold text-purple-700 dark:text-purple-300 mt-1">{{ counters.report_uploaded || 0 }}</div>
        <div class="text-[10px] text-purple-600/70 mt-0.5">Awaiting Doctor Review</div>
      </div>

      <div
        @click="setStatusFilter('reviewed')"
        :class="[
          'p-3.5 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          selectedStatus === 'reviewed'
            ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
        ]"
      >
        <div class="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
          <UIcon name="i-heroicons-check-circle" class="w-3.5 h-3.5" />
          <span>Doctor Reviewed</span>
        </div>
        <div class="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">{{ counters.reviewed || 0 }}</div>
        <div class="text-[10px] text-emerald-600/70 mt-0.5">Completed</div>
      </div>
    </div>

    <!-- Filter & Search Toolbar -->
    <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <!-- Search bar -->
        <div class="relative flex-1 max-w-md">
          <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            v-model="searchQuery"
            @input="debouncedFetch"
            type="text"
            placeholder="Search by test, patient name, UHID, phone, case ID..."
            class="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <!-- Dropdown Filters -->
        <div class="flex items-center flex-wrap gap-2.5">
          <!-- Branch Filter -->
          <select
            v-model="selectedBranchId"
            @change="fetchLabs"
            class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 min-h-[38px] cursor-pointer"
          >
            <option :value="null">All Branches</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>

          <!-- Payment Filter -->
          <select
            v-model="selectedPaymentStatus"
            @change="fetchLabs"
            class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 min-h-[38px] cursor-pointer"
          >
            <option value="all">Payment (All)</option>
            <option value="paid">Paid</option>
            <option value="pending">Payment Pending</option>
          </select>

          <!-- Refresh Button -->
          <button
            type="button"
            @click="fetchLabs"
            class="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 transition-colors"
            title="Refresh register"
          >
            <UIcon name="i-heroicons-arrow-path" :class="['w-4 h-4', loading ? 'animate-spin' : '']" />
          </button>
        </div>
      </div>

      <!-- Date Presets & Custom Range Toolbar -->
      <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
        <span class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
          <UIcon name="i-heroicons-calendar" class="w-3.5 h-3.5" />
          <span>Date Filter:</span>
        </span>
        <button
          type="button"
          v-for="d in [
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'week', label: 'This Week' },
            { id: 'month', label: 'This Month' },
            { id: 'custom', label: 'Custom Range' },
          ]"
          :key="d.id"
          @click="setDateRangeFilter(d.id)"
          :class="[
            'px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors',
            selectedDateRange === d.id
              ? 'bg-teal-600 text-white'
              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
          ]"
        >
          {{ d.label }}
        </button>

        <div v-if="selectedDateRange === 'custom'" class="flex items-center gap-1.5 ml-2">
          <input
            v-model="customStartDate"
            @change="applyCustomDateFilter"
            type="date"
            class="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200"
          />
          <span class="text-xs text-slate-400">to</span>
          <input
            v-model="customEndDate"
            @change="applyCustomDateFilter"
            type="date"
            class="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>
    </div>

    <!-- Main Table Container -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-slate-50/80 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
              <th class="py-3 px-3.5">Investigation</th>
              <th class="py-3 px-3.5">Patient / Case</th>
              <th class="py-3 px-3.5">Branch &amp; Doctor</th>
              <th class="py-3 px-3.5">Billing</th>
              <th class="py-3 px-3.5 text-center">Status</th>
              <th class="py-3 px-3.5 text-right">Details</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
            <!-- Loading skeleton -->
            <tr v-if="loading">
              <td colspan="6" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Loading investigations register...
              </td>
            </tr>

            <!-- Empty state -->
            <tr v-else-if="items.length === 0">
              <td colspan="6" class="py-16 text-center">
                <div class="max-w-sm mx-auto text-center space-y-2">
                  <div class="w-16 h-16 mx-auto rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 flex items-center justify-center">
                    <UIcon name="i-heroicons-beaker" class="w-8 h-8" />
                  </div>
                  <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200">No Investigations Found</h3>
                  <p class="text-xs text-slate-400">
                    No lab orders match your active filter criteria. Try clearing search filters or create a new order.
                  </p>
                </div>
              </td>
            </tr>

            <!-- Table Rows -->
            <tr
              v-else
              v-for="lab in items"
              :key="lab.id"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <!-- Test Name & Category -->
              <td class="py-3.5 px-3.5 max-w-[220px]">
                <div class="font-bold text-slate-900 dark:text-slate-100 text-sm leading-snug">
                  {{ lab.testName }}
                </div>
                <div class="flex items-center gap-1.5 mt-1">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 capitalize whitespace-nowrap">
                    {{ (lab.category || 'other').replace('_', ' ') }}
                  </span>
                </div>
                <div v-if="formatLabNotesSummary(lab.clinicalNotes)" class="text-[11px] text-slate-500 italic mt-1 line-clamp-1">
                  {{ formatLabNotesSummary(lab.clinicalNotes) }}
                </div>
              </td>

              <!-- Patient / Case -->
              <td class="py-3.5 px-3.5 whitespace-nowrap">
                <NuxtLink
                  :to="`/cases/${lab.caseId}?from=labs`"
                  class="font-semibold text-teal-700 dark:text-teal-400 hover:underline block truncate max-w-[180px]"
                >
                  {{ lab.case?.patient?.name || 'Unknown Patient' }}
                </NuxtLink>
                <div class="text-[11px] text-slate-500 mt-0.5 font-mono">
                  {{ lab.case?.patient?.patientCode || `Case #${lab.caseId}` }}
                </div>
                <div v-if="lab.case?.patient?.mobileNorm" class="text-[11px] text-slate-500 font-mono">
                  {{ lab.case?.patient?.mobileNorm }}
                </div>
                <NuxtLink
                  :to="`/cases/${lab.caseId}?from=labs`"
                  class="text-[10px] text-slate-400 hover:text-teal-600 inline-flex items-center gap-0.5 mt-0.5"
                >
                  <span>Open Case #{{ lab.caseId }}</span>
                  <UIcon name="i-heroicons-arrow-top-right-on-square" class="w-3 h-3" />
                </NuxtLink>
              </td>

              <!-- Branch & Treating Doctor -->
              <td class="py-3.5 px-3.5 max-w-[210px]">
                <div class="font-medium text-slate-800 dark:text-slate-200 truncate" :title="lab.case?.branch?.name || 'Branch'">
                  {{ lab.case?.branch?.name || 'Branch' }}
                </div>
                <div class="text-[11px] text-slate-500 mt-0.5">
                  Dr: {{ lab.case?.treatingDoctor?.name || lab.orderedBy?.name || 'Assigned Doctor' }}
                </div>
                <div class="text-[10px] text-slate-400 mt-0.5">
                  {{ formatDate(lab.orderedAt) }}
                </div>
              </td>

              <!-- Billing Amount & Payment -->
              <td class="py-3.5 px-3.5 whitespace-nowrap">
                <div class="flex items-center gap-2">
                  <span class="font-mono font-bold text-slate-900 dark:text-slate-100 text-sm">
                    ₹{{ Number(lab.billingAmount || 0).toLocaleString('en-IN') }}
                  </span>
                  <span :class="['px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide', lab.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300']">
                    {{ lab.paymentStatus }}
                  </span>
                  <span v-if="lab.paymentMethod" class="text-[10px] font-mono text-slate-400 uppercase">
                    ({{ lab.paymentMethod }})
                  </span>
                </div>
                <button
                  v-if="lab.paymentStatus !== 'paid'"
                  type="button"
                  @click="quickMarkPaid(lab)"
                  class="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <UIcon name="i-heroicons-check-circle" class="w-3.5 h-3.5" />
                  <span>Mark Paid</span>
                </button>
              </td>

              <!-- Status Badge & Step Progression -->
              <td class="py-3.5 px-3.5 text-center whitespace-nowrap">
                <div class="inline-flex flex-col items-center gap-1.5">
                  <span :class="[
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize whitespace-nowrap',
                    lab.status === 'reviewed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                    lab.status === 'report_uploaded' ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' :
                    lab.status === 'sample_collected' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' :
                    'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  ]">
                    <span :class="[
                      'w-1.5 h-1.5 rounded-full flex-shrink-0',
                      lab.status === 'reviewed' ? 'bg-emerald-500' :
                      lab.status === 'report_uploaded' ? 'bg-purple-500' :
                      lab.status === 'sample_collected' ? 'bg-blue-500' :
                      'bg-amber-500'
                    ]"></span>
                    <span>{{ (lab.status || 'ordered').replace('_', ' ') }}</span>
                  </span>

                  <!-- Quick Next Step Action -->
                  <button
                    v-if="lab.status === 'ordered'"
                    type="button"
                    @click="advanceStatus(lab, 'sample_collected')"
                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Mark Collected</span>
                    <UIcon name="i-heroicons-arrow-right" class="w-3 h-3" />
                  </button>
                  <button
                    v-else-if="lab.status === 'sample_collected'"
                    type="button"
                    @click="openUpdateModal(lab, 'report_uploaded')"
                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-950/60 dark:text-purple-300 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <UIcon name="i-heroicons-arrow-up-tray" class="w-3 h-3" />
                    <span>Upload Report</span>
                  </button>
                  <button
                    v-else-if="lab.status === 'report_uploaded'"
                    type="button"
                    @click="openUpdateModal(lab, 'reviewed')"
                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <UIcon name="i-heroicons-check-badge" class="w-3 h-3" />
                    <span>Doctor Review</span>
                  </button>
                </div>
              </td>

              <!-- Actions -->
              <td class="py-3.5 px-3.5 text-right whitespace-nowrap">
                <NuxtLink
                  :to="`/labs/${lab.id}`"
                  class="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                >
                  <span>View Details</span>
                  <UIcon name="i-heroicons-arrow-right" class="w-3.5 h-3.5" />
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Footer -->
      <div class="p-3.5 border-t border-slate-100 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div>
          Showing page {{ currentPage }} of {{ totalPages }} ({{ totalItems }} total records)
        </div>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            :disabled="currentPage <= 1 || loading"
            @click="goToPage(currentPage - 1)"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            Previous
          </button>
          <span class="px-2 font-mono font-semibold">{{ currentPage }}</span>
          <button
            type="button"
            :disabled="currentPage >= totalPages || loading"
            @click="goToPage(currentPage + 1)"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 1: Update Lab Investigation (Status, Document Link, Doctor Review, Billing) -->
    <div
      v-if="isUpdateModalOpen"
      class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      @click.self="isUpdateModalOpen = false"
    >
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">
              Update Investigation: {{ selectedLab?.testName }}
            </h3>
            <p class="text-xs text-slate-500">
              Patient: {{ selectedLab?.case?.patient?.name }} • Case #{{ selectedLab?.caseId }}
            </p>
          </div>
          <button
            type="button"
            @click="isUpdateModalOpen = false"
            class="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div class="space-y-3.5 text-xs">
          <!-- Status Selector -->
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Workflow Status *
            </label>
            <select
              v-model="updateForm.status"
              class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500"
            >
              <option value="ordered">Ordered (Sample Pending)</option>
              <option value="sample_collected">Sample Collected (In Processing)</option>
              <option value="report_uploaded">Report Uploaded (Awaiting Doctor Review)</option>
              <option value="reviewed">Doctor Reviewed (Completed)</option>
            </select>
          </div>

          <!-- Report Mode: Create Report OR Upload File / URL -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block font-semibold text-slate-700 dark:text-slate-300">
                Lab Report
              </label>
              <div class="inline-flex rounded-lg bg-slate-100 dark:bg-slate-900 p-0.5 gap-0.5">
                <button
                  type="button"
                  @click="reportInputMode = 'create'"
                  :class="[
                    'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors',
                    reportInputMode === 'create'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900',
                  ]"
                >
                  Create Report
                </button>
                <button
                  type="button"
                  @click="reportInputMode = 'upload'"
                  :class="[
                    'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors',
                    reportInputMode === 'upload'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900',
                  ]"
                >
                  Upload File / URL
                </button>
              </div>
            </div>

            <!-- Option A: Create / Type Report -->
            <div v-if="reportInputMode === 'create'" class="space-y-2">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="text-[11px] text-slate-500">Enter lab test values, findings, and result summary directly:</span>
                <div class="flex items-center gap-3">
                  <NuxtLink
                    v-if="selectedLab?.caseId"
                    :to="`/labs/report/${selectedLab.caseId}?labId=${selectedLab.id}`"
                    class="text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:underline"
                  >
                    Open Full Report & Print Page →
                  </NuxtLink>
                  <button
                    v-if="!parsedStructuredLabReport"
                    type="button"
                    @click="insertLabReportTemplate"
                    class="text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                  >
                    + Insert Template
                  </button>
                </div>
              </div>
              <div
                v-if="parsedStructuredLabReport"
                class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3 space-y-2"
              >
                <div class="overflow-x-auto bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <table class="w-full text-left text-xs">
                    <thead>
                      <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-[10px] uppercase text-slate-500 font-semibold">
                        <th class="py-2 px-3">Parameter</th>
                        <th class="py-2 px-3">Result</th>
                        <th class="py-2 px-3">Ref Range</th>
                        <th class="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
                      <tr v-for="(row, rIdx) in parsedStructuredLabReport.rows" :key="rIdx">
                        <td class="py-2 px-3 font-semibold text-slate-900 dark:text-slate-100">{{ row.parameter }}</td>
                        <td class="py-2 px-3 font-mono font-bold text-slate-900 dark:text-white">{{ row.value }} {{ row.unit || '' }}</td>
                        <td class="py-2 px-3 text-slate-500">{{ row.referenceRange || '—' }}</td>
                        <td class="py-2 px-3">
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
                <div v-if="parsedStructuredLabReport.impression" class="text-xs text-slate-600 dark:text-slate-300">
                  <span class="font-semibold text-slate-500">Impression:</span> {{ parsedStructuredLabReport.impression }}
                </div>
              </div>
              <textarea
                v-else
                v-model="updateForm.clinicalNotes"
                @input="onCreatedReportInput"
                rows="5"
                placeholder="e.g.&#10;Hemoglobin: 13.4 g/dL (Ref: 13.0–17.0)&#10;WBC Count: 7,200 /cumm&#10;Impression: Within normal limits"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 font-mono text-xs"
              ></textarea>
            </div>

            <!-- Option B: Upload File / URL -->
            <div v-else>
              <div
                v-if="updateForm.reportUrl && updateForm.reportUrl.startsWith('data:')"
                class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <UIcon
                    :name="isImageReport(updateForm.reportUrl, updateForm.reportFileName) ? 'i-heroicons-photo' : 'i-heroicons-document-text'"
                    class="w-4 h-4 text-teal-600 flex-shrink-0"
                  />
                  <span class="font-medium truncate">{{ updateForm.reportFileName || 'Uploaded Report File' }}</span>
                </div>
                <button
                  type="button"
                  @click="updateForm.reportUrl = ''; updateForm.reportFileName = ''"
                  class="text-rose-500 hover:text-rose-700 font-semibold text-[11px] flex-shrink-0 cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <input
                v-else
                v-model="updateForm.reportUrl"
                type="text"
                placeholder="e.g. https://storage.hospital.test/reports/report.pdf or Drive link"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500"
              />
              <div class="mt-2 flex items-center gap-2">
                <label class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-semibold text-[11px] cursor-pointer flex items-center gap-1.5 transition-colors">
                  <UIcon name="i-heroicons-arrow-up-tray" class="w-3.5 h-3.5 text-teal-600" />
                  <span>Upload Local File</span>
                  <input
                    type="file"
                    @change="handleFileUpload"
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                    class="hidden"
                  />
                </label>
                <span v-if="updateForm.reportFileName" class="text-[11px] text-teal-600 dark:text-teal-400 font-medium truncate max-w-[240px]">
                  📎 {{ updateForm.reportFileName }}
                </span>
              </div>
              <p class="text-[10px] text-slate-400 mt-1">
                Upload local report PDF/image or paste PACS / hospital cloud link.
              </p>
            </div>
          </div>

          <!-- Doctor Clinical Review -->
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Doctor Clinical Review / Findings
            </label>
            <textarea
              v-model="updateForm.doctorReview"
              rows="3"
              placeholder="Record clinical impressions, abnormal values, pathology findings, or follow-up instructions..."
              class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 resize-none"
            ></textarea>
          </div>

          <!-- Billing & Payment Fields -->
          <div class="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Billing Amount (₹)
              </label>
              <input
                v-model="updateForm.billingAmount"
                type="number"
                min="0"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-slate-800 dark:text-slate-200"
              />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Payment Status
              </label>
              <select
                v-model="updateForm.paymentStatus"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>

          <div v-if="updateForm.paymentStatus === 'paid'">
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Payment Method
            </label>
            <select
              v-model="updateForm.paymentMethod"
              class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI / QR Code</option>
              <option value="card">Card / POS</option>
            </select>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
          <button
            type="button"
            @click="isUpdateModalOpen = false"
            class="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 font-semibold text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="submitLabUpdate"
            :disabled="savingUpdate"
            class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-md shadow-teal-600/20 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {{ savingUpdate ? 'Saving Changes...' : 'Save Investigation' }}
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 2: New Investigation Order -->
    <div
      v-if="isOrderModalOpen"
      class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      @click.self="isOrderModalOpen = false"
    >
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">
              Order New Lab Investigation
            </h3>
            <p class="text-xs text-slate-500">
              Assign diagnostic test or scan to a patient case file
            </p>
          </div>
          <button
            type="button"
            @click="isOrderModalOpen = false"
            class="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div class="space-y-3.5 text-xs">
          <!-- Patient Case File Selection -->
          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <label class="block font-semibold text-slate-700 dark:text-slate-300">
                Patient *
              </label>
              <div class="inline-flex rounded-lg bg-slate-100 dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  @click="orderPatientMode = 'existing'"
                  :class="orderPatientMode === 'existing' ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm' : 'text-slate-500'"
                  class="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer"
                >
                  Existing Case
                </button>
                <button
                  type="button"
                  @click="orderPatientMode = 'walk_in'"
                  :class="orderPatientMode === 'walk_in' ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm' : 'text-slate-500'"
                  class="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer"
                >
                  Walk-In / Lab Only
                </button>
              </div>
            </div>

            <div v-if="orderPatientMode === 'walk_in'" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800/60">
              <div>
                <label class="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Patient Name *</label>
                <input
                  v-model="walkInLabForm.name"
                  type="text"
                  placeholder="e.g. Bushra K"
                  class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs"
                />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Mobile Number *</label>
                <input
                  v-model="walkInLabForm.mobile"
                  type="tel"
                  placeholder="e.g. 9876543210"
                  class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div v-else-if="selectedCaseInfo" class="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/60 flex items-center justify-between">
              <div>
                <div class="font-bold text-teal-900 dark:text-teal-200 text-xs flex items-center gap-1.5">
                  <span>{{ selectedCaseInfo.patient?.name || 'Patient' }} (Case #{{ selectedCaseInfo.id }})</span>
                </div>
                <div class="text-[11px] text-teal-700 dark:text-teal-300 mt-0.5">
                  UHID: {{ selectedCaseInfo.patient?.patientCode || 'N/A' }} • {{ selectedCaseInfo.branch?.name || 'Branch' }}
                </div>
              </div>
              <button
                type="button"
                @click="clearSelectedCase"
                class="text-xs text-rose-600 dark:text-rose-400 hover:underline font-semibold cursor-pointer"
              >
                Change
              </button>
            </div>
            <div v-else class="space-y-1.5">
              <div class="relative">
                <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  v-model="caseSearchQuery"
                  @input="searchCasesForOrder"
                  type="text"
                  placeholder="Type patient name, UHID, or phone to search case..."
                  class="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 text-xs"
                />
              </div>
              <!-- Search dropdown results -->
              <div
                v-if="isSearchingCases"
                class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-500"
              >
                Searching patient cases...
              </div>
              <div
                v-else-if="caseSearchResults.length > 0"
                class="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg divide-y divide-slate-100 dark:divide-slate-700/60"
              >
                <button
                  type="button"
                  v-for="c in caseSearchResults"
                  :key="c.id"
                  @click="selectCaseForOrder(c)"
                  class="w-full text-left p-2 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <span class="font-semibold text-slate-800 dark:text-slate-200 text-xs">{{ c.patient?.name }}</span>
                    <span class="text-[11px] text-teal-700 dark:text-teal-300 ml-1.5 font-mono">(Case #{{ c.id }})</span>
                  </div>
                  <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    {{ c.patient?.patientCode || c.patient?.mobileNorm || '' }}
                  </span>
                </button>
              </div>
              <div
                v-else-if="hasSearchedCases && caseSearchQuery.trim().length >= 2"
                class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-500"
              >
                No matching patient cases found.
              </div>
              <div class="flex items-center gap-1.5 pt-1 text-[11px] text-slate-400">
                <span>Or enter numeric Case ID:</span>
                <input
                  v-model="orderForm.caseId"
                  type="number"
                  placeholder="e.g. 101"
                  class="w-24 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-slate-800 dark:text-slate-200 text-xs"
                />
              </div>
            </div>
          </div>

          <!-- Multi-Test Picker -->
          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <label class="block font-semibold text-slate-700 dark:text-slate-300">
                Tests / Scans *
              </label>
              <span v-if="selectedOrderTests.length > 0" class="text-xs font-semibold text-teal-700 dark:text-teal-400">
                {{ selectedOrderTests.length }} selected · Total ₹{{ selectedOrderTotal.toFixed(2) }}
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                v-model="labTestPickerSearch"
                type="text"
                placeholder="Search test / scan name..."
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              />
              <select
                v-model="pendingTestToAdd"
                @change="addOrderTest"
                class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
              >
                <option value="" disabled>+ Add Test / Scan...</option>
                <option
                  v-for="lt in filteredLabTestsForPicker"
                  :key="lt.id"
                  :value="lt.name"
                  :disabled="isOrderTestSelected(lt.name)"
                >
                  {{ lt.name }} (₹{{ Number(lt.price || 0).toFixed(0) }}){{ lt.subTests?.length ? ` · ${lt.subTests.length} sub-tests` : '' }}{{ isOrderTestSelected(lt.name) ? ' ✓' : '' }}
                </option>
              </select>
            </div>

            <!-- Selected Tests Cards -->
            <div v-if="selectedOrderTests.length > 0" class="space-y-2 max-h-60 overflow-y-auto pr-1">
              <div
                v-for="(item, idx) in selectedOrderTests"
                :key="item.testName"
                class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3 space-y-2"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="text-xs font-semibold text-slate-900 dark:text-slate-100">{{ item.testName }}</span>
                      <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 uppercase">
                        {{ item.category.replace('_', ' ') }}
                      </span>
                    </div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="text-xs font-mono font-semibold text-teal-700 dark:text-teal-400">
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

                <!-- Sub-tests if panel -->
                <div
                  v-if="item.subTests.length > 0"
                  class="rounded-lg border border-teal-200/80 dark:border-teal-800/60 bg-teal-50/50 dark:bg-teal-950/20 p-2.5 space-y-1.5"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-semibold text-teal-900 dark:text-teal-200">
                      Included Sub-Tests ({{ item.selectedSubTestNames.length }} / {{ item.subTests.length }})
                    </span>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        @click="item.selectedSubTestNames = item.subTests.map((s: any) => s.name)"
                        class="text-[10px] font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                      >
                        Select All
                      </button>
                      <span class="text-slate-300 dark:text-slate-600">|</span>
                      <button
                        type="button"
                        @click="item.selectedSubTestNames = []"
                        class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 hover:underline"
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
                        class="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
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

          <!-- Clinical Indications / Notes -->
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Clinical Indications &amp; Reason
            </label>
            <textarea
              v-model="orderForm.clinicalNotes"
              rows="2"
              placeholder="Clinical reason, symptoms, or baseline parameters needed..."
              class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 resize-none"
            ></textarea>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
          <button
            type="button"
            @click="isOrderModalOpen = false"
            class="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 font-semibold text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="submitOrderLab"
            :disabled="savingOrder"
            class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-md shadow-teal-600/20 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {{ savingOrder ? 'Placing Order...' : (selectedOrderTests.length > 1 ? `Confirm Lab Order (${selectedOrderTests.length} Tests)` : 'Confirm Lab Order') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal 3: Report Preview Modal (PDF & Image) -->
    <div
      v-if="isReportPreviewOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
    >
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div class="min-w-0">
            <h3 class="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {{ reportPreview.fileName || 'Lab Report Preview' }}
            </h3>
            <p class="text-xs text-slate-500 truncate">{{ reportPreview.testName }}</p>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0">
            <button
              v-if="reportPreview.type === 'text'"
              type="button"
              @click="printCurrentRegisterLabReport"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <UIcon name="i-heroicons-printer" class="w-4 h-4" />
              <span>Print Report</span>
            </button>
            <a
              v-if="reportPreview.rawUrl"
              :href="reportPreview.rawUrl"
              :download="reportPreview.fileName || 'lab-report'"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-700 dark:text-teal-300 text-xs font-semibold transition-colors"
            >
              <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" />
              <span>Download</span>
            </a>
            <button
              type="button"
              @click="closeReportPreview"
              class="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>
        </div>

        <div class="bg-slate-50 dark:bg-slate-900 rounded-xl p-3 flex items-center justify-center min-h-[320px]">
          <img
            v-if="reportPreview.type === 'image'"
            :src="reportPreview.displayUrl"
            :alt="reportPreview.fileName || 'Lab report image'"
            class="max-h-[72vh] w-auto rounded-lg object-contain"
          />
          <iframe
            v-else-if="reportPreview.type === 'pdf'"
            :src="reportPreview.displayUrl"
            class="w-full h-[72vh] rounded-lg border border-slate-200 dark:border-slate-700 bg-white"
          ></iframe>
          <div
            v-else-if="reportPreview.type === 'text'"
            class="w-full max-h-[72vh] overflow-y-auto p-6 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 space-y-4"
          >
            <div class="flex items-center justify-between border-b-2 border-slate-900 dark:border-slate-500 pb-3 gap-4">
              <div class="flex items-center gap-3">
                <img src="/logo.webp" alt="Logo" class="h-10 w-auto object-contain" />
                <div>
                  <div class="text-sm font-bold uppercase">{{ reportPreview.labObj?.case?.branch?.name || "Samad's Elements Treatment And Research Center" }}</div>
                  <div v-if="reportPreview.labObj?.case?.branch?.address" class="text-[11px] text-slate-500">{{ reportPreview.labObj.case.branch.address }}</div>
                </div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-xs font-bold uppercase text-teal-700 dark:text-teal-400">Diagnostic Lab Report</div>
                <div class="text-[11px] text-slate-500">{{ reportPreview.testName }}</div>
              </div>
            </div>
            <div v-if="reportPreview.labObj?.case?.patient" class="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
              <div><span class="font-semibold">Patient:</span> {{ reportPreview.labObj.case.patient.name }}</div>
              <div><span class="font-semibold">UHID:</span> {{ reportPreview.labObj.case.patient.patientCode }}</div>
              <div><span class="font-semibold">Mobile:</span> {{ reportPreview.labObj.case.patient.mobileNorm || '—' }}</div>
              <div><span class="font-semibold">Case ID:</span> #{{ reportPreview.labObj.caseId }}</div>
            </div>
            <template v-if="parseLabReportJson(reportPreview.rawNotes)">
              <div class="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table class="w-full text-left text-xs">
                  <thead>
                    <tr class="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase text-slate-500 font-semibold">
                      <th class="py-2 px-3">Test / Parameter</th>
                      <th class="py-2 px-3">Result</th>
                      <th class="py-2 px-3">Unit</th>
                      <th class="py-2 px-3">Reference Range</th>
                      <th class="py-2 px-3">Flag</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
                    <tr v-for="(r, rIdx) in parseLabReportJson(reportPreview.rawNotes)!.rows" :key="rIdx">
                      <td class="py-2 px-3 font-semibold">{{ r.parameter }}</td>
                      <td class="py-2 px-3 font-mono font-bold">{{ r.value }}</td>
                      <td class="py-2 px-3">{{ r.unit || '—' }}</td>
                      <td class="py-2 px-3 text-slate-500">{{ r.referenceRange || '—' }}</td>
                      <td class="py-2 px-3 font-semibold" :class="String(r.flag || '').toLowerCase() === 'normal' ? 'text-emerald-600' : 'text-rose-600'">{{ r.flag || '—' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-if="parseLabReportJson(reportPreview.rawNotes)!.impression" class="text-xs bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <strong>Impression / Notes:</strong> {{ parseLabReportJson(reportPreview.rawNotes)!.impression }}
              </div>
            </template>
            <div v-else class="whitespace-pre-wrap font-mono text-xs leading-relaxed">{{ reportPreview.textContent }}</div>
          </div>
          <div v-else class="text-center py-10 space-y-3">
            <UIcon name="i-heroicons-document-text" class="w-10 h-10 text-slate-400 mx-auto" />
            <p class="text-xs text-slate-500">Preview not available for this file format.</p>
            <a
              v-if="reportPreview.rawUrl"
              :href="reportPreview.rawUrl"
              target="_blank"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
            >
              Open Document
            </a>
          </div>
        </div>
      </div>
    </div>
    <LabMaterialsModal
      :lab="materialsTargetLab"
      @close="materialsTargetLab = null"
      @updated="fetchLabs"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { parseLabReportJson, printProfessionalLabReport } from '~/utils/lab-report-print';

const { t } = useI18n();
const authStore = useAuthStore();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase || 'http://localhost:4000/api/v1';

// State
const loading = ref(false);
const items = ref<any[]>([]);
const branches = ref<any[]>([]);
const totalItems = ref(0);
const currentPage = ref(1);
const totalPages = ref(1);
const pageSize = 50;

// KPI Counters
const counters = ref({
  all: 0,
  ordered: 0,
  sample_collected: 0,
  report_uploaded: 0,
  reviewed: 0,
});

// Filters
const selectedStatus = ref('all');
const selectedCategory = ref('all');
const selectedBranchId = ref<number | null>(null);
const selectedPaymentStatus = ref('all');
const selectedProvider = ref('all');
const searchQuery = ref('');
const selectedDateRange = ref('all');
const customStartDate = ref('');
const customEndDate = ref('');
let debounceTimer: any = null;

// Modal 1: Update Lab State
const isUpdateModalOpen = ref(false);
const selectedLab = ref<any>(null);
const savingUpdate = ref(false);
const reportInputMode = ref<'create' | 'upload'>('create');
const updateForm = ref({
  status: 'ordered',
  reportUrl: '',
  reportFileName: '',
  clinicalNotes: '',
  doctorReview: '',
  billingAmount: 0,
  paymentStatus: 'pending',
  paymentMethod: 'cash',
});

const isReportPreviewOpen = ref(false);
const reportPreview = ref({
  testName: '',
  fileName: '',
  rawUrl: '',
  displayUrl: '',
  textContent: '',
  rawNotes: '',
  labObj: null as any,
  type: 'other' as 'image' | 'pdf' | 'text' | 'other',
  isBlob: false,
});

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
  if (!rawUrl && lab.clinicalNotes) {
    let formattedText = lab.clinicalNotes;
    try {
      const parsed = JSON.parse(lab.clinicalNotes);
      if (parsed && parsed.format === 'lab_report_v1' && Array.isArray(parsed.rows)) {
        const lines = parsed.rows.map((r: any) => {
          const valPart = [r.value, r.unit].filter(Boolean).join(' ');
          const refPart = r.referenceRange ? ` (Ref: ${r.referenceRange})` : '';
          const flagPart = r.flag ? ` [${r.flag}]` : '';
          return `${r.parameter || 'Parameter'}: ${valPart || '—'}${refPart}${flagPart}`;
        });
        if (parsed.impression) {
          lines.push('', `Impression: ${parsed.impression}`);
        }
        formattedText = lines.join('\n');
      }
    } catch {
      // Plain text report
    }
    reportPreview.value = {
      testName: lab.testName || '',
      fileName: 'Created Lab Report',
      rawUrl: '',
      displayUrl: '',
      textContent: formattedText,
      rawNotes: lab.clinicalNotes || '',
      labObj: lab,
      type: 'text',
      isBlob: false,
    };
    isReportPreviewOpen.value = true;
    return;
  }
  const fileName = lab.reportFileName || (rawUrl.startsWith('data:') ? 'Lab_Report' : rawUrl.split('/').pop() || 'Lab_Report');

  if (isImageReport(rawUrl, fileName)) {
    reportPreview.value = {
      testName: lab.testName || '',
      fileName,
      rawUrl,
      displayUrl: rawUrl,
      textContent: '',
      rawNotes: '',
      labObj: lab,
      type: 'image',
      isBlob: false,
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
      textContent: '',
      rawNotes: '',
      labObj: lab,
      type: 'pdf',
      isBlob,
    };
  } else {
    reportPreview.value = {
      testName: lab.testName || '',
      fileName,
      rawUrl,
      displayUrl: rawUrl,
      textContent: '',
      rawNotes: '',
      labObj: lab,
      type: 'other',
      isBlob: false,
    };
  }
  isReportPreviewOpen.value = true;
}

function printCurrentRegisterLabReport() {
  const lab = reportPreview.value.labObj;
  const docName = lab?.case?.treatingDoctor?.name
    ? `Dr. ${String(lab.case.treatingDoctor.name).replace(/^Dr\.?\s*/i, '')}`
    : null;
  printProfessionalLabReport({
    testName: reportPreview.value.testName,
    clinicalNotes: reportPreview.value.rawNotes,
    doctorReview: lab?.doctorReview,
    reportDate: lab?.updatedAt || lab?.orderedAt,
    caseId: lab?.caseId,
    patientName: lab?.case?.patient?.name,
    patientCode: lab?.case?.patient?.patientCode,
    patientPhone: lab?.case?.patient?.mobileNorm,
    doctorName: docName,
    hospitalName: lab?.case?.branch?.name,
    hospitalAddress: lab?.case?.branch?.address,
  });
}

function closeReportPreview() {
  if (reportPreview.value.isBlob && reportPreview.value.displayUrl) {
    URL.revokeObjectURL(reportPreview.value.displayUrl);
  }
  isReportPreviewOpen.value = false;
}

// Modal 2: Order Lab State
const isOrderModalOpen = ref(false);
const savingOrder = ref(false);
const materialsTargetLab = ref<any | null>(null);
const caseSearchQuery = ref('');
const caseSearchResults = ref<any[]>([]);
const selectedCaseInfo = ref<any>(null);
const isSearchingCases = ref(false);
const hasSearchedCases = ref(false);
let caseSearchTimer: any = null;

const labTestsCatalog = ref<any[]>([]);

const orderForm = ref({
  caseId: '',
  testName: '',
  category: 'blood_test',
  provider: 'in_house',
  billingAmount: 0,
  sacCode: '999312',
  gstRate: 0,
  paymentStatus: 'pending',
  clinicalNotes: '',
});

function setDateRangeFilter(range: string) {
  selectedDateRange.value = range;
  if (range !== 'custom') {
    currentPage.value = 1;
    fetchLabs();
  }
}

function applyCustomDateFilter() {
  if (customStartDate.value && customEndDate.value) {
    if (customStartDate.value > customEndDate.value) {
      const temp = customStartDate.value;
      customStartDate.value = customEndDate.value;
      customEndDate.value = temp;
    }
    currentPage.value = 1;
    fetchLabs();
  }
}

function getDateParams(): { startDate?: string; endDate?: string } {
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
    const day = d.getDay();
    const diff = d.getDate() - (day === 0 ? 6 : day - 1);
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

function handleFileUpload(e: Event) {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  updateForm.value.reportFileName = file.name;
  if (!updateForm.value.status || updateForm.value.status === 'ordered' || updateForm.value.status === 'sample_collected') {
    updateForm.value.status = 'report_uploaded';
  }
  const reader = new FileReader();
  reader.onload = () => {
    updateForm.value.reportUrl = reader.result as string;
  };
  reader.readAsDataURL(file);
}

function searchCasesForOrder() {
  if (caseSearchTimer) clearTimeout(caseSearchTimer);
  const q = caseSearchQuery.value.trim();
  if (q.length < 2) {
    caseSearchResults.value = [];
    hasSearchedCases.value = false;
    isSearchingCases.value = false;
    return;
  }
  isSearchingCases.value = true;
  caseSearchTimer = setTimeout(async () => {
    try {
      const res = await $fetch<any>(`${apiBase}/cases`, {
        params: { search: q, pageSize: 10 },
        headers: authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {},
      credentials: 'include',
      });
      caseSearchResults.value = res?.cases || res?.items || [];
      hasSearchedCases.value = true;
    } catch {
      caseSearchResults.value = [];
      hasSearchedCases.value = true;
    } finally {
      isSearchingCases.value = false;
    }
  }, 250);
}

function selectCaseForOrder(c: any) {
  selectedCaseInfo.value = c;
  orderForm.value.caseId = String(c.id);
  caseSearchResults.value = [];
  hasSearchedCases.value = false;
  caseSearchQuery.value = '';
}

function clearSelectedCase() {
  selectedCaseInfo.value = null;
  orderForm.value.caseId = '';
  hasSearchedCases.value = false;
  caseSearchQuery.value = '';
}

function setStatusFilter(status: string) {
  selectedStatus.value = status;
  currentPage.value = 1;
  fetchLabs();
}

function debouncedFetch() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    currentPage.value = 1;
    fetchLabs();
  }, 350);
}

function resetFilters() {
  selectedStatus.value = 'all';
  selectedCategory.value = 'all';
  selectedBranchId.value = null;
  selectedPaymentStatus.value = 'all';
  selectedProvider.value = 'all';
  selectedDateRange.value = 'all';
  customStartDate.value = '';
  customEndDate.value = '';
  searchQuery.value = '';
  currentPage.value = 1;
  fetchLabs();
}

function goToPage(page: number) {
  currentPage.value = page;
  fetchLabs();
}

function formatDate(dateStr: string | null | undefined) {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(dateStr);
  }
}

async function loadBranches() {
  try {
    const res = await $fetch<any>(`${apiBase}/branches`, {
      headers: authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {},
      credentials: 'include',
    });
    branches.value = Array.isArray(res) ? res : res?.data || [];
  } catch (err) {
    console.error('Failed to load branches:', err);
  }
}

async function fetchLabs() {
  loading.value = true;
  try {
    const params: Record<string, any> = {
      page: currentPage.value,
      pageSize,
    };

    if (selectedStatus.value !== 'all') params.status = selectedStatus.value;
    if (selectedCategory.value !== 'all') params.category = selectedCategory.value;
    if (selectedBranchId.value) params.branchId = selectedBranchId.value;
    if (selectedPaymentStatus.value !== 'all') params.paymentStatus = selectedPaymentStatus.value;
    if (selectedProvider.value !== 'all') params.provider = selectedProvider.value;
    if (searchQuery.value.trim()) params.search = searchQuery.value.trim();

    const { startDate, endDate } = getDateParams();
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    const res = await $fetch<any>(`${apiBase}/labs`, {
      params,
      headers: authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {},
      credentials: 'include',
    });

    if (res) {
      items.value = res.items || [];
      totalItems.value = res.total || 0;
      totalPages.value = Math.ceil(totalItems.value / pageSize) || 1;
      if (res.counts) {
        counters.value = {
          all: res.counts.all || 0,
          ordered: res.counts.ordered || 0,
          sample_collected: res.counts.sample_collected || 0,
          report_uploaded: res.counts.report_uploaded || 0,
          reviewed: res.counts.reviewed || 0,
        };
      }
    }
  } catch (err: any) {
    console.error('Failed to load hospital labs register:', err);
  } finally {
    loading.value = false;
  }
}

const parsedStructuredLabReport = computed<{ rows: any[]; impression?: string } | null>(() => {
  const raw = updateForm.value.clinicalNotes;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.format === 'lab_report_v1' && Array.isArray(parsed.rows)) {
      return parsed;
    }
  } catch {}
  return null;
});

function insertLabReportTemplate() {
  const tpl = `Test: ${selectedLab.value?.testName || ''}\nFindings:\n- \nReference Range:\n- \nImpression / Result:\n- `;
  updateForm.value.clinicalNotes = updateForm.value.clinicalNotes
    ? `${updateForm.value.clinicalNotes}\n\n${tpl}`
    : tpl;
  onCreatedReportInput();
}

function onCreatedReportInput() {
  if (
    updateForm.value.clinicalNotes.trim() &&
    (!updateForm.value.status || updateForm.value.status === 'ordered' || updateForm.value.status === 'sample_collected')
  ) {
    updateForm.value.status = 'report_uploaded';
  }
}

function openUpdateModal(lab: any, defaultStatus?: string) {
  selectedLab.value = lab;
  reportInputMode.value = lab.reportUrl ? 'upload' : 'create';
  updateForm.value = {
    status: defaultStatus || lab.status || 'ordered',
    reportUrl: lab.reportUrl || '',
    reportFileName: lab.reportFileName || '',
    clinicalNotes: lab.clinicalNotes || '',
    doctorReview: lab.doctorReview || '',
    billingAmount: Number(lab.billingAmount || 0),
    paymentStatus: lab.paymentStatus || 'pending',
    paymentMethod: lab.paymentMethod || 'cash',
  };
  isUpdateModalOpen.value = true;
}

async function advanceStatus(lab: any, nextStatus: string) {
  try {
    await $fetch(`${apiBase}/labs/${lab.id}`, {
      method: 'PATCH',
      body: { status: nextStatus },
      headers: authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {},
      credentials: 'include',
    });
    fetchLabs();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to update investigation status');
  }
}

async function quickMarkPaid(lab: any) {
  try {
    await $fetch(`${apiBase}/labs/${lab.id}`, {
      method: 'PATCH',
      body: { paymentStatus: 'paid', paymentMethod: 'cash' },
      headers: authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {},
      credentials: 'include',
    });
    fetchLabs();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to record payment');
  }
}

async function submitLabUpdate() {
  if (!selectedLab.value) return;
  savingUpdate.value = true;
  try {
    const payload: any = {
      status: updateForm.value.status,
      billingAmount: Number(updateForm.value.billingAmount),
      paymentStatus: updateForm.value.paymentStatus,
      paymentMethod: updateForm.value.paymentStatus === 'paid' ? updateForm.value.paymentMethod : null,
      reportUrl: updateForm.value.reportUrl || null,
      reportFileName: updateForm.value.reportFileName || (updateForm.value.reportUrl ? updateForm.value.reportUrl.split('/').pop() : null),
      clinicalNotes: updateForm.value.clinicalNotes?.trim() || null,
      doctorReview: updateForm.value.doctorReview || null,
    };

    await $fetch(`${apiBase}/labs/${selectedLab.value.id}`, {
      method: 'PATCH',
      body: payload,
      headers: authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {},
      credentials: 'include',
    });

    isUpdateModalOpen.value = false;
    fetchLabs();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to update investigation');
  } finally {
    savingUpdate.value = false;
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
const pendingTestToAdd = ref('');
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

function addOrderTest() {
  const name = pendingTestToAdd.value;
  if (!name) return;
  pendingTestToAdd.value = '';
  if (isOrderTestSelected(name)) return;
  const found = labTestsCatalog.value.find((lt) => lt.name === name);
  if (!found) return;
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
}

function removeOrderTest(index: number) {
  selectedOrderTests.value.splice(index, 1);
}

async function fetchLabTestsCatalog() {
  try {
    const token = authStore.accessToken;
    const res: any = await $fetch(`${apiBase}/lab-tests`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    labTestsCatalog.value = res?.data || [];
  } catch {
    labTestsCatalog.value = [];
  }
}

const orderPatientMode = ref<'existing' | 'walk_in'>('existing');
const walkInLabForm = ref({
  name: '',
  mobile: '',
});

async function openOrderLabModal() {
  orderPatientMode.value = 'existing';
  walkInLabForm.value = { name: '', mobile: '' };
  labTestPickerSearch.value = '';
  pendingTestToAdd.value = '';
  selectedOrderTests.value = [];
  await fetchLabTestsCatalog();
  selectedCaseInfo.value = null;
  caseSearchQuery.value = '';
  caseSearchResults.value = [];
  orderForm.value = {
    caseId: '',
    testName: '',
    category: 'blood_test',
    provider: 'in_house',
    billingAmount: 0,
    sacCode: '999312',
    gstRate: 0,
    paymentStatus: 'pending',
    clinicalNotes: '',
  };
  isOrderModalOpen.value = true;
}

function buildOrderClinicalNotesForItem(item: SelectedOrderTestItem): string | undefined {
  const plainNotes = (orderForm.value.clinicalNotes || '').trim();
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

async function submitOrderLab() {
  if (orderPatientMode.value === 'existing' && !orderForm.value.caseId) {
    alert('Please select a patient case or switch to Walk-In / Lab Only.');
    return;
  }
  if (orderPatientMode.value === 'walk_in') {
    if (!walkInLabForm.value.name.trim()) {
      alert('Please enter patient name.');
      return;
    }
    if (walkInLabForm.value.mobile.replace(/\D/g, '').length < 6) {
      alert('Please enter a valid mobile number.');
      return;
    }
  }
  if (selectedOrderTests.value.length === 0) {
    alert('Please add at least one test or scan.');
    return;
  }

  savingOrder.value = true;
  try {
    await $fetch(`${apiBase}/labs`, {
      method: 'POST',
      body: {
        ...(orderPatientMode.value === 'walk_in'
          ? {
              walkInPatient: {
                name: walkInLabForm.value.name.trim(),
                mobile: walkInLabForm.value.mobile.trim(),
                branchId: selectedBranchId.value ? Number(selectedBranchId.value) : undefined,
              },
            }
          : { caseId: Number(orderForm.value.caseId) }),
        tests: selectedOrderTests.value.map((item) => ({
          testName: item.testName,
          category: item.category,
          provider: orderForm.value.provider,
          billingAmount: Number(item.billingAmount),
          sacCode: item.sacCode,
          gstRate: Number(item.gstRate),
          paymentStatus: orderForm.value.paymentStatus,
          clinicalNotes: buildOrderClinicalNotesForItem(item),
        })),
      },
      headers: authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {},
      credentials: 'include',
    });

    isOrderModalOpen.value = false;
    fetchLabs();
  } catch (err: any) {
    alert(err.data?.error?.message || err.message || 'Failed to order investigation');
  } finally {
    savingOrder.value = false;
  }
}

function formatLabNotesSummary(raw?: string | null): string {
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.format === 'lab_report_v1' && Array.isArray(parsed.rows)) {
      const testCount = Array.isArray(parsed.tests) && parsed.tests.length > 1 ? `${parsed.tests.length} tests • ` : '';
      const paramSummary = `${testCount}${parsed.rows.length} parameter${parsed.rows.length === 1 ? '' : 's'}`;
      return parsed.impression ? `${parsed.impression} (${paramSummary})` : paramSummary;
    }
  } catch {}
  return `"${raw}"`;
}

function downloadCsv() {
  if (items.value.length === 0) return;
  const headers = ['ID', 'Case ID', 'Patient Name', 'UHID', 'Test Name', 'Category', 'Provider', 'Billing (INR)', 'Payment Status', 'Status', 'Doctor Review', 'Ordered At'];
  const rows = items.value.map((lab: any) => [
    lab.id,
    lab.caseId,
    `"${(lab.case?.patient?.name || '').replace(/"/g, '""')}"`,
    `"${lab.case?.patient?.patientCode || ''}"`,
    `"${(lab.testName || '').replace(/"/g, '""')}"`,
    lab.category,
    lab.provider,
    lab.billingAmount,
    lab.paymentStatus,
    lab.status,
    `"${(lab.doctorReview || '').replace(/"/g, '""')}"`,
    lab.orderedAt,
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `medical-labs-register-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

onMounted(() => {
  loadBranches();
  fetchLabs();
});
</script>
