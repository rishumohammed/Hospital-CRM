<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-16">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Reports
        </h1>
      </div>

      <!-- Actions & Period Switcher -->
      <div class="flex items-center gap-2.5 sm:gap-3 flex-wrap w-full sm:w-auto justify-between sm:justify-start">
        <!-- Period Toggle (Today vs This Month) -->
        <div class="flex items-center bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl border border-slate-200 dark:border-slate-700 w-full sm:w-auto justify-center">
          <button
            type="button"
            @click="selectPeriod('this_month')"
            :class="[
              'flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-center',
              selectedPeriod === 'this_month'
                ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            ]"
          >
            This Month (MTD)
          </button>
          <button
            type="button"
            @click="selectPeriod('today')"
            :class="[
              'flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-center',
              selectedPeriod === 'today'
                ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            ]"
          >
            Today (Live Pulse)
          </button>
        </div>

        <NuxtLink
          to="/exports"
          class="w-full sm:w-auto justify-center px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[38px]"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-teal-600" />
          <span>Data Exports</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Reports Grid (6 Core Business Pillars with 2x2 Analytical KPIs) -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
      <div
        v-for="report in visibleReports"
        :key="report.id"
        class="group relative flex flex-col justify-between p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 shadow-sm hover:shadow-xl hover:border-teal-500/40 transition-all duration-300"
      >
        <div class="space-y-4">
          <!-- Top Row: Icon & Category Badge -->
          <div class="flex items-start justify-between gap-3">
            <div :class="['w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm', report.iconBg]">
              <UIcon :name="report.icon" class="w-6 h-6" />
            </div>
            <span :class="['px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase', report.badgeClass]">
              {{ report.categoryLabel }}
            </span>
          </div>

          <!-- Report Title -->
          <div>
            <h3 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
              {{ report.title }}
            </h3>
          </div>

          <!-- 2x2 Analytical KPI Grid -->
          <div class="grid grid-cols-2 gap-2.5 pt-1">
            <div
              v-for="cell in getReportCells(report.id)"
              :key="cell.label"
              class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700/60 space-y-0.5"
            >
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">
                {{ cell.label }}
              </div>
              <div :class="['text-base sm:text-lg font-extrabold font-mono leading-tight', cell.colorClass || 'text-slate-900 dark:text-white']">
                {{ loading ? '...' : cell.value }}
              </div>
              <div class="text-[10px] text-slate-400 truncate">
                {{ cell.subtext }}
              </div>
            </div>
          </div>
        </div>

        <!-- Action Button -->
        <div class="pt-5 mt-2">
          <NuxtLink
            :to="report.route"
            class="w-full py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-teal-600 dark:bg-slate-750 dark:hover:bg-teal-600 text-slate-700 hover:text-white dark:text-slate-200 dark:hover:text-white text-xs sm:text-sm font-semibold flex items-center justify-between group/btn transition-all duration-200 shadow-2xs"
          >
            <span>Open Business Ledger</span>
            <UIcon name="i-heroicons-arrow-right" class="w-4 h-4 transform group-hover/btn:translate-x-1 transition-transform" />
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { useApi } from '~/composables/useApi';

const authStore = useAuthStore();
const api = useApi();

const loading = ref(false);
const selectedPeriod = ref<'today' | 'this_month'>('today');

const stats = ref({
  executive: {
    newLeads: 0,
    consultationsAttended: 0,
    consultationsBooked: 0,
    totalCollections: 0,
  },
  clinical: {
    scheduled: 0,
    attended: 0,
    showRate: 0,
    treatmentsConverted: 0,
    deposits: 0,
  },
  telecaller: {
    totalCalls: 0,
    uniqueLeads: 0,
    callbackCompliance: 0,
    freshLeads: 0,
    followUpLogs: 0,
    appointmentsBooked: 0,
    visited: 0,
    leadsToVisitRate: 0,
  },
  therapy: {
    totalCourses: 0,
    avgAttendanceRate: 100,
    highRiskCount: 0,
    onTrackCount: 0,
  },
  pharmacy: {
    totalOrders: 0,
    deliveredOrders: 0,
    pendingOrders: 0,
    grossRevenue: 0,
  },
  marketing: {
    totalLeads: 0,
    bookingRate: 0,
    visitRate: 0,
    totalRevenue: 0,
  },
  gst: {
    invoiceCount: 0,
    taxableAmount: 0,
    totalTax: 0,
    totalAmount: 0,
  },
  dailyBookings: {
    upcomingTotal: 0,
    todayCount: 0,
    tomorrowCount: 0,
    futureCount: 0,
  },
  therapist: {
    totalTherapists: 0,
    totalSessionsDelivered: 0,
    totalScheduled: 0,
    averageRating: 0,
    completionRate: 0,
  },
  physiotherapy: {
    totalTherapists: 0,
    totalSessionsDelivered: 0,
    totalScheduled: 0,
    averageRating: 0,
    completionRate: 0,
  },
});

