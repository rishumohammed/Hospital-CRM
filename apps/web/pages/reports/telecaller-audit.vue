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
            <UIcon name="i-heroicons-phone" class="w-4 h-4" />
          </span>
          <span>Telecaller Calling &amp; Conversion Audit</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Staff productivity audit tracking calling volume, unique patient reach, follow-up compliance, and consultation bookings.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || telecallers.length === 0"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[40px] cursor-pointer disabled:opacity-50"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-teal-600" />
          <span>Download CSV</span>
        </button>

        <button
          type="button"
          @click="printCurrentReport"
          class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-slate-900/10 transition-all min-h-[40px] cursor-pointer"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          <span>Print / PDF</span>
        </button>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center justify-between gap-4">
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
        <button
          v-if="isManagingDirector"
          type="button"
          @click="shiftDay(-1)"
          title="View previous day's fresh leads & new calls"
          class="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 min-h-[36px] cursor-pointer whitespace-nowrap"
        >
          ◀ Prev Day
        </button>
      </div>

      <div class="flex items-center gap-3 flex-wrap">
        <div v-if="activePreset === 'custom'" class="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
          <span class="text-slate-400 font-medium">From:</span>
          <input type="date" v-model="customStart" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <span class="text-slate-400 font-medium ml-1">To:</span>
          <input type="date" v-model="customEnd" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <button @click="loadData" class="px-2.5 py-1 rounded-lg bg-teal-600 text-white text-[11px] font-semibold hover:bg-teal-700 ml-1">Apply</button>
        </div>

        <div v-if="isManagingDirector" class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branch:</label>
          <select
            v-model="selectedBranchId"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500 min-h-[36px] cursor-pointer"
          >
            <option :value="null">All Branches</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Report Category Tabs: Clinic vs Product Telecalling vs Order Fulfillment -->
    <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-1 overflow-x-auto">
      <button
        v-if="!isProductOnly"
        type="button"
        @click="activeReportTab = 'clinic'"
        :class="[
          'px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border-b-2 whitespace-nowrap',
          activeReportTab === 'clinic'
            ? 'border-teal-600 text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/30'
            : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
        ]"
      >
        <UIcon name="i-heroicons-user-group" class="w-4 h-4" />
        <span>Clinic Telecalling</span>
        <span class="px-1.5 py-0.5 rounded-full text-[10px] bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300">
          {{ clinicTelecallers.length }}
        </span>
      </button>

      <button
        v-if="!isClinicOnly"
        type="button"
        @click="activeReportTab = 'orders'"
        :class="[
          'px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border-b-2 whitespace-nowrap',
          activeReportTab === 'orders'
            ? 'border-violet-600 text-violet-700 dark:text-violet-300 bg-violet-50/70 dark:bg-violet-950/30'
            : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
        ]"
      >
        <UIcon name="i-heroicons-shopping-bag" class="w-4 h-4" />
        <span>Product Telecalling</span>
        <span class="px-1.5 py-0.5 rounded-full text-[10px] bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300">
          {{ productTotals.ordersConfirmed || 0 }}
        </span>
      </button>

      <button
        v-if="!isClinicOnly && !isProductOnly"
        type="button"
        @click="activeReportTab = 'fulfillment'"
        :class="[
          'px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border-b-2 whitespace-nowrap',
          activeReportTab === 'fulfillment'
            ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/30'
            : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
        ]"
      >
        <UIcon name="i-heroicons-truck" class="w-4 h-4" />
        <span>Order Fulfillment</span>
        <span class="px-1.5 py-0.5 rounded-full text-[10px] bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
          {{ fulfillmentTotals.ordersDispatched || 0 }}
        </span>
      </button>
    </div>

    <!-- CLINIC TAB -->
    <template v-if="activeReportTab === 'clinic'">
      <!-- Clinic KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Fresh Patient Leads</div>
          <div class="text-3xl font-bold text-teal-600 dark:text-teal-400">{{ clinicTotals.freshLeads }}</div>
          <div class="text-[11px] text-slate-500">New patient leads on selected dates</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Follow-ups Logged</div>
          <div class="text-3xl font-bold text-blue-600 dark:text-blue-400">{{ clinicTotals.followUpLogs }}</div>
          <div class="text-[11px] text-slate-500">Follow-up log entries recorded</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Bookings Confirmed</div>
          <div class="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{{ clinicTotals.appointmentsBooked }}</div>
          <div class="text-[11px] text-slate-500">{{ clinicTotals.patientsVisited }} visited</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Leads to Booked</div>
          <div class="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{{ clinicTotals.bookingRatio != null ? `${clinicTotals.bookingRatio}%` : '—' }}</div>
          <div class="text-[11px] text-slate-500">{{ clinicTotals.appointmentsBooked }} booked of {{ clinicTotals.freshLeads }} leads</div>
        </div>
      </div>

      <!-- Clinic Telecalling Table -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-700">
          <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
            Clinic Patient Telecalling &amp; Consultation Conversion
          </h3>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
                <th class="py-3 px-4">Staff Member</th>
                <th class="py-3 px-3">Role</th>
                <th class="py-3 px-3 text-center">Fresh Leads</th>
                <th class="py-3 px-3 text-center">Follow-ups</th>
                <th class="py-3 px-3 text-center text-emerald-600">Booked</th>
                <th class="py-3 px-3 text-center text-blue-600">Visited</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-if="loading">
                <td colspan="6" class="py-12 text-center text-slate-400">
                  <span class="inline-block animate-spin mr-2">⟳</span> Auditing clinic telecaller records...
                </td>
              </tr>
              <tr v-else-if="clinicTelecallers.length === 0">
                <td colspan="6" class="py-12 text-center text-slate-400">
                  No clinic telecaller records found for this period.
                </td>
              </tr>
              <tr
                v-else
                v-for="tc in clinicTelecallers"
                :key="tc.user.id"
                class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
              >
                <td class="py-3 px-4 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  <div class="flex items-center gap-2">
                    <span class="w-6 h-6 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-600 dark:text-teal-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                      {{ tc.user.name.charAt(0) }}
                    </span>
                    <span>{{ tc.user.name }}</span>
                  </div>
                </td>
                <td class="py-3 px-3 text-slate-500 text-[11px] whitespace-nowrap">{{ tc.user.role?.name || tc.user.role?.code }}</td>
                <td class="py-3 px-3 text-center font-bold text-teal-700 dark:text-teal-300">{{ tc.patientLeads ?? 0 }}</td>
                <td class="py-3 px-3 text-center font-bold text-blue-600">{{ tc.clinicFollowUpLogs ?? 0 }}</td>
                <td class="py-3 px-3 text-center font-bold text-emerald-600">{{ tc.appointmentsBooked ?? 0 }}</td>
                <td class="py-3 px-3 text-center font-bold text-blue-600">{{ tc.patientsVisited ?? 0 }}</td>
              </tr>
            </tbody>
            <tfoot v-if="clinicTelecallers.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-slate-100">
              <tr>
                <td colspan="2" class="py-3.5 px-4 uppercase tracking-wider">Clinic Telecalling Total</td>
                <td class="py-3.5 px-3 text-center text-teal-700 dark:text-teal-300">{{ clinicTotals.freshLeads }}</td>
                <td class="py-3.5 px-3 text-center text-blue-600">{{ clinicTotals.followUpLogs }}</td>
                <td class="py-3.5 px-3 text-center text-emerald-600">{{ clinicTotals.appointmentsBooked }}</td>
                <td class="py-3.5 px-3 text-center text-blue-600">{{ clinicTotals.patientsVisited }}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <!-- Clinic Lead & Follow-up Details (Paginated) -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
              Clinic Lead &amp; Follow-up Details
            </h3>
            <p class="text-[11px] text-slate-400 mt-0.5">
              Individual follow-up logs and outcomes recorded in the selected date range.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                @click="setDetailLogType('clinic', 'all')"
                class="px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                :class="clinicDetailState.logType === 'all' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs' : 'text-slate-500 hover:text-slate-700'"
              >
                All
              </button>
              <button
                type="button"
                @click="setDetailLogType('clinic', 'new_lead')"
                class="px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                :class="clinicDetailState.logType === 'new_lead' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-500 hover:text-emerald-700'"
              >
                <span class="w-2 h-2 rounded-full" :class="clinicDetailState.logType === 'new_lead' ? 'bg-white' : 'bg-emerald-500'" />
                <span>New Lead</span>
              </button>
              <button
                type="button"
                @click="setDetailLogType('clinic', 'follow_up')"
                class="px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                :class="clinicDetailState.logType === 'follow_up' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-500 hover:text-indigo-700'"
              >
                <span class="w-2 h-2 rounded-full" :class="clinicDetailState.logType === 'follow_up' ? 'bg-white' : 'bg-indigo-500'" />
                <span>Follow-up</span>
              </button>
            </div>
            <select
              v-model="clinicDetailState.status"
              @change="loadSectionDetails('clinic', 1)"
              aria-label="Filter clinic details by status"
              class="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30 cursor-pointer"
            >
              <option v-for="opt in leadStatusOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
            <span class="text-xs font-semibold text-slate-500">
              {{ clinicDetailState.total }} records
            </span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
                <th class="py-3 px-4">Lead Name</th>
                <th class="py-3 px-3">Phone Number</th>
                <th v-if="detailsIsManager" class="py-3 px-3">Employee</th>
                <th class="py-3 px-3">Status</th>
                <th class="py-3 px-3">Log / Outcome</th>
                <th class="py-3 px-4 text-right">Logged At</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-if="clinicDetailState.loading">
                <td :colspan="detailsIsManager ? 6 : 5" class="py-8 text-center text-slate-400">
                  Loading lead details...
                </td>
              </tr>
              <tr v-else-if="clinicDetailState.items.length === 0">
                <td :colspan="detailsIsManager ? 6 : 5" class="py-8 text-center text-slate-400">
                  No clinic lead activity found for this period.
                </td>
              </tr>
              <tr
                v-else
                v-for="row in clinicDetailState.items"
                :key="'cd-' + row.id"
                class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
              >
                <td class="py-3 px-4 font-bold text-teal-700 dark:text-teal-300 whitespace-nowrap">
                  <div class="flex items-center gap-2">
                    <span
                      :title="row.entryType === 'new_lead' ? 'New Lead (First Touch)' : 'Follow-up Log'"
                      class="w-2.5 h-2.5 rounded-full shrink-0"
                      :class="row.entryType === 'new_lead' ? 'bg-emerald-500' : 'bg-indigo-500'"
                    />
                    <NuxtLink :to="`/leads/${row.leadId || row.id}`" class="hover:underline">{{ row.name }}</NuxtLink>
                  </div>
                </td>
                <td class="py-3 px-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">{{ row.phone }}</td>
                <td v-if="detailsIsManager" class="py-3 px-3 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">{{ row.employeeName }}</td>
                <td class="py-3 px-3 whitespace-nowrap">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 capitalize">
                    {{ String(row.status || '').replace(/_/g, ' ') }}
                  </span>
                </td>
                <td class="py-3 px-3 text-slate-700 dark:text-slate-300 max-w-md">{{ row.logOutcome }}</td>
                <td class="py-3 px-4 text-right text-[11px] text-slate-400 whitespace-nowrap">{{ row.loggedAt }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="clinicDetailState.totalPages > 1" class="px-4 py-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
          <span>Page {{ clinicDetailState.page }} of {{ clinicDetailState.totalPages }}</span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="clinicDetailState.page <= 1"
              @click="loadSectionDetails('clinic', clinicDetailState.page - 1)"
              class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              :disabled="clinicDetailState.page >= clinicDetailState.totalPages"
              @click="loadSectionDetails('clinic', clinicDetailState.page + 1)"
              class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- PRODUCT TELECALLING TAB -->
    <template v-else-if="activeReportTab === 'orders'">
      <!-- Product Telecalling KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Fresh Product Leads</div>
          <div class="text-3xl font-bold text-violet-600 dark:text-violet-400">{{ productTotals.freshLeads }}</div>
          <div class="text-[11px] text-slate-500">New product leads on selected dates</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Follow-ups Logged</div>
          <div class="text-3xl font-bold text-blue-600 dark:text-blue-400">{{ productTotals.followUpLogs }}</div>
          <div class="text-[11px] text-slate-500">Product follow-up log entries</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Orders Confirmed</div>
          <div class="text-3xl font-bold text-purple-600 dark:text-purple-400">{{ productTotals.ordersConfirmed }}</div>
          <div class="text-[11px] text-slate-500">Orders created in period</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Order Conv %</div>
          <div class="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{{ productTotals.orderConvRatio != null ? `${productTotals.orderConvRatio}%` : '—' }}</div>
          <div class="text-[11px] text-slate-500">{{ productTotals.ordersConfirmed }} orders of {{ productTotals.freshLeads }} leads</div>
        </div>
      </div>

      <!-- Table 1: Product Telecalling -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
              Product Telecalling &amp; Order Confirmation
            </h3>
            <p class="text-[11px] text-slate-400 mt-0.5">
              Tracks product leads, follow-up logs, and orders confirmed by the telecalling team.
            </p>
          </div>
          <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
            Telecalling Team
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
                <th class="py-3 px-4">Staff Member</th>
                <th class="py-3 px-3">Role</th>
                <th class="py-3 px-3 text-center">Product Leads</th>
                <th class="py-3 px-3 text-center">Follow-ups</th>
                <th class="py-3 px-3 text-center text-purple-600">Orders Confirmed</th>
                <th class="py-3 px-3 text-center text-violet-600">Order Conv %</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-if="loading">
                <td colspan="6" class="py-10 text-center text-slate-400">
                  <span class="inline-block animate-spin mr-2">⟳</span> Loading product telecalling records...
                </td>
              </tr>
              <tr v-else-if="productTelecallers.length === 0">
                <td colspan="6" class="py-10 text-center text-slate-400">
                  No product telecalling records found for this period.
                </td>
              </tr>
              <tr
                v-else
                v-for="tc in productTelecallers"
                :key="'prod-' + tc.user.id"
                class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
              >
                <td class="py-3 px-4 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  <div class="flex items-center gap-2">
                    <span class="w-6 h-6 rounded-full bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                      {{ tc.user.name.charAt(0) }}
                    </span>
                    <span>{{ tc.user.name }}</span>
                  </div>
                </td>
                <td class="py-3 px-3 text-slate-500 text-[11px] whitespace-nowrap">{{ tc.user.role?.name || tc.user.role?.code }}</td>
                <td class="py-3 px-3 text-center font-bold text-violet-700 dark:text-violet-300">{{ tc.productLeads ?? 0 }}</td>
                <td class="py-3 px-3 text-center font-bold text-blue-600">{{ tc.productFollowUpLogs ?? 0 }}</td>
                <td class="py-3 px-3 text-center font-bold text-purple-600">{{ tc.ordersConfirmed ?? 0 }}</td>
                <td class="py-3 px-3 text-center font-bold text-violet-600">{{ tc.orderConvRatio != null ? `${tc.orderConvRatio}%` : '—' }}</td>
              </tr>
            </tbody>
            <tfoot v-if="productTelecallers.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-slate-100">
              <tr>
                <td colspan="2" class="py-3.5 px-4 uppercase tracking-wider">Product Telecalling Total</td>
                <td class="py-3.5 px-3 text-center text-violet-700 dark:text-violet-300">{{ productTotals.freshLeads }}</td>
                <td class="py-3.5 px-3 text-center text-blue-600">{{ productTotals.followUpLogs }}</td>
                <td class="py-3.5 px-3 text-center text-purple-600">{{ productTotals.ordersConfirmed }}</td>
                <td class="py-3.5 px-3 text-center text-violet-600">{{ productTotals.orderConvRatio != null ? `${productTotals.orderConvRatio}%` : '—' }}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <!-- Product Lead & Follow-up Details (Paginated) -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
              Product Lead &amp; Follow-up Details
            </h3>
            <p class="text-[11px] text-slate-400 mt-0.5">
              Individual product follow-up logs and outcomes recorded in the selected date range.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                @click="setDetailLogType('product', 'all')"
                class="px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                :class="productDetailState.logType === 'all' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs' : 'text-slate-500 hover:text-slate-700'"
              >
                All
              </button>
              <button
                type="button"
                @click="setDetailLogType('product', 'new_lead')"
                class="px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                :class="productDetailState.logType === 'new_lead' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-500 hover:text-emerald-700'"
              >
                <span class="w-2 h-2 rounded-full" :class="productDetailState.logType === 'new_lead' ? 'bg-white' : 'bg-emerald-500'" />
                <span>New Lead</span>
              </button>
              <button
                type="button"
                @click="setDetailLogType('product', 'follow_up')"
                class="px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                :class="productDetailState.logType === 'follow_up' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-500 hover:text-indigo-700'"
              >
                <span class="w-2 h-2 rounded-full" :class="productDetailState.logType === 'follow_up' ? 'bg-white' : 'bg-indigo-500'" />
                <span>Follow-up</span>
              </button>
            </div>
            <select
              v-model="productDetailState.status"
              @change="loadSectionDetails('product', 1)"
              aria-label="Filter product details by status"
              class="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30 cursor-pointer"
            >
              <option v-for="opt in leadStatusOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
            <span class="text-xs font-semibold text-slate-500">
              {{ productDetailState.total }} records
            </span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
                <th class="py-3 px-4">Lead Name</th>
                <th class="py-3 px-3">Phone Number</th>
                <th v-if="detailsIsManager" class="py-3 px-3">Employee</th>
                <th class="py-3 px-3">Status</th>
                <th class="py-3 px-3">Log / Outcome</th>
                <th class="py-3 px-4 text-right">Logged At</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-if="productDetailState.loading">
                <td :colspan="detailsIsManager ? 6 : 5" class="py-8 text-center text-slate-400">
                  Loading product lead details...
                </td>
              </tr>
              <tr v-else-if="productDetailState.items.length === 0">
                <td :colspan="detailsIsManager ? 6 : 5" class="py-8 text-center text-slate-400">
                  No product lead activity found for this period.
                </td>
              </tr>
              <tr
                v-else
                v-for="row in productDetailState.items"
                :key="'pd-' + row.id"
                class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
              >
                <td class="py-3 px-4 font-bold text-violet-700 dark:text-violet-300 whitespace-nowrap">
                  <div class="flex items-center gap-2">
                    <span
                      :title="row.entryType === 'new_lead' ? 'New Lead (First Touch)' : 'Follow-up Log'"
                      class="w-2.5 h-2.5 rounded-full shrink-0"
                      :class="row.entryType === 'new_lead' ? 'bg-emerald-500' : 'bg-indigo-500'"
                    />
                    <NuxtLink :to="`/leads/${row.leadId || row.id}`" class="hover:underline">{{ row.name }}</NuxtLink>
                  </div>
                </td>
                <td class="py-3 px-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">{{ row.phone }}</td>
                <td v-if="detailsIsManager" class="py-3 px-3 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">{{ row.employeeName }}</td>
                <td class="py-3 px-3 whitespace-nowrap">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 capitalize">
                    {{ String(row.status || '').replace(/_/g, ' ') }}
                  </span>
                </td>
                <td class="py-3 px-3 text-slate-700 dark:text-slate-300 max-w-md">{{ row.logOutcome }}</td>
                <td class="py-3 px-4 text-right text-[11px] text-slate-400 whitespace-nowrap">{{ row.loggedAt }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="productDetailState.totalPages > 1" class="px-4 py-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
          <span>Page {{ productDetailState.page }} of {{ productDetailState.totalPages }}</span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="productDetailState.page <= 1"
              @click="loadSectionDetails('product', productDetailState.page - 1)"
              class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              :disabled="productDetailState.page >= productDetailState.totalPages"
              @click="loadSectionDetails('product', productDetailState.page + 1)"
              class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <!-- Order Fulfillment Team -->
    </template>

    <!-- ORDER FULFILLMENT TAB -->
    <template v-else>
      <!-- Fulfillment KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Orders Packed</div>
          <div class="text-3xl font-bold text-blue-600 dark:text-blue-400">{{ fulfillmentTotals.ordersPacked }}</div>
          <div class="text-[11px] text-slate-500">Packed in selected period</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Orders Dispatched</div>
          <div class="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{{ fulfillmentTotals.ordersDispatched }}</div>
          <div class="text-[11px] text-slate-500">Handed over to courier</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Orders Delivered</div>
          <div class="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{{ fulfillmentTotals.ordersDelivered }}</div>
          <div class="text-[11px] text-slate-500">Completed deliveries</div>
        </div>

        <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Avg Dispatch Time</div>
          <div class="text-3xl font-bold text-slate-800 dark:text-slate-100">{{ fulfillmentTotals.avgDispatchHours != null ? `${fulfillmentTotals.avgDispatchHours}h` : '—' }}</div>
          <div class="text-[11px] text-slate-500">From order creation to dispatch</div>
        </div>
      </div>

      <!-- Order Fulfillment Team Table -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
              Order Fulfillment Team (Packing &amp; Dispatch)
            </h3>
            <p class="text-[11px] text-slate-400 mt-0.5">
              Tracks orders packed, dispatched, and delivered by the fulfillment team.
            </p>
          </div>
          <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
            Fulfillment Team
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
                <th class="py-3 px-4">Staff Member</th>
                <th class="py-3 px-3">Role</th>
                <th class="py-3 px-3 text-center text-blue-600">Orders Packed</th>
                <th class="py-3 px-3 text-center text-indigo-600">Orders Dispatched</th>
                <th class="py-3 px-3 text-center text-emerald-600">Orders Delivered</th>
                <th class="py-3 px-3 text-center text-slate-500">Avg Dispatch Time</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-if="loading">
                <td colspan="6" class="py-10 text-center text-slate-400">
                  <span class="inline-block animate-spin mr-2">⟳</span> Loading fulfillment records...
                </td>
              </tr>
              <tr v-else-if="fulfillmentStaff.length === 0">
                <td colspan="6" class="py-10 text-center text-slate-400">
                  No order fulfillment activity found for this period.
                </td>
              </tr>
              <tr
                v-else
                v-for="st in fulfillmentStaff"
                :key="'ful-' + st.user.id"
                class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
              >
                <td class="py-3 px-4 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  <div class="flex items-center gap-2">
                    <span class="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                      {{ st.user.name.charAt(0) }}
                    </span>
                    <span>{{ st.user.name }}</span>
                  </div>
                </td>
                <td class="py-3 px-3 text-slate-500 text-[11px] whitespace-nowrap">{{ st.user.role?.name || st.user.role?.code }}</td>
                <td class="py-3 px-3 text-center font-bold text-blue-600">{{ st.ordersPacked ?? 0 }}</td>
                <td class="py-3 px-3 text-center font-bold text-indigo-600">{{ st.ordersDispatched ?? 0 }}</td>
                <td class="py-3 px-3 text-center font-bold text-emerald-600">{{ st.ordersDelivered ?? 0 }}</td>
                <td class="py-3 px-3 text-center font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  {{ st.avgDispatchHours != null ? `${st.avgDispatchHours}h` : '—' }}
                </td>
              </tr>
            </tbody>
            <tfoot v-if="fulfillmentStaff.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-slate-100">
              <tr>
                <td colspan="2" class="py-3.5 px-4 uppercase tracking-wider">Fulfillment Total</td>
                <td class="py-3.5 px-3 text-center text-blue-600">{{ fulfillmentTotals.ordersPacked }}</td>
                <td class="py-3.5 px-3 text-center text-indigo-600">{{ fulfillmentTotals.ordersDispatched }}</td>
                <td class="py-3.5 px-3 text-center text-emerald-600">{{ fulfillmentTotals.ordersDelivered }}</td>
                <td class="py-3.5 px-3 text-center font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  {{ fulfillmentTotals.avgDispatchHours != null ? `${fulfillmentTotals.avgDispatchHours}h` : '—' }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <!-- Order Fulfillment Details (Paginated) -->
      <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
              Order Fulfillment Details
            </h3>
            <p class="text-[11px] text-slate-400 mt-0.5">
              Individual orders packed, dispatched, or delivered in the selected date range.
            </p>
          </div>
          <span class="text-xs font-semibold text-slate-500">
            {{ fulfillmentDetailState.total }} records
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
                <th class="py-3 px-4">Order #</th>
                <th class="py-3 px-3">Customer</th>
                <th class="py-3 px-3">Phone Number</th>
                <th v-if="detailsIsManager" class="py-3 px-3">Employee</th>
                <th class="py-3 px-3">Status</th>
                <th class="py-3 px-3">Fulfillment Note / Tracking</th>
                <th class="py-3 px-4 text-right">Updated At</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr v-if="fulfillmentDetailState.loading">
                <td :colspan="detailsIsManager ? 7 : 6" class="py-8 text-center text-slate-400">
                  Loading fulfillment details...
                </td>
              </tr>
              <tr v-else-if="fulfillmentDetailState.items.length === 0">
                <td :colspan="detailsIsManager ? 7 : 6" class="py-8 text-center text-slate-400">
                  No order fulfillment activity found for this period.
                </td>
              </tr>
              <tr
                v-else
                v-for="row in fulfillmentDetailState.items"
                :key="'fd-' + row.id"
                class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
              >
                <td class="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                  <NuxtLink :to="`/orders/${row.id}`" class="hover:underline">{{ row.orderNumber }}</NuxtLink>
                </td>
                <td class="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">{{ row.name }}</td>
                <td class="py-3 px-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">{{ row.phone }}</td>
                <td v-if="detailsIsManager" class="py-3 px-3 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">{{ row.employeeName }}</td>
                <td class="py-3 px-3 whitespace-nowrap">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 capitalize">
                    {{ String(row.status || '').replace(/_/g, ' ') }}
                  </span>
                </td>
                <td class="py-3 px-3 text-slate-700 dark:text-slate-300 max-w-md">{{ row.logOutcome }}</td>
                <td class="py-3 px-4 text-right text-[11px] text-slate-400 whitespace-nowrap">{{ row.loggedAt }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="fulfillmentDetailState.totalPages > 1" class="px-4 py-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
          <span>Page {{ fulfillmentDetailState.page }} of {{ fulfillmentDetailState.totalPages }}</span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="fulfillmentDetailState.page <= 1"
              @click="loadSectionDetails('fulfillment', fulfillmentDetailState.page - 1)"
              class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              :disabled="fulfillmentDetailState.page >= fulfillmentDetailState.totalPages"
              @click="loadSectionDetails('fulfillment', fulfillmentDetailState.page + 1)"
              class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import { useAuthStore } from '~/stores/auth';
import { exportToCsv, printCurrentReport, getDateRangePresets } from '~/utils/export-helpers';

const api = useApi();
const authStore = useAuthStore();

const userRoleCode = computed(() => {
  const u = authStore.user as any;
  return String((typeof u?.role === 'object' && u?.role?.code) ? u.role.code : (u?.roleCode || u?.role || '')).toLowerCase();
});
const isClinicOnly = computed(() => ['support_telecaller', 'caller', 'counselor', 'receptionist'].includes(userRoleCode.value));
const isProductOnly = computed(() => ['product_sales_executive', 'product_caller'].includes(userRoleCode.value));
const isManagingDirector = computed(() => ['owner', 'admin', 'super_admin', 'managing_director'].includes(userRoleCode.value));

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
  { key: 'custom', label: 'Custom' },
];

const activeReportTab = ref<'clinic' | 'orders' | 'fulfillment'>(isProductOnly.value ? 'orders' : 'clinic');
const detailsIsManager = ref(false);
const leadStatusOptions = [
  { value: 'all', label: 'All Statuses' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'appointment_booked', label: 'Appointment Booked' },
  { value: 'not_reachable', label: 'Not Reachable' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'converted', label: 'Converted' },
];
const clinicDetailState = ref({ items: [] as any[], page: 1, totalPages: 1, total: 0, loading: false, logType: 'all' as 'all' | 'new_lead' | 'follow_up', status: 'all' });
const productDetailState = ref({ items: [] as any[], page: 1, totalPages: 1, total: 0, loading: false, logType: 'all' as 'all' | 'new_lead' | 'follow_up', status: 'all' });
const fulfillmentDetailState = ref({ items: [] as any[], page: 1, totalPages: 1, total: 0, loading: false });
const telecallers = ref<any[]>([]);
const clinicTelecallers = ref<any[]>([]);
const productTelecallers = ref<any[]>([]);
const fulfillmentStaff = ref<any[]>([]);

const clinicTotals = ref({
  totalCalls: 0,
  newCalls: 0,
  followUpCalls: 0,
  followUpLogs: 0,
  freshLeads: 0,
  uniqueLeadsContacted: 0,
  effectiveLeads: 0,
  callbacksDue: 0,
  callbacksDone: 0,
  appointmentsBooked: 0,
  patientsVisited: 0,
  callbackCompliance: null as number | null,
  bookingRatio: null as number | null,
  leadsToVisitRatio: null as number | null,
});

const productTotals = ref({
  totalCalls: 0,
  newCalls: 0,
  followUpCalls: 0,
  followUpLogs: 0,
  freshLeads: 0,
  uniqueLeadsContacted: 0,
  effectiveLeads: 0,
  callbacksDue: 0,
  callbacksDone: 0,
  ordersConfirmed: 0,
  callbackCompliance: null as number | null,
  orderConvRatio: null as number | null,
});

const fulfillmentTotals = ref({
  ordersPacked: 0,
  ordersDispatched: 0,
  ordersDelivered: 0,
  avgDispatchHours: null as number | null,
});

const totals = ref({
  totalCalls: 0,
  newCalls: 0,
  followUpCalls: 0,
  freshLeads: 0,
  patientLeads: 0,
  productLeads: 0,
  uniqueLeadsContacted: 0,
  effectiveLeads: 0,
  callbacksDue: 0,
  callbacksDone: 0,
  appointmentsBooked: 0,
  patientsVisited: 0,
  callbackCompliance: 0,
  bookingRatio: 0,
  visitRatio: 0,
  leadsToVisitRatio: 0,
  ordersConfirmed: 0,
  orderConvRatio: 0,
  ordersPacked: 0,
  ordersDispatched: 0,
  ordersDelivered: 0,
  avgDispatchHours: null as number | null,
});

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

function shiftDay(delta: number) {
  const baseStr = customStart.value || new Date().toISOString().split('T')[0];
  const d = new Date(`${baseStr}T12:00:00`);
  d.setDate(d.getDate() + delta);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const target = `${y}-${m}-${day}`;
  activePreset.value = 'custom';
  customStart.value = target;
  customEnd.value = target;
  loadData();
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
    if (selectedBranchId.value) query.branchId = selectedBranchId.value;

    const res = await api.get('/reports/business/telecaller-audit', { params: query });
    telecallers.value = res.telecallers || [];
    totals.value = res.totals || totals.value;
    clinicTelecallers.value = res.clinicTelecallers || [];
    clinicTotals.value = res.clinicTotals || clinicTotals.value;
    productTelecallers.value = res.productTelecallers || [];
    productTotals.value = res.productTotals || productTotals.value;
    fulfillmentStaff.value = res.fulfillmentStaff || [];
    fulfillmentTotals.value = res.fulfillmentTotals || fulfillmentTotals.value;

    await Promise.all([
      loadSectionDetails('clinic', 1),
      loadSectionDetails('product', 1),
      loadSectionDetails('fulfillment', 1),
    ]);
  } catch (err) {
    console.error('Failed to load telecaller audit report:', err);
  } finally {
    loading.value = false;
  }
}

function setDetailLogType(section: 'clinic' | 'product', logType: 'all' | 'new_lead' | 'follow_up') {
  const targetState = section === 'clinic' ? clinicDetailState : productDetailState;
  targetState.value.logType = logType;
  loadSectionDetails(section, 1);
}

async function loadSectionDetails(section: 'clinic' | 'product' | 'fulfillment', page = 1) {
  const targetState =
    section === 'clinic'
      ? clinicDetailState
      : section === 'product'
      ? productDetailState
      : fulfillmentDetailState;

  targetState.value.loading = true;
  try {
    const query: any = { section, page, pageSize: 15 };
    if (section !== 'fulfillment') {
      query.logType = (targetState.value as any).logType || 'all';
      const statusVal = (targetState.value as any).status;
      if (statusVal && statusVal !== 'all') {
        query.status = statusVal;
      }
    }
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
    if (selectedBranchId.value) query.branchId = selectedBranchId.value;

    const res = await api.get('/reports/business/telecaller-audit/details', { params: query });
    detailsIsManager.value = Boolean(res.isManager);
    targetState.value.items = res.items || [];
    targetState.value.page = res.pagination?.page || page;
    targetState.value.totalPages = res.pagination?.totalPages || 1;
    targetState.value.total = res.pagination?.total || 0;
  } catch (err) {
    console.error(`Failed to load ${section} details:`, err);
  } finally {
    targetState.value.loading = false;
  }
}

function downloadCsv() {
  if (activeReportTab.value === 'clinic') {
    const headers = [
      'Staff Name',
      'Role',
      'Fresh Leads',
      'Follow-ups',
      'Booked',
      'Visited',
    ];
    const exportRows = clinicTelecallers.value.map((t) => [
      t.user.name,
      t.user.role?.name || t.user.role?.code,
      t.patientLeads ?? 0,
      t.clinicFollowUpLogs ?? 0,
      t.appointmentsBooked ?? 0,
      t.patientsVisited ?? 0,
    ]);
    exportRows.push([
      'CLINIC TELECALLING TOTAL',
      'All Roles',
      clinicTotals.value.freshLeads,
      clinicTotals.value.followUpLogs,
      clinicTotals.value.appointmentsBooked,
      clinicTotals.value.patientsVisited,
    ]);
    exportToCsv(`Samads_Elements_Clinic_Telecalling_${activePreset.value}.csv`, headers, exportRows);
    return;
  }

  if (activeReportTab.value === 'orders') {
    const headers = [
      'Staff Name',
      'Role',
      'Product Leads',
      'Follow-ups',
      'Orders Confirmed',
      'Order Conv %',
    ];
    const exportRows = productTelecallers.value.map((t) => [
      t.user.name,
      t.user.role?.name || t.user.role?.code,
      t.productLeads ?? 0,
      t.productFollowUpLogs ?? 0,
      t.ordersConfirmed ?? 0,
      t.orderConvRatio != null ? `${t.orderConvRatio}%` : '—',
    ]);
    exportRows.push([
      'PRODUCT TELECALLING TOTAL',
      'All Roles',
      productTotals.value.freshLeads,
      productTotals.value.followUpLogs,
      productTotals.value.ordersConfirmed,
      productTotals.value.orderConvRatio != null ? `${productTotals.value.orderConvRatio}%` : '—',
    ]);
    exportToCsv(`Samads_Elements_Product_Telecalling_${activePreset.value}.csv`, headers, exportRows);
    return;
  }

  const headers = [
    'Staff Name',
    'Role',
    'Orders Packed',
    'Orders Dispatched',
    'Orders Delivered',
    'Avg Dispatch (hrs)',
  ];
  const exportRows = fulfillmentStaff.value.map((st) => [
    st.user.name,
    st.user.role?.name || st.user.role?.code,
    st.ordersPacked ?? 0,
    st.ordersDispatched ?? 0,
    st.ordersDelivered ?? 0,
    st.avgDispatchHours != null ? `${st.avgDispatchHours}h` : '—',
  ]);
  exportRows.push([
    'FULFILLMENT TOTAL',
    'All Roles',
    fulfillmentTotals.value.ordersPacked,
    fulfillmentTotals.value.ordersDispatched,
    fulfillmentTotals.value.ordersDelivered,
    fulfillmentTotals.value.avgDispatchHours != null ? `${fulfillmentTotals.value.avgDispatchHours}h` : '—',
  ]);
  exportToCsv(`Samads_Elements_Order_Fulfillment_${activePreset.value}.csv`, headers, exportRows);
}

onMounted(() => {
  loadBranches();
  selectPreset('this_month');
});
</script>

