import { prisma } from '../../database/client';
import { UserContext } from '../rbac/scope';
import { logAudit } from '../audit/audit.service';
import { createInvoice } from '../finance/invoice.service';

export async function listCasePackages(caseId: number) {
  const patientCase = await prisma.case.findUnique({
    where: { id: caseId },
    select: {
      leadId: true,
      patient: { select: { mobileNorm: true } },
    },
  });

  const orderOr: any[] = [];
  if (patientCase?.leadId) orderOr.push({ leadId: patientCase.leadId });
  if (patientCase?.patient?.mobileNorm) {
    orderOr.push({ customer: { phoneNorm: patientCase.patient.mobileNorm } });
  }

  const [rows, therapySessions, scheduledVisits, orders, labs] = await Promise.all([
    prisma.casePackage.findMany({
      where: { caseId },
      include: {
        package: {
          include: { items: true },
        },
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
            totalAmount: true,
            paidAmount: true,
            balanceDue: true,
          },
        },
        assignedBy: { select: { id: true, name: true } },
        expenses: {
          orderBy: [{ expenseDate: 'desc' }, { id: 'desc' }],
          include: {
            recordedBy: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }),
    prisma.therapySession.findMany({
      where: { caseId, executionStatus: { not: 'cancelled' } },
      select: { billingAmount: true },
    }),
    prisma.scheduledVisit.findMany({
      where: { caseId, status: { notIn: ['cancelled', 'missed'] } },
      include: {
        therapy: { select: { price: true } },
        schedule: { include: { therapy: { select: { price: true } } } },
      },
    }),
    orderOr.length > 0
      ? prisma.order.findMany({
          where: { status: { not: 'cancelled' }, OR: orderOr },
          select: { totalAmount: true },
        })
      : Promise.resolve([]),
    prisma.labInvestigation.findMany({
      where: { caseId },
      select: { billingAmount: true },
    }),
  ]);

  const therapySessionCost = therapySessions.reduce((s, t) => s + Number(t.billingAmount || 0), 0);
  const visitTherapyCost = scheduledVisits.reduce(
    (s, v) => s + Number(v.therapy?.price ?? v.schedule?.therapy?.price ?? 0),
    0
  );
  const therapyCost = Number((therapySessionCost + visitTherapyCost).toFixed(2));
  const pharmacyCost = Number(orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0).toFixed(2));
  const labCost = Number(labs.reduce((s, l) => s + Number(l.billingAmount || 0), 0).toFixed(2));
  const totalAuto = Number((therapyCost + pharmacyCost + labCost).toFixed(2));

  return rows.map((r) => {
    const totalAmount = Number(r.totalAmount || 0);
    const additionalExpensesTotal = Number(
      r.expenses.reduce((s, e) => s + Number(e.amount || 0), 0).toFixed(2)
    );
    const totalExpenses = Number((totalAuto + additionalExpensesTotal).toFixed(2));
    return {
      ...r,
      dailyRate: Number(r.dailyRate || 0),
      totalAmount,
      gstRate: Number(r.gstRate || 0),
      autoCosts: {
        therapy: therapyCost,
        pharmacy: pharmacyCost,
        labs: labCost,
        totalAuto,
      },
      additionalExpensesTotal,
      totalExpenses,
      netMargin: Number((totalAmount - totalExpenses).toFixed(2)),
    };
  });
}

export async function assignCasePackage(
  caseId: number,
  input: { packageId: number; days: number; notes?: string | null },
  user: UserContext
) {
  const days = Math.max(1, Math.floor(Number(input.days) || 1));

  const [patientCase, pkg] = await Promise.all([
    prisma.case.findFirst({ where: { id: caseId, archivedAt: null } }),
    prisma.treatmentPackage.findUnique({ where: { id: input.packageId } }),
  ]);

  if (!patientCase) {
    const err: any = new Error('Case not found');
    err.statusCode = 404;
    throw err;
  }
  if (!pkg) {
    const err: any = new Error('Treatment package not found');
    err.statusCode = 404;
    throw err;
  }

  const dailyRate = Number(pkg.totalPrice || 0);
  const totalAmount = Number((dailyRate * days).toFixed(2));

  const created = await prisma.casePackage.create({
    data: {
      caseId,
      packageId: pkg.id,
      packageName: pkg.name,
      dailyRate,
      days,
      totalAmount,
      sacCode: pkg.sacCode || '999311',
      gstRate: pkg.gstRate,
      taxInclusive: pkg.taxInclusive,
      notes: input.notes?.trim() || null,
      assignedById: user.id,
    },
  });

  await logAudit(prisma, {
    userId: user.id,
    action: 'CASE_PACKAGE_ASSIGN',
    entity: 'case_package',
    entityId: created.id,
    after: { caseId, packageName: pkg.name, dailyRate, days, totalAmount },
  });

  return created;
}

