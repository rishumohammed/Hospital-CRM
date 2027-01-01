import { prisma } from '../../database/client';
import { parseBoundaryInTz } from '../../utils/date';
import {
  round2,
  CreateExpenseInput,
  CreateExpenseHeaderInput,
  UpdateExpenseHeaderInput,
} from '@hospital-crm/shared';
import { FinanceUserContext } from './invoice.service';
import { getUserBranchWhere, UserContext } from '../rbac/scope';

async function generateExpenseNumber(tx: any): Promise<string> {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `EXP-${ym}-`;
  const last = await tx.accountExpense.findFirst({
    where: { expenseNumber: { startsWith: prefix } },
    orderBy: { id: 'desc' },
    select: { expenseNumber: true },
  });
  let nextSeq = 1;
  if (last?.expenseNumber) {
    const parts = last.expenseNumber.split('-');
    const parsed = parseInt(parts[parts.length - 1] || '0', 10);
    if (!isNaN(parsed)) nextSeq = parsed + 1;
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

export async function getAccountsSummary(
  filters: {
    branchId?: number;
    fromDate?: string;
    toDate?: string;
    direction?: string;
    paymentMethod?: string;
    search?: string;
  },
  user?: UserContext
) {
  let paymentWhere: any = {
    invoice: { status: { not: 'void' } },
  };
  let expenseWhere: any = {};
  let invoiceWhere: any = {
    status: { not: 'void' },
    balanceDue: { gt: 0 },
  };

  const branchWhere = user ? getUserBranchWhere(user, filters.branchId) : filters.branchId;
  if (branchWhere !== undefined) {
    paymentWhere.branchId = branchWhere;
    expenseWhere.branchId = branchWhere;
    invoiceWhere.branchId = branchWhere;
  }

  if (filters.fromDate || filters.toDate) {
    paymentWhere.paymentDate = {};
    expenseWhere.expenseDate = {};
    invoiceWhere.issueDate = {};
    if (filters.fromDate) {
      const start = parseBoundaryInTz(filters.fromDate, false);
      paymentWhere.paymentDate.gte = start;
      expenseWhere.expenseDate.gte = start;
      invoiceWhere.issueDate.gte = start;
    }
    if (filters.toDate) {
      const end = parseBoundaryInTz(filters.toDate, true);
      paymentWhere.paymentDate.lte = end;
      expenseWhere.expenseDate.lte = end;
      invoiceWhere.issueDate.lte = end;
    }
  }

  if (filters.paymentMethod && filters.paymentMethod !== 'all') {
    paymentWhere.paymentMethod = filters.paymentMethod;
    expenseWhere.paymentMethod = filters.paymentMethod;
  }

  if (filters.direction === 'inflow') {
    paymentWhere.paymentType = 'payment';
    expenseWhere = { id: -1 };
  } else if (filters.direction === 'outflow') {
    paymentWhere.paymentType = 'refund';
    invoiceWhere = { id: -1 };
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim();
    if (paymentWhere.id !== -1) {
      paymentWhere.OR = [
        { receiptNumber: { contains: q } },
        { referenceNumber: { contains: q } },
        { invoice: { partyName: { contains: q } } },
        { invoice: { invoiceNumber: { contains: q } } },
      ];
    }
    if (expenseWhere.id !== -1) {
      expenseWhere.OR = [
        { expenseNumber: { contains: q } },
        { vendorName: { contains: q } },
        { referenceNumber: { contains: q } },
        { category: { contains: q } },
      ];
    }
    if (invoiceWhere.id !== -1) {
      invoiceWhere.OR = [
        { invoiceNumber: { contains: q } },
        { partyName: { contains: q } },
        { partyPhone: { contains: q } },
      ];
    }
  }
  const [payments, expenses, openInvoices] = await Promise.all([
    prisma.payment.findMany({
      where: paymentWhere,
      select: { amount: true, paymentMethod: true, paymentType: true },
    }),
    prisma.accountExpense.findMany({
      where: expenseWhere,
      select: { amount: true, category: true, paymentMethod: true },
    }),
    prisma.invoice.findMany({
      where: invoiceWhere,
      select: { id: true, balanceDue: true, issueDate: true, dueDate: true },
    }),
  ]);

  let totalInflows = 0;
  let totalRefunds = 0;
  const methodBreakdown: Record<string, number> = {
    cash: 0,
    upi: 0,
    card: 0,
    bank_transfer: 0,
    cheque: 0,
    cod: 0,
  };

  for (const p of payments) {
    const amt = Number(p.amount || 0);
    if (p.paymentType === 'refund') {
      totalRefunds += amt;
    } else {
      totalInflows += amt;
      methodBreakdown[p.paymentMethod] = round2((methodBreakdown[p.paymentMethod] || 0) + amt);
    }
  }

  let totalExpenses = 0;
  const expenseByCategory: Record<string, number> = {};
  for (const e of expenses) {
    const amt = Number(e.amount || 0);
    totalExpenses += amt;
    expenseByCategory[e.category] = round2((expenseByCategory[e.category] || 0) + amt);
  }

  const totalOutflows = round2(totalExpenses + totalRefunds);
  const netBalance = round2(totalInflows - totalOutflows);

  // Receivable Aging (0-30, 31-60, 60+ days based on dueDate or issueDate)
  const now = new Date().getTime();
  const aging = {
    current: 0,
    days1to30: 0,
    days31to60: 0,
    days60Plus: 0,
    totalReceivable: 0,
  };

  for (const inv of openInvoices) {
    const due = Number(inv.balanceDue || 0);
    aging.totalReceivable = round2(aging.totalReceivable + due);
    const refDate = inv.dueDate ? new Date(inv.dueDate).getTime() : new Date(inv.issueDate).getTime();
    const diffDays = Math.floor((now - refDate) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) {
      aging.current = round2(aging.current + due);
    } else if (diffDays <= 30) {
      aging.days1to30 = round2(aging.days1to30 + due);
    } else if (diffDays <= 60) {
      aging.days31to60 = round2(aging.days31to60 + due);
    } else {
      aging.days60Plus = round2(aging.days60Plus + due);
    }
  }

  return {
    totalInflows: round2(totalInflows),
    totalExpenses: round2(totalExpenses),
    totalRefunds: round2(totalRefunds),
    totalOutflows,
    netBalance,
    totalReceivable: aging.totalReceivable,
    methodBreakdown,
    expenseByCategory,
    aging,
  };
}

export async function getAccountsLedger(
  filters: {
    branchId?: number;
    direction?: 'all' | 'inflow' | 'outflow';
    paymentMethod?: string;
    fromDate?: string;
    toDate?: string;
    search?: string;
  },
  user?: UserContext
) {
  const paymentWhere: any = {
    invoice: { status: { not: 'void' } },
  };
  const expenseWhere: any = {};

  const branchWhere = user ? getUserBranchWhere(user, filters.branchId) : filters.branchId;
  if (branchWhere !== undefined) {
    paymentWhere.branchId = branchWhere;
    expenseWhere.branchId = branchWhere;
  }
  if (filters.paymentMethod && filters.paymentMethod !== 'all') {
    paymentWhere.paymentMethod = filters.paymentMethod;
    expenseWhere.paymentMethod = filters.paymentMethod;
  }
  if (filters.fromDate || filters.toDate) {
    paymentWhere.paymentDate = {};
    expenseWhere.expenseDate = {};
    if (filters.fromDate) {
      const start = parseBoundaryInTz(filters.fromDate, false);
      paymentWhere.paymentDate.gte = start;
      expenseWhere.expenseDate.gte = start;
    }
    if (filters.toDate) {
      const end = parseBoundaryInTz(filters.toDate, true);
      paymentWhere.paymentDate.lte = end;
      expenseWhere.expenseDate.lte = end;
    }
  }
  const q = filters.search?.trim() || '';
  if (q) {
    paymentWhere.OR = [
      { receiptNumber: { contains: q } },
      { referenceNumber: { contains: q } },
      { invoice: { partyName: { contains: q } } },
      { invoice: { invoiceNumber: { contains: q } } },
    ];
    expenseWhere.OR = [
      { expenseNumber: { contains: q } },
      { vendorName: { contains: q } },
      { referenceNumber: { contains: q } },
      { category: { contains: q } },
    ];
  }

  const [payments, expenses] = await Promise.all([
    filters.direction === 'outflow'
      ? Promise.resolve([])
      : prisma.payment.findMany({
          where: paymentWhere,
          orderBy: { paymentDate: 'desc' },
          take: 250,
          include: {
            branch: { select: { id: true, name: true } },
            invoice: { select: { id: true, invoiceNumber: true, partyName: true, invoiceType: true } },
            recordedBy: { select: { id: true, name: true } },
          },
        }),
    filters.direction === 'inflow'
      ? Promise.resolve([])
      : prisma.accountExpense.findMany({
          where: expenseWhere,
          orderBy: { expenseDate: 'desc' },
          take: 250,
          include: {
            branch: { select: { id: true, name: true } },
            recordedBy: { select: { id: true, name: true } },
          },
        }),
  ]);

  const entries = [
    ...payments.map((p) => ({
      id: `PAY-${p.id}`,
      rawId: p.id,
      entryType: 'payment' as const,
      direction: p.paymentType === 'refund' ? ('outflow' as const) : ('inflow' as const),
      refNumber: p.receiptNumber,
      date: p.paymentDate,
      partyName: p.invoice.partyName,
      category: p.paymentType === 'refund' ? 'refund' : p.invoice.invoiceType,
      invoiceId: p.invoice.id,
      invoiceNumber: p.invoice.invoiceNumber,
      paymentMethod: p.paymentMethod,
      referenceNumber: p.referenceNumber,
      amount: round2(Number(p.amount)),
      notes: p.notes,
      branchName: p.branch.name,
      recordedByName: p.recordedBy.name,
    })),
    ...expenses.map((e) => ({
      id: `EXP-${e.id}`,
      rawId: e.id,
      entryType: 'expense' as const,
      direction: 'outflow' as const,
      refNumber: e.expenseNumber,
      date: e.expenseDate,
      partyName: e.vendorName,
      category: e.category,
      invoiceId: null,
      invoiceNumber: null,
      paymentMethod: e.paymentMethod,
      referenceNumber: e.referenceNumber,
      amount: round2(Number(e.amount)),
      notes: e.notes,
      branchName: e.branch.name,
      recordedByName: e.recordedBy.name,
    })),
  ];

  entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return { data: entries };
}

export async function createAccountExpense(input: CreateExpenseInput, user: FinanceUserContext) {
  return prisma.$transaction(async (tx) => {
    let branchId = input.branchId || user.branchId || user.branchIds?.[0];
    if (!branchId) {
      const firstBranch = await tx.branch.findFirst({
        where: { archivedAt: null },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      branchId = firstBranch?.id;
    }
    if (!branchId) {
      const err: any = new Error('No active branch found');
      err.statusCode = 400;
      throw err;
    }

    let resolvedCategory = input.category?.trim() || 'Other';
    let resolvedHeaderId: number | null = input.expenseHeaderId || null;

    if (resolvedHeaderId) {
      const header = await tx.expenseHeader.findUnique({ where: { id: resolvedHeaderId } });
      if (!header) {
        const err: any = new Error('Selected expense header not found');
        err.statusCode = 404;
        throw err;
      }
      resolvedCategory = header.name;
    }

    const expenseNumber = await generateExpenseNumber(tx);
    return tx.accountExpense.create({
      data: {
        expenseNumber,
        branchId,
        expenseHeaderId: resolvedHeaderId,
        category: resolvedCategory,
        vendorName: input.vendorName.trim(),
        amount: round2(Number(input.amount)),
        paymentMethod: input.paymentMethod,
        referenceNumber: input.referenceNumber || null,
        expenseDate: input.expenseDate ? new Date(input.expenseDate) : new Date(),
        notes: input.notes || null,
        recordedById: user.id,
      },
      include: {
        expenseHeader: { select: { id: true, name: true, code: true } },
      },
    });
  });
}

export async function deleteAccountExpense(id: number, user?: UserContext) {
  const branchWhere = user ? getUserBranchWhere(user) : undefined;
  const existing = await prisma.accountExpense.findFirst({
    where: {
      id,
      ...(branchWhere !== undefined ? { branchId: branchWhere } : {}),
    },
  });
  if (!existing) {
    const err: any = new Error('Expense entry not found or access denied');
    err.statusCode = 404;
    throw err;
  }
  await prisma.accountExpense.delete({ where: { id } });
  return { deleted: true };
}

export async function listExpenses(
  filters: {
    branchId?: number;
    expenseHeaderId?: number;
    category?: string;
    paymentMethod?: string;
    fromDate?: string;
    toDate?: string;
    search?: string;
  },
  user?: UserContext
) {
  const where: any = {};
  const branchWhere = user ? getUserBranchWhere(user, filters.branchId) : filters.branchId;
  if (branchWhere !== undefined) where.branchId = branchWhere;
  if (filters.expenseHeaderId) where.expenseHeaderId = Number(filters.expenseHeaderId);
  if (filters.category && filters.category !== 'all') where.category = filters.category;
  if (filters.paymentMethod && filters.paymentMethod !== 'all') where.paymentMethod = filters.paymentMethod;
  if (filters.fromDate || filters.toDate) {
    where.expenseDate = {};
    if (filters.fromDate) where.expenseDate.gte = parseBoundaryInTz(filters.fromDate, false);
    if (filters.toDate) where.expenseDate.lte = parseBoundaryInTz(filters.toDate, true);
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { expenseNumber: { contains: q } },
      { vendorName: { contains: q } },
      { category: { contains: q } },
      { referenceNumber: { contains: q } },
    ];
  }

  const items = await prisma.accountExpense.findMany({
    where,
    orderBy: [{ expenseDate: 'desc' }, { id: 'desc' }],
    take: 250,
    include: {
      branch: { select: { id: true, name: true } },
      expenseHeader: { select: { id: true, name: true, code: true } },
      recordedBy: { select: { id: true, name: true } },
    },
  });

  let totalAmount = 0;
  const byHeader: Record<string, number> = {};
  for (const item of items) {
    const amt = Number(item.amount || 0);
    totalAmount += amt;
    const key = item.expenseHeader?.name || item.category || 'Other';
    byHeader[key] = round2((byHeader[key] || 0) + amt);
  }

  return {
    data: items,
    summary: {
      count: items.length,
      totalAmount: round2(totalAmount),
      byHeader,
    },
  };
}

const DEFAULT_EXPENSE_HEADERS = [
  { name: 'Vendor Payout', code: 'vendor_payout', description: 'Supplier and medicine vendor payments', sortOrder: 1 },
  { name: 'Medical Supplies', code: 'supplies', description: 'Clinic consumables and herbs/materials', sortOrder: 2 },
  { name: 'Salaries & Stipends', code: 'salaries', description: 'Staff salaries, doctor payouts, and stipends', sortOrder: 3 },
  { name: 'Utilities', code: 'utilities', description: 'Electricity, water, internet, and phone bills', sortOrder: 4 },
  { name: 'Rent', code: 'rent', description: 'Clinic and warehouse rent', sortOrder: 5 },
  { name: 'Marketing', code: 'marketing', description: 'Ads, campaigns, and promotional spend', sortOrder: 6 },
  { name: 'Other', code: 'other', description: 'Miscellaneous operational expenses', sortOrder: 7 },
];

export async function listExpenseHeaders(includeInactive = false) {
  const count = await prisma.expenseHeader.count();
  if (count === 0) {
    await prisma.expenseHeader.createMany({
      data: DEFAULT_EXPENSE_HEADERS,
      skipDuplicates: true,
    });
  }

  return prisma.expenseHeader.findMany({
    where: includeInactive ? {} : { active: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { expenses: true } } },
  });
}

export async function createExpenseHeader(input: CreateExpenseHeaderInput) {
  const name = input.name.trim();
  const code = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `header_${Date.now()}`;
  return prisma.expenseHeader.create({
    data: {
      name,
      code,
      description: input.description || null,
      active: input.active ?? true,
      sortOrder: input.sortOrder ?? 0,
    },
  });
}

export async function updateExpenseHeader(id: number, input: UpdateExpenseHeaderInput) {
  const existing = await prisma.expenseHeader.findUnique({ where: { id } });
  if (!existing) {
    const err: any = new Error('Expense header not found');
    err.statusCode = 404;
    throw err;
  }
  return prisma.expenseHeader.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    },
  });
}

export async function deleteExpenseHeader(id: number) {
  const existing = await prisma.expenseHeader.findUnique({
    where: { id },
    include: { _count: { select: { expenses: true } } },
  });
  if (!existing) {
    const err: any = new Error('Expense header not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing._count.expenses > 0) {
    return prisma.expenseHeader.update({
      where: { id },
      data: { active: false },
    });
  }
  await prisma.expenseHeader.delete({ where: { id } });
  return { deleted: true };
}