const userRole = computed(() => {
  const u = authStore.user as any;
  return (typeof u?.role === 'object' && u?.role?.code) ? u.role.code : (u?.roleCode || String(u?.role || ''));
});

const isTelecaller = computed(() => ['support_telecaller', 'caller', 'counselor', 'receptionist'].includes(userRole.value));
const isProductStaff = computed(() => ['product_sales_executive', 'product_caller'].includes(userRole.value));

const reportsList = [
  {
    id: 'executive-mis',
    title: 'Executive Day-Book & Monthly MIS',
    category: 'executive',
    categoryLabel: 'Management MIS',
    icon: 'i-heroicons-chart-bar',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
    route: '/reports/executive-mis',
  },
  {
    id: 'doctor-consultations',
    title: 'Clinical & Doctor Consultations Report',
    category: 'clinical',
    categoryLabel: 'Clinical & OPD',
    icon: 'i-heroicons-heart',
    iconBg: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300',
    route: '/reports/doctor-consultations',
  },
  {
    id: 'telecaller-audit',
    title: 'Telecaller Calling & Conversion Audit',
    category: 'telecaller',
    categoryLabel: 'Support',
    icon: 'i-heroicons-phone',
    iconBg: 'bg-teal-50 dark:bg-teal-950/40 text-teal-600',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300',
    route: '/reports/telecaller-audit',
  },
  {
    id: 'daily-bookings',
    title: 'Upcoming & Daily Bookings Schedule',
    category: 'telecaller',
    categoryLabel: 'Bookings',
    icon: 'i-heroicons-calendar-days',
    iconBg: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300',
    route: '/reports/daily-bookings',
  },
  {
    id: 'camps',
    title: 'Camp & Event Attendance Report',
    category: 'telecaller',
    categoryLabel: 'Camps',
    icon: 'i-heroicons-megaphone',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
    route: '/reports/camps',
  },
  {
    id: 'therapy-adherence',
    title: 'IPD & Therapy Course Adherence',
    category: 'therapy',
    categoryLabel: 'Treatments & IPD',
    icon: 'i-heroicons-building-office-2',
    iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300',
    route: '/reports/therapy-adherence',
  },
  {
    id: 'therapist-performance',
    title: 'Therapist Productivity & Rating Ledger',
    category: 'therapy',
    categoryLabel: 'Staff Productivity',
    icon: 'i-heroicons-sparkles',
    iconBg: 'bg-teal-50 dark:bg-teal-950/40 text-teal-600',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300',
    route: '/reports/therapist-performance',
  },
  {
    id: 'physiotherapy-performance',
    title: 'Physiotherapy Sessions & Productivity',
    category: 'therapy',
    categoryLabel: 'Physiotherapy',
    icon: 'i-heroicons-bolt',
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300',
    route: '/reports/therapist-performance?category=physiotherapy',
  },
  {
    id: 'product-sales',
    title: 'Product & Pharmacy Sales Ledger',
    category: 'pharmacy',
    categoryLabel: 'Pharmacy & Sales',
    icon: 'i-heroicons-shopping-bag',
    iconBg: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600',
    badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300',
    route: '/reports/product-sales',
  },
  {
    id: 'marketing-roi',
    title: 'Marketing Channels & Source ROI',
    category: 'marketing',
    categoryLabel: 'Marketing & ROI',
    icon: 'i-heroicons-megaphone',
    iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300',
    route: '/reports/marketing-roi',
  },
  {
    id: 'gst-summary',
    title: 'GST Tax & GSTR-1 Summary',
    category: 'pharmacy',
    categoryLabel: 'Tax & GST',
    icon: 'i-heroicons-document-text',
    iconBg: 'bg-teal-50 dark:bg-teal-950/40 text-teal-600',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300',
    route: '/reports/gst-summary',
  },
  {
    id: 'financial-year',
    title: 'Financial Year Accounts (Apr–Mar)',
    category: 'executive',
    categoryLabel: 'Financial Year',
    icon: 'i-heroicons-calendar',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
    route: '/reports/financial-year',
  },
];

const visibleReports = computed(() => {
  const hasClinicalReport = authStore.hasPermission('report.view');
  const hasFinanceReport = authStore.hasPermission('finance_report.view') || hasClinicalReport;
  const hasProductReport = authStore.hasPermission('product_report.view') || authStore.hasPermission('order.view');
  const hasFollowupReport = authStore.hasPermission('followup.report');

  return reportsList.filter((r) => {
    if (isTelecaller.value && r.category !== 'telecaller' && r.id !== 'product-sales') {
      return false;
    }
    if (isProductStaff.value && !['pharmacy', 'telecaller'].includes(r.category)) {
      return false;
    }
    if (r.id === 'financial-year' || r.id === 'gst-summary' || r.id === 'executive-mis') {
      return hasFinanceReport;
    }
    if (r.category === 'pharmacy' && !hasProductReport && !hasClinicalReport) return false;
    if (r.category === 'therapy' && !hasFollowupReport && !hasClinicalReport) return false;
    if (['executive', 'clinical', 'telecaller', 'marketing'].includes(r.category) && !hasClinicalReport && !hasProductReport) {
      return false;
    }
    return true;
  });
});