export async function adjustCasePackageDays(
  casePackageId: number,
  input: { deltaDays?: number; newDays?: number; reason?: string | null },
  user: UserContext
) {
  const existing = await prisma.casePackage.findUnique({
    where: { id: casePackageId },
  });
  if (!existing) {
    const err: any = new Error('Case package not found');
    err.statusCode = 404;
    throw err;
  }

  const nextDays =
    input.newDays !== undefined
      ? Math.max(1, Math.floor(Number(input.newDays)))
      : Math.max(1, existing.days + Math.trunc(Number(input.deltaDays || 0)));

  const dailyRate = Number(existing.dailyRate || 0);
  const nextTotal = Number((dailyRate * nextDays).toFixed(2));

  const updated = await prisma.casePackage.update({
    where: { id: casePackageId },
    data: {
      days: nextDays,
      totalAmount: nextTotal,
    },
  });

  await logAudit(prisma, {
    userId: user.id,
    action: 'CASE_PACKAGE_ADJUST_DAYS',
    entity: 'case_package',
    entityId: casePackageId,
    before: { days: existing.days, totalAmount: Number(existing.totalAmount) },
    after: { days: nextDays, totalAmount: nextTotal, reason: input.reason || null },
  });

  return updated;
}

export async function generateCasePackageInvoice(
  casePackageId: number,
  user: UserContext,
  options?: { billedDays?: number; reason?: string | null }
) {
  const cp = await prisma.casePackage.findUnique({
    where: { id: casePackageId },
    include: {
      case: {
        include: {
          patient: true,
        },
      },
      invoice: true,
    },
  });

  if (!cp) {
    const err: any = new Error('Case package not found');
    err.statusCode = 404;
    throw err;
  }
  if (cp.invoiceId && cp.invoice && cp.invoice.status !== 'void') {
    return cp.invoice;
  }

  let billedDays = cp.days;
  if (options?.billedDays !== undefined && !isNaN(Number(options.billedDays))) {
    billedDays = Math.max(1, Math.floor(Number(options.billedDays)));
  }

  const dailyRate = Number(cp.dailyRate || 0);
  const billedTotal = Number((dailyRate * billedDays).toFixed(2));

  if (billedDays !== cp.days) {
    await prisma.casePackage.update({
      where: { id: cp.id },
      data: {
        days: billedDays,
        totalAmount: billedTotal,
      },
    });
    await logAudit(prisma, {
      userId: user.id,
      action: 'CASE_PACKAGE_ADJUST_DAYS',
      entity: 'case_package',
      entityId: cp.id,
      before: { days: cp.days, totalAmount: Number(cp.totalAmount) },
      after: {
        days: billedDays,
        totalAmount: billedTotal,
        reason: options?.reason || 'Billed actual completed treatment days',
      },
    });
  }

  const invoice = await createInvoice(
    {
      invoiceType: 'case_billing',
      status: 'issued',
      discountAmount: 0,
      isInterState: false,
      caseId: cp.caseId,
      patientId: cp.case.patientId,
      branchId: cp.case.branchId,
      partyName: cp.case.patient.name,
      partyPhone: cp.case.patient.mobileNorm,
      notes: `Treatment Package: ${cp.packageName} (${billedDays} days)${options?.reason ? ` — ${options.reason}` : ''}`,
      items: [
        {
          description: `${cp.packageName} (${billedDays} days @ ₹${dailyRate.toFixed(2)}/day)`,
          hsnSac: cp.sacCode || '999311',
          quantity: billedDays,
          unitPrice: dailyRate,
          discount: 0,
          gstRate: Number(cp.gstRate || 0),
          taxInclusive: cp.taxInclusive,
        },
      ],
    },
    { ...user, role: user.role || '' }
  );

  await prisma.casePackage.update({
    where: { id: cp.id },
    data: { invoiceId: invoice.id },
  });

  return invoice;
}

export async function addCasePackageExpense(
  casePackageId: number,
  input: { category: string; description: string; amount: number; expenseDate?: string | null },
  user: UserContext
) {
  const cp = await prisma.casePackage.findUnique({ where: { id: casePackageId } });
  if (!cp) {
    const err: any = new Error('Case package not found');
    err.statusCode = 404;
    throw err;
  }

  const created = await prisma.casePackageExpense.create({
    data: {
      casePackageId,
      category: input.category || 'other',
      description: input.description.trim(),
      amount: Number(input.amount),
      expenseDate: input.expenseDate ? new Date(input.expenseDate) : new Date(),
      recordedById: user.id,
    },
  });

  return created;
}

export async function deleteCasePackageExpense(expenseId: number) {
  const existing = await prisma.casePackageExpense.findUnique({ where: { id: expenseId } });
  if (!existing) {
    const err: any = new Error('Package expense not found');
    err.statusCode = 404;
    throw err;
  }
  await prisma.casePackageExpense.delete({ where: { id: expenseId } });
  return { success: true };
}

export async function removeCasePackage(casePackageId: number, user: UserContext) {
  const existing = await prisma.casePackage.findUnique({
    where: { id: casePackageId },
    include: { invoice: true },
  });
  if (!existing) {
    const err: any = new Error('Case package not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing.invoiceId && existing.invoice && existing.invoice.status !== 'void') {
    const err: any = new Error('Cannot remove a package that already has an active invoice');
    err.statusCode = 400;
    throw err;
  }
  await prisma.casePackage.delete({ where: { id: casePackageId } });
  await logAudit(prisma, {
    userId: user.id,
    action: 'CASE_PACKAGE_REMOVE',
    entity: 'case_package',
    entityId: casePackageId,
    before: { caseId: existing.caseId, packageName: existing.packageName },
  });
  return { success: true };
}
