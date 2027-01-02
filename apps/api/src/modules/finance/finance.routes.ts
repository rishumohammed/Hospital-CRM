import { FastifyPluginAsync } from 'fastify';
import {
  Permissions,
  createInvoiceSchema,
  updateInvoiceSchema,
  voidInvoiceSchema,
  recordPaymentSchema,
  createExpenseSchema,
  createExpenseHeaderSchema,
  updateExpenseHeaderSchema,
} from '@hospital-crm/shared';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import {
  listInvoices,
  getInvoiceById,
  getInvoiceSourceOptions,
  createInvoice,
  updateInvoice,
  voidInvoice,
  recordInvoicePayment,
} from './invoice.service';
import {
  getAccountsSummary,
  getAccountsLedger,
  createAccountExpense,
  deleteAccountExpense,
  listExpenses,
  listExpenseHeaders,
  createExpenseHeader,
  updateExpenseHeader,
  deleteExpenseHeader,
} from './accounts.service';
import {
  listVendors,
  getVendorById,
  createVendor,
  updateVendor,
  archiveVendor,
  recordVendorPayment,
  deleteVendorPayment,
} from './vendor.service';

export const financeRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.register(async (authGroup) => {
    authGroup.addHook('preHandler', authenticate);

    // ==================== INVOICES ====================

    authGroup.get(
      '/invoices',
      { preHandler: [requirePermission(Permissions.INVOICE_VIEW)] },
      async (req, reply) => {
        const query = req.query as Record<string, string>;
        const result = await listInvoices(
          {
            page: query.page ? Number(query.page) : 1,
            pageSize: query.pageSize ? Number(query.pageSize) : 20,
            status: query.status,
            invoiceType: query.invoiceType,
            branchId: query.branchId ? Number(query.branchId) : undefined,
            fromDate: query.fromDate,
            toDate: query.toDate,
            search: query.search,
          },
          req.user! as any
        );
        return reply.send(result);
      }
    );

    authGroup.get(
      '/invoices/sources',
      { preHandler: [requirePermission(Permissions.INVOICE_CREATE)] },
      async (req, reply) => {
        const query = req.query as { type?: string; search?: string };
        const options = await getInvoiceSourceOptions(query.type || 'order', query.search);
        return reply.send({ data: options });
      }
    );

    authGroup.get(
      '/invoices/:id',
      { preHandler: [requirePermission(Permissions.INVOICE_VIEW)] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const invoiceId = parseInt(id, 10);
        if (isNaN(invoiceId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid invoice ID' } });
        }
        const invoice = await getInvoiceById(invoiceId);
        return reply.send(invoice);
      }
    );

    authGroup.post(
      '/invoices',
      { preHandler: [requirePermission(Permissions.INVOICE_CREATE)] },
      async (req, reply) => {
        const parsed = createInvoiceSchema.safeParse(req.body);
        if (!parsed.success) {
          const first = parsed.error.errors[0];
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: first ? `${first.path.join('.') || 'field'}: ${first.message}` : 'Invalid invoice payload',
              details: parsed.error.format(),
            },
          });
        }
        const invoice = await createInvoice(parsed.data, req.user! as any);
        return reply.status(201).send(invoice);
      }
    );

    authGroup.patch(
      '/invoices/:id',
      { preHandler: [requirePermission(Permissions.INVOICE_EDIT)] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const invoiceId = parseInt(id, 10);
        if (isNaN(invoiceId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid invoice ID' } });
        }
        const parsed = updateInvoiceSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: 'Invalid update payload', details: parsed.error.format() },
          });
        }
        const updated = await updateInvoice(invoiceId, parsed.data);
        return reply.send(updated);
      }
    );

    authGroup.post(
      '/invoices/:id/void',
      { preHandler: [requirePermission(Permissions.INVOICE_VOID)] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const invoiceId = parseInt(id, 10);
        if (isNaN(invoiceId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid invoice ID' } });
        }
        const parsed = voidInvoiceSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: { code: 'VALIDATION_ERROR', message: parsed.error.errors[0]?.message || 'Void reason required' },
          });
        }
        const voided = await voidInvoice(invoiceId, parsed.data.reason);
        return reply.send(voided);
      }
    );

    authGroup.post(
      '/invoices/:id/payments',
      { preHandler: [requirePermission(Permissions.PAYMENT_RECORD)] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const invoiceId = parseInt(id, 10);
        if (isNaN(invoiceId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid invoice ID' } });
        }
        const parsed = recordPaymentSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid payment payload',
            },
          });
        }
        const result = await recordInvoicePayment(invoiceId, parsed.data, req.user! as any);
        return reply.status(201).send(result);
      }
    );

    // ==================== ACCOUNTS & LEDGER ====================

    authGroup.get(
      '/accounts/summary',
      { preHandler: [requirePermission(Permissions.ACCOUNTS_VIEW)] },
      async (req, reply) => {
        const query = req.query as Record<string, string>;
        const summary = await getAccountsSummary(
          {
            branchId: query.branchId ? Number(query.branchId) : undefined,
            fromDate: query.fromDate,
            toDate: query.toDate,
            direction: query.direction,
            paymentMethod: query.paymentMethod,
            search: query.search,
          },
          req.user
        );
        return reply.send(summary);
      }
    );

    authGroup.get(
      '/accounts/ledger',
      { preHandler: [requirePermission(Permissions.ACCOUNTS_VIEW)] },
      async (req, reply) => {
        const query = req.query as Record<string, string>;
        const ledger = await getAccountsLedger(
          {
            branchId: query.branchId ? Number(query.branchId) : undefined,
            direction: (query.direction as any) || 'all',
            paymentMethod: query.paymentMethod,
            fromDate: query.fromDate,
            toDate: query.toDate,
            search: query.search,
          },
          req.user
        );
        return reply.send(ledger);
      }
    );

    authGroup.post(
      '/accounts/expenses',
      { preHandler: [requirePermission([Permissions.EXPENSE_MANAGE, Permissions.ACCOUNTS_MANAGE])] },
      async (req, reply) => {
        const parsed = createExpenseSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid expense payload',
            },
          });
        }
        const expense = await createAccountExpense(parsed.data, req.user! as any);
        return reply.status(201).send(expense);
      }
    );

    authGroup.delete(
      '/accounts/expenses/:id',
      { preHandler: [requirePermission([Permissions.EXPENSE_MANAGE, Permissions.ACCOUNTS_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const expenseId = parseInt(id, 10);
        if (isNaN(expenseId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid expense ID' } });
        }
        const result = await deleteAccountExpense(expenseId, req.user);
        return reply.send(result);
      }
    );

    authGroup.get(
      '/accounts/expenses',
      { preHandler: [requirePermission([Permissions.EXPENSE_VIEW, Permissions.ACCOUNTS_VIEW])] },
      async (req, reply) => {
        const query = req.query as Record<string, string>;
        const result = await listExpenses(
          {
            branchId: query.branchId ? Number(query.branchId) : undefined,
            expenseHeaderId: query.expenseHeaderId ? Number(query.expenseHeaderId) : undefined,
            category: query.category,
            paymentMethod: query.paymentMethod,
            fromDate: query.fromDate,
            toDate: query.toDate,
            search: query.search,
          },
          req.user
        );
        return reply.send(result);
      }
    );

    // ==================== EXPENSE VENDORS & LEDGER ====================

    authGroup.get(
      '/vendors',
      { preHandler: [requirePermission([Permissions.EXPENSE_VIEW, Permissions.ACCOUNTS_VIEW])] },
      async (req, reply) => {
        const query = req.query as Record<string, string>;
        const vendors = await listVendors({
          search: query.search,
          includeArchived: query.includeArchived === 'true',
        });
        return reply.send(vendors);
      }
    );

    authGroup.get(
      '/vendors/:id',
      { preHandler: [requirePermission([Permissions.EXPENSE_VIEW, Permissions.ACCOUNTS_VIEW])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const vendorId = parseInt(id, 10);
        if (isNaN(vendorId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid vendor ID' } });
        }
        const vendor = await getVendorById(vendorId);
        return reply.send(vendor);
      }
    );

    authGroup.post(
      '/vendors',
      { preHandler: [requirePermission([Permissions.EXPENSE_MANAGE, Permissions.ACCOUNTS_MANAGE])] },
      async (req, reply) => {
        const vendor = await createVendor(req.body as any, req.user! as any);
        return reply.status(201).send(vendor);
      }
    );

    authGroup.patch(
      '/vendors/:id',
      { preHandler: [requirePermission([Permissions.EXPENSE_MANAGE, Permissions.ACCOUNTS_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const vendorId = parseInt(id, 10);
        if (isNaN(vendorId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid vendor ID' } });
        }
        const vendor = await updateVendor(vendorId, req.body as any, req.user! as any);
        return reply.send(vendor);
      }
    );

    authGroup.delete(
      '/vendors/:id',
      { preHandler: [requirePermission([Permissions.EXPENSE_MANAGE, Permissions.ACCOUNTS_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const vendorId = parseInt(id, 10);
        if (isNaN(vendorId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid vendor ID' } });
        }
        const result = await archiveVendor(vendorId, req.user! as any);
        return reply.send(result);
      }
    );

    authGroup.post(
      '/vendors/:id/payments',
      { preHandler: [requirePermission([Permissions.EXPENSE_MANAGE, Permissions.ACCOUNTS_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const vendorId = parseInt(id, 10);
        if (isNaN(vendorId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid vendor ID' } });
        }
        const payment = await recordVendorPayment(vendorId, req.body as any, req.user! as any);
        return reply.status(201).send(payment);
      }
    );

    authGroup.delete(
      '/vendors/:id/payments/:paymentId',
      { preHandler: [requirePermission([Permissions.EXPENSE_MANAGE, Permissions.ACCOUNTS_MANAGE])] },
      async (req, reply) => {
        const { id, paymentId } = req.params as { id: string; paymentId: string };
        const vendorId = parseInt(id, 10);
        const pId = parseInt(paymentId, 10);
        if (isNaN(vendorId) || isNaN(pId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid ID' } });
        }
        const result = await deleteVendorPayment(vendorId, pId, req.user! as any);
        return reply.send(result);
      }
    );

    // ==================== EXPENSE HEADERS (SETTINGS) ====================

    authGroup.get('/expense-headers', async (req, reply) => {
      const query = req.query as { includeInactive?: string };
      const headers = await listExpenseHeaders(query.includeInactive === 'true');
      return reply.send({ data: headers });
    });

    authGroup.post(
      '/expense-headers',
      { preHandler: [requirePermission([Permissions.EXPENSE_HEADER_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const parsed = createExpenseHeaderSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid expense header payload',
            },
          });
        }
        const header = await createExpenseHeader(parsed.data);
        return reply.status(201).send(header);
      }
    );

    authGroup.patch(
      '/expense-headers/:id',
      { preHandler: [requirePermission([Permissions.EXPENSE_HEADER_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const headerId = parseInt(id, 10);
        if (isNaN(headerId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid header ID' } });
        }
        const parsed = updateExpenseHeaderSchema.safeParse(req.body);
        if (!parsed.success) {
          return reply.status(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: parsed.error.errors[0]?.message || 'Invalid update payload',
            },
          });
        }
        const updated = await updateExpenseHeader(headerId, parsed.data);
        return reply.send(updated);
      }
    );

    authGroup.delete(
      '/expense-headers/:id',
      { preHandler: [requirePermission([Permissions.EXPENSE_HEADER_MANAGE, Permissions.SETTINGS_MANAGE])] },
      async (req, reply) => {
        const { id } = req.params as { id: string };
        const headerId = parseInt(id, 10);
        if (isNaN(headerId)) {
          return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid header ID' } });
        }
        const result = await deleteExpenseHeader(headerId);
        return reply.send(result);
      }
    );
  });
};