async function loadLandingStats() {
  loading.value = true;
  try {
    const res = await api.get('/reports/business/landing-stats', {
      params: { period: selectedPeriod.value },
    });
    if (res) {
      stats.value = res;
    }
  } catch (err) {
    console.error('Failed to load landing stats:', err);
  } finally {
    loading.value = false;
  }
}

function selectPeriod(period: 'today' | 'this_month') {
  selectedPeriod.value = period;
  loadLandingStats();
}

function getReportCells(id: string) {
  const p = selectedPeriod.value === 'today' ? 'today' : 'this month';

  if (id === 'executive-mis') {
    return [
      { label: 'Inquiries Inflow', value: stats.value.executive.newLeads, subtext: `New ${p}` },
      { label: 'OP Attended', value: stats.value.executive.consultationsAttended, subtext: 'Attended visits', colorClass: 'text-blue-600 dark:text-blue-400' },
      { label: 'OP Booked', value: stats.value.executive.consultationsBooked, subtext: 'Scheduled', colorClass: 'text-amber-600 dark:text-amber-400' },
      { label: 'Collections', value: '₹' + stats.value.executive.totalCollections.toLocaleString('en-IN'), subtext: 'Deposits & sales', colorClass: 'text-emerald-600 dark:text-emerald-400' },
    ];
  }

  if (id === 'doctor-consultations') {
    return [
      { label: 'Scheduled OPD', value: stats.value.clinical.scheduled, subtext: 'Consultations' },
      { label: 'Show Rate', value: `${stats.value.clinical.showRate}%`, subtext: `${stats.value.clinical.attended} attended`, colorClass: 'text-blue-600 dark:text-blue-400' },
      { label: 'Treatments', value: stats.value.clinical.treatmentsConverted, subtext: 'Accepted plans', colorClass: 'text-amber-600 dark:text-amber-400' },
      { label: 'Deposits', value: '₹' + stats.value.clinical.deposits.toLocaleString('en-IN'), subtext: 'Recorded', colorClass: 'text-emerald-600 dark:text-emerald-400' },
    ];
  }

  if (id === 'telecaller-audit') {
    return [
      { label: 'Fresh Leads', value: stats.value.telecaller.freshLeads ?? 0, subtext: `New ${p}` },
      { label: 'Follow-ups', value: stats.value.telecaller.followUpLogs ?? 0, subtext: 'Log entries', colorClass: 'text-indigo-600 dark:text-indigo-400' },
      { label: 'Booked', value: stats.value.telecaller.appointmentsBooked ?? 0, subtext: 'Confirmed', colorClass: 'text-emerald-600 dark:text-emerald-400' },
      { label: 'Visited', value: stats.value.telecaller.visited ?? 0, subtext: 'Consulted', colorClass: 'text-teal-600 dark:text-teal-400' },
    ];
  }

  if (id === 'daily-bookings') {
    const db = stats.value.dailyBookings || { upcomingTotal: 0, todayCount: 0, tomorrowCount: 0, futureCount: 0 };
    return [
      { label: 'All Upcoming', value: db.upcomingTotal, subtext: 'Today & future', colorClass: 'text-sky-600 dark:text-sky-400' },
      { label: 'Today', value: db.todayCount, subtext: 'Pending arrival', colorClass: 'text-blue-600 dark:text-blue-400' },
      { label: 'Tomorrow', value: db.tomorrowCount, subtext: 'Scheduled', colorClass: 'text-indigo-600 dark:text-indigo-400' },
      { label: 'Future Days', value: db.futureCount, subtext: 'After today', colorClass: 'text-teal-600 dark:text-teal-400' },
    ];
  }

  if (id === 'camps') {
    return [
      { label: 'Scope', value: 'All Camps', subtext: 'Active & past camps', colorClass: 'text-emerald-600 dark:text-emerald-400' },
      { label: 'Attendance', value: 'Came / Absent', subtext: 'Per-camp export' },
      { label: 'Repeat Lookup', value: 'By Mobile', subtext: 'Multi-camp attendees', colorClass: 'text-violet-600 dark:text-violet-400' },
      { label: 'Follow-up', value: 'Tracked', subtext: 'Treatment conversions', colorClass: 'text-sky-600 dark:text-sky-400' },
    ];
  }

  if (id === 'therapy-adherence') {
    return [
      { label: 'Active Courses', value: stats.value.therapy.totalCourses, subtext: 'Therapy, Physio & IPD' },
      { label: 'Avg Attendance', value: `${stats.value.therapy.avgAttendanceRate}%`, subtext: 'Course progress', colorClass: 'text-emerald-600 dark:text-emerald-400' },
      { label: 'On-Track', value: stats.value.therapy.onTrackCount, subtext: 'Compliant cases' },
    ];
  }

  if (id === 'therapist-performance' || id === 'physiotherapy-performance') {
    const isPhysio = id === 'physiotherapy-performance';
    const d = (isPhysio ? stats.value.physiotherapy : stats.value.therapist) || {
      totalTherapists: 0,
      totalSessionsDelivered: 0,
      totalScheduled: 0,
      averageRating: 0,
      completionRate: 0,
    };
    return [
      { label: isPhysio ? 'Physio Staff' : 'Active Staff', value: d.totalTherapists ?? 0, subtext: isPhysio ? 'Physiotherapists' : 'Therapists' },
      { label: 'Completion', value: `${d.completionRate ?? 0}%`, subtext: `${d.totalSessionsDelivered ?? 0} delivered`, colorClass: 'text-emerald-600 dark:text-emerald-400' },
      { label: 'Avg Rating', value: d.averageRating > 0 ? `${d.averageRating} ★` : '—', subtext: 'Patient comfort', colorClass: 'text-amber-500' },
      { label: 'Scheduled', value: d.totalScheduled ?? 0, subtext: 'Total sessions', colorClass: 'text-teal-600 dark:text-teal-400' },
    ];
  }

  if (id === 'product-sales') {
    return [
      { label: 'Total Orders', value: stats.value.pharmacy.totalOrders, subtext: 'Placed orders' },
      { label: 'Delivered', value: stats.value.pharmacy.deliveredOrders, subtext: 'Fulfilled', colorClass: 'text-emerald-600 dark:text-emerald-400' },
      { label: 'In-Transit / Open', value: stats.value.pharmacy.pendingOrders, subtext: 'Pending dispatch', colorClass: 'text-amber-600 dark:text-amber-400' },
      { label: 'Gross Revenue', value: '₹' + stats.value.pharmacy.grossRevenue.toLocaleString('en-IN'), subtext: 'Orders volume', colorClass: 'text-purple-600 dark:text-purple-400' },
    ];
  }

  if (id === 'marketing-roi') {
    return [
      { label: 'Total Inquiries', value: stats.value.marketing.totalLeads, subtext: 'Across channels' },
      { label: 'Booking Rate', value: `${stats.value.marketing.bookingRate}%`, subtext: 'Scheduled OPD', colorClass: 'text-blue-600 dark:text-blue-400' },
      { label: 'Footfall Rate', value: `${stats.value.marketing.visitRate}%`, subtext: 'Showed up', colorClass: 'text-emerald-600 dark:text-emerald-400' },
      { label: 'Est. Collections', value: '₹' + stats.value.marketing.totalRevenue.toLocaleString('en-IN'), subtext: 'Total revenue', colorClass: 'text-slate-900 dark:text-slate-100' },
    ];
  }

  if (id === 'financial-year') {
    return [
      { label: 'FY Cycle', value: 'Apr – Mar', subtext: 'Indian Financial Year', colorClass: 'text-teal-600 dark:text-teal-400' },
      { label: 'Quarters', value: 'Q1 – Q4', subtext: 'Quarterly P&L', colorClass: 'text-indigo-600 dark:text-indigo-400' },
      { label: 'Months', value: '12 Months', subtext: 'Cashflow & GST', colorClass: 'text-emerald-600 dark:text-emerald-400' },
      { label: 'Ledger', value: 'Export CSV', subtext: 'Audit ready' },
    ];
  }

  if (id === 'gst-summary') {
    const g = stats.value.gst || { invoiceCount: 0, taxableAmount: 0, totalTax: 0, totalAmount: 0 };
    return [
      { label: 'Taxable Invoices', value: g.invoiceCount, subtext: `Recorded ${p}` },
      { label: 'Taxable Value', value: '₹' + Number(g.taxableAmount || 0).toLocaleString('en-IN'), subtext: 'Base value' },
      { label: 'Total GST', value: '₹' + Number(g.totalTax || 0).toLocaleString('en-IN'), subtext: 'CGST + SGST + IGST', colorClass: 'text-teal-600 dark:text-teal-400' },
      { label: 'Invoice Total', value: '₹' + Number(g.totalAmount || 0).toLocaleString('en-IN'), subtext: 'Gross billed', colorClass: 'text-emerald-600 dark:text-emerald-400' },
    ];
  }

  return [];
}

onMounted(() => {
  loadLandingStats();
});
</script>
