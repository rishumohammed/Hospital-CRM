import { useAuthStore } from '~/stores/auth';

export default defineNuxtRouteMiddleware((to) => {
  if (to.path === '/login' || to.path === '/') return;

  const authStore = useAuthStore();
  if (!authStore.isAuthenticated || !authStore.user) return;

  const teams = authStore.user.teamCodes || [];
  const hasAny = (perms: string[]) => perms.some((p) => authStore.hasPermission(p));

  const routeRules: Array<{ prefix: string; check: () => boolean }> = [
    { prefix: '/leads', check: () => hasAny(['lead.view', 'product_lead.view']) },
    { prefix: '/follow-ups', check: () => hasAny(['task.view']) },
    { prefix: '/camps', check: () => hasAny(['camp.view', 'camp.manage', 'lead.view', 'task.view']) },
    { prefix: '/reception', check: () => hasAny(['visit.view', 'visit.mark']) },
    { prefix: '/consultation', check: () => hasAny(['case.view', 'opd.view']) },
    { prefix: '/cases/', check: () => hasAny(['case.view', 'opd.view', 'ipd.view', 'aftercare.view', 'pathway.opd_therapy.view']) },
    { prefix: '/cases', check: () => hasAny(['case.view']) },
    { prefix: '/patients', check: () => hasAny(['patient.view', 'case.view', 'lead.view', 'visit.view']) },
    { prefix: '/admission', check: () => hasAny(['ipd.view']) || (hasAny(['case.view']) && teams.includes('admission')) },
    {
      prefix: '/periodic-treatment',
      check: () =>
        hasAny(['pathway.opd_therapy.view', 'opd.view']) ||
        (hasAny(['case.view']) && teams.includes('treatment_followup')),
    },
    { prefix: '/doctor', check: () => hasAny(['opd.view', 'escalation.decide']) },
    { prefix: '/aftercare', check: () => hasAny(['aftercare.view']) || (hasAny(['case.view']) && teams.includes('aftercare')) },
    { prefix: '/labs/purchases', check: () => hasAny(['lab_purchase.view', 'lab_purchase.create', 'lab_purchase.manage', 'lab.view', 'lab.manage']) || teams.includes('labs') },
    { prefix: '/labs/stock', check: () => hasAny(['lab_stock.view', 'lab_stock.manage', 'lab.view', 'lab.manage']) || teams.includes('labs') },
    { prefix: '/labs', check: () => hasAny(['lab.view', 'lab.manage']) || teams.includes('labs') },
    { prefix: '/pharmacy', check: () => hasAny(['pharmacy.view', 'pharmacy.dispense']) || teams.includes('pharmacy') },
    { prefix: '/therapy', check: () => hasAny(['therapy.view', 'therapy.manage']) },
    { prefix: '/physiotherapy', check: () => hasAny(['physio.view', 'physio.manage', 'therapy.view', 'therapy.manage']) },
    { prefix: '/timetable', check: () => hasAny(['therapy.view', 'therapy.manage', 'physio.view', 'physio.manage']) },
    { prefix: '/online-orders', check: () => hasAny(['online_consult_orders.view', 'order.view']) },
    { prefix: '/orders/new', check: () => hasAny(['order.create', 'order.view', 'order.fulfill']) || teams.includes('product_fulfillment') },
    { prefix: '/orders', check: () => hasAny(['order.view', 'order.create', 'order.fulfill', 'online_consult_orders.view']) || teams.includes('product_fulfillment') },
    { prefix: '/suppliers', check: () => hasAny(['supplier.view', 'supplier.manage', 'lab_supplier.view', 'lab_supplier.manage']) },
    { prefix: '/purchases', check: () => hasAny(['purchase.view', 'purchase.create', 'purchase.manage', 'lab_purchase.view', 'lab_purchase.create', 'lab_purchase.manage']) },
    { prefix: '/products/suppliers', check: () => hasAny(['supplier.view', 'supplier.manage']) },
    { prefix: '/products/purchases/new', check: () => hasAny(['purchase.create', 'purchase.manage']) },
    { prefix: '/products/purchases', check: () => hasAny(['purchase.view', 'purchase.create', 'purchase.manage']) },
    { prefix: '/products', check: () => hasAny(['product.view']) },
    { prefix: '/customers', check: () => hasAny(['customer.view']) },
    { prefix: '/invoices/new', check: () => hasAny(['invoice.create']) },
    { prefix: '/invoices', check: () => hasAny(['invoice.view', 'invoice.create']) },
    { prefix: '/expenses', check: () => hasAny(['expense.view', 'expense.manage', 'accounts.view', 'accounts.manage']) },
    { prefix: '/accounts', check: () => hasAny(['accounts.view', 'accounts.manage']) },
    { prefix: '/reports', check: () => hasAny(['report.view', 'finance_report.view', 'product_report.view', 'followup.report', 'order.view']) },
    {
      prefix: '/admin/testimonials',
      check: () => hasAny(['testimonial.manage', 'testimonial.view', 'settings.manage']),
    },
    {
      prefix: '/admin',
      check: () =>
        hasAny([
          'settings.manage',
          'user.manage',
          'role.manage',
          'therapist.manage',
          'doctor.manage',
          'branch.manage',
          'room.manage',
          'pipeline.manage',
          'picklist.manage',
          'therapy_catalog.manage',
          'package.manage',
          'lab_catalog.manage',
          'courier.manage',
          'expense_header.manage',
          'backup.view',
          'backup.manage',
          'audit.view',
        ]),
    },
    { prefix: '/exports', check: () => hasAny(['export.request', 'export.approve']) },
    { prefix: '/audit-logs', check: () => hasAny(['audit.view']) },
  ];

  const matched = routeRules.find((r) => to.path === r.prefix || to.path.startsWith(`${r.prefix}/`));
  if (matched && !matched.check()) {
    return navigateTo('/');
  }
});

