import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { Permissions, bookAppointmentSchema } from '@hospital-crm/shared';
import { authenticate, requirePermission } from '../auth/auth.middleware';
import { prisma } from '../../database/client';
import {
  listOrders,
  getOrderDetails,
  createOrder,
  packOrder,
  dispatchOrder,
  deliverOrder,
  markOutOfStock,
  cancelOrder,
  returnOrder,
  confirmReturnReceived,
  completeOrderRefund,
  exchangeOrderProducts,
  bookAppointmentFromOrder,
  collectOrderPayment,
} from './order.service';
import {
  pushOrderToShiprocket,
  checkCourierServiceability,
  assignShiprocketAwb,
  syncShiprocketTracking,
  handleShiprocketWebhook,
} from './shiprocket.service';

const createOrderSchema = z.object({
  leadId: z.number().int().positive().optional(),
  customerId: z.number().int().positive().optional(),
  recipientName: z.string().optional().default(''),
  phoneNumber: z.string().optional().default(''),
  secondaryPhone: z.string().optional(),
  shippingAddress: z.string().min(3, 'Shipping address is required'),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  customerNotes: z.string().optional(),
  paymentMethod: z.enum(['cod', 'prepaid', 'upi', 'cash', 'card', 'package']).default('cod'),
  paymentStatus: z.enum(['pending', 'paid', 'cod_pending', 'failed']).default('pending'),
  shippingCharge: z.number().nonnegative().optional().default(0),
  discount: z.number().nonnegative().optional().default(0),
  orderChannel: z.enum(['counter_otc', 'counter_rx', 'courier']).optional(),
  instantDispense: z.boolean().optional(),
  externalRxRef: z.string().max(255).optional(),
  branchId: z.number().int().positive().optional(),
  customerGstin: z.string().max(20).optional(),
  items: z.array(
    z.object({
      productId: z.number().int().positive(),
      quantity: z.number().int().positive().default(1),
      unit: z.string().trim().max(30).optional(),
      unitPrice: z.number().nonnegative().optional(),
    })
  ).min(1, 'At least one item is required'),
});

const dispatchOrderSchema = z.object({
  courierPartnerId: z.number().int().positive().optional(),
  courierName: z.string().optional(),
  trackingNumber: z.string().min(1, 'Tracking number (AWB) is required'),
});

const outOfStockSchema = z.object({
  note: z.string().optional(),
  customerInformed: z.boolean().default(false),
  backInStockDueAt: z.string().or(z.date()).optional(),
});

const cancelOrderSchema = z.object({
  reason: z.string().min(1, 'Cancellation reason is required'),
});

export const orderRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', authenticate);

  // 1. List Orders
  const listHandler = async (request: any, reply: any) => {
    const query = request.query as any;
    const result = await listOrders(request.user!, query);
    return reply.send(result);
  };
  fastify.get(
    '/orders',
    {
      preHandler: [requirePermission([Permissions.ORDER_VIEW, Permissions.ONLINE_CONSULT_ORDERS_VIEW, Permissions.PRODUCT_LEAD_VIEW, Permissions.CASE_VIEW, Permissions.PHARMACY_VIEW])],
      schema: { description: 'List orders with pagination, search, and status counters', tags: ['Orders & Fulfillment'] },
    },
    listHandler
  );
  fastify.get('/admin/orders', { preHandler: [requirePermission([Permissions.ORDER_VIEW, Permissions.ONLINE_CONSULT_ORDERS_VIEW, Permissions.PRODUCT_LEAD_VIEW, Permissions.CASE_VIEW, Permissions.PHARMACY_VIEW])] }, listHandler);

  // 2. Get Order Details
  const getDetailsHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const order = await getOrderDetails(parseInt(id, 10), request.user!);
    return reply.send(order);
  };
  fastify.get(
    '/orders/:id',
    {
      preHandler: [requirePermission([Permissions.ORDER_VIEW, Permissions.ONLINE_CONSULT_ORDERS_VIEW, Permissions.PRODUCT_LEAD_VIEW, Permissions.CASE_VIEW, Permissions.PHARMACY_VIEW])],
      schema: {
        description: 'Get full details of an order including items and timeline',
        tags: ['Orders & Fulfillment'],
        params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
      },
    },
    getDetailsHandler
  );
  fastify.get('/admin/orders/:id', { preHandler: [requirePermission([Permissions.ORDER_VIEW, Permissions.ONLINE_CONSULT_ORDERS_VIEW, Permissions.PRODUCT_LEAD_VIEW, Permissions.CASE_VIEW, Permissions.PHARMACY_VIEW])] }, getDetailsHandler);

  // 3. Create Order
  const createHandler = async (request: any, reply: any) => {
    const body = createOrderSchema.parse(request.body);
    try {
      const order = await createOrder(body, request.user!, request.ip, request.headers['user-agent'] as string);
      return reply.status(201).send({
        success: true,
        message: `Order ${order.orderNumber} created successfully.`,
        order,
      });
    } catch (err: any) {
      return reply.status(400).send({
        error: { code: 'ORDER_CREATE_FAILED', message: err.message || 'Failed to create order' },
      });
    }
  };
  fastify.post(
    '/orders',
    {
      preHandler: [requirePermission([Permissions.ORDER_CREATE, Permissions.PRODUCT_LEAD_EDIT, Permissions.PHARMACY_DISPENSE])],
      schema: { description: 'Create a new order (from lead, OTC counter, or standalone for customer)', tags: ['Orders & Fulfillment'] },
    },
    createHandler
  );
  fastify.post('/admin/orders', { preHandler: [requirePermission([Permissions.ORDER_CREATE, Permissions.PRODUCT_LEAD_EDIT, Permissions.PHARMACY_DISPENSE])] }, createHandler);

  // 4. Pack Order
  const packHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const order = await packOrder(parseInt(id, 10), request.user!, request.ip, request.headers['user-agent'] as string);
    return reply.send({
      success: true,
      message: `Order ${order.orderNumber} marked as Packed.`,
      order,
    });
  };
  fastify.patch('/orders/:id/pack', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, packHandler);
  fastify.post('/orders/:id/pack', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, packHandler);
  fastify.patch('/admin/orders/:id/pack', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, packHandler);
  fastify.post('/admin/orders/:id/pack', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, packHandler);

  // 5. Dispatch Order
  const dispatchHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = dispatchOrderSchema.parse(request.body);
    const order = await dispatchOrder(
      parseInt(id, 10),
      body,
      request.user!,
      request.ip,
      request.headers['user-agent'] as string
    );
    return reply.send({
      success: true,
      message: `Order ${order.orderNumber} dispatched via ${order.courierName} (AWB: ${order.trackingNumber}).`,
      order,
    });
  };
  fastify.patch('/orders/:id/dispatch', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, dispatchHandler);
  fastify.post('/orders/:id/dispatch', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, dispatchHandler);
  fastify.patch('/admin/orders/:id/dispatch', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, dispatchHandler);
  fastify.post('/admin/orders/:id/dispatch', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, dispatchHandler);

  // 6. Deliver Order
  const deliverHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const order = await deliverOrder(parseInt(id, 10), request.user!, request.ip, request.headers['user-agent'] as string);
    return reply.send({
      success: true,
      message: `Order ${order.orderNumber} delivered.`,
      order,
    });
  };
  fastify.patch('/orders/:id/deliver', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, deliverHandler);
  fastify.post('/orders/:id/deliver', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, deliverHandler);
  fastify.patch('/admin/orders/:id/deliver', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, deliverHandler);
  fastify.post('/admin/orders/:id/deliver', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, deliverHandler);

  // 7. Mark Out of Stock
  const oosHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = outOfStockSchema.parse(request.body);
    const order = await markOutOfStock(
      parseInt(id, 10),
      body,
      request.user!,
      request.ip,
      request.headers['user-agent'] as string
    );
    return reply.send({
      success: true,
      message: `Order ${order.orderNumber} marked Out of Stock. Follow-up reminder created.`,
      order,
    });
  };
  fastify.patch('/orders/:id/out-of-stock', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, oosHandler);
  fastify.post('/orders/:id/out-of-stock', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, oosHandler);
  fastify.patch('/admin/orders/:id/out-of-stock', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, oosHandler);
  fastify.post('/admin/orders/:id/out-of-stock', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, oosHandler);

  // 8. Cancel Order (pre-dispatch only)
  const cancelHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = cancelOrderSchema.parse(request.body);
    try {
      const order = await cancelOrder(
        parseInt(id, 10),
        body.reason,
        request.user!,
        request.ip,
        request.headers['user-agent'] as string
      );
      return reply.send({
        success: true,
        message:
          order.status === 'refund_pending'
            ? `Order ${order.orderNumber} moved to Refund Pending.`
            : `Order ${order.orderNumber} cancelled.`,
        order,
      });
    } catch (err: any) {
      return reply.status(err.statusCode || 400).send({
        error: { code: 'ORDER_CANCEL_ERROR', message: err.message || 'Unable to cancel order' },
      });
    }
  };
  fastify.patch('/orders/:id/cancel', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL])] }, cancelHandler);
  fastify.post('/orders/:id/cancel', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL])] }, cancelHandler);
  fastify.patch('/admin/orders/:id/cancel', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL])] }, cancelHandler);
  fastify.post('/admin/orders/:id/cancel', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL])] }, cancelHandler);

  // 8b. Mark Dispatched Order as Returned (Undelivered / RTO)
  const returnOrderSchema = z.object({
    reason: z.string().min(1, 'Return reason is required'),
  });
  const returnHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = returnOrderSchema.parse(request.body);
    try {
      const order = await returnOrder(
        parseInt(id, 10),
        body.reason,
        request.user!,
        request.ip,
        request.headers['user-agent'] as string
      );
      return reply.send({
        success: true,
        message: `Order ${order.orderNumber} marked as Returned.`,
        order,
      });
    } catch (err: any) {
      return reply.status(err.statusCode || 400).send({
        error: { code: 'ORDER_RETURN_ERROR', message: err.message || 'Unable to mark order as returned' },
      });
    }
  };
  fastify.patch('/orders/:id/return', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, returnHandler);
  fastify.post('/orders/:id/return', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, returnHandler);
  fastify.patch('/admin/orders/:id/return', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, returnHandler);
  fastify.post('/admin/orders/:id/return', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, returnHandler);

  // 8b-2. Confirm Returned Order Reached Back (Warehouse Receipt + Stock Restore)
  const confirmReturnReceivedSchema = z.object({
    condition: z.enum(['good', 'damaged', 'partial']).default('good'),
    restoreStock: z.boolean().default(true),
    notes: z.string().max(500).optional(),
  });
  const confirmReturnReceivedHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = confirmReturnReceivedSchema.parse(request.body ?? {});
    try {
      const order = await confirmReturnReceived(
        parseInt(id, 10),
        body,
        request.user!,
        request.ip,
        request.headers['user-agent'] as string
      );
      return reply.send({
        success: true,
        message: `Return receipt confirmed for Order ${order.orderNumber}.`,
        order,
      });
    } catch (err: any) {
      return reply.status(err.statusCode || 400).send({
        error: { code: 'ORDER_RETURN_RECEIVE_ERROR', message: err.message || 'Unable to confirm return receipt' },
      });
    }
  };
  fastify.post('/orders/:id/confirm-return-received', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, confirmReturnReceivedHandler);
  fastify.patch('/orders/:id/confirm-return-received', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, confirmReturnReceivedHandler);
  fastify.post('/admin/orders/:id/confirm-return-received', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, confirmReturnReceivedHandler);
  fastify.patch('/admin/orders/:id/confirm-return-received', { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] }, confirmReturnReceivedHandler);

  // 8c. Complete Order Refund (refund_pending -> cancelled + refund_completed)
  const completeRefundSchema = z.object({
    refundAmount: z.coerce.number().nonnegative().optional(),
    paymentMethod: z.enum(['cash', 'upi', 'card', 'bank_transfer', 'cheque', 'cod']).default('upi'),
    referenceNumber: z.string().max(100).optional(),
    notes: z.string().max(500).optional(),
  });
  const refundHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = completeRefundSchema.parse(request.body ?? {});
    try {
      const order = await completeOrderRefund(
        parseInt(id, 10),
        body,
        request.user!,
        request.ip,
        request.headers['user-agent'] as string
      );
      return reply.send({
        success: true,
        message: `Refund completed for Order ${order.orderNumber}.`,
        order,
      });
    } catch (err: any) {
      return reply.status(err.statusCode || 400).send({
        error: { code: 'ORDER_REFUND_ERROR', message: err.message || 'Unable to complete refund' },
      });
    }
  };
  fastify.patch('/orders/:id/refund', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL, Permissions.PAYMENT_RECORD])] }, refundHandler);
  fastify.post('/orders/:id/refund', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL, Permissions.PAYMENT_RECORD])] }, refundHandler);
  fastify.patch('/admin/orders/:id/refund', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL, Permissions.PAYMENT_RECORD])] }, refundHandler);
  fastify.post('/admin/orders/:id/refund', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL, Permissions.PAYMENT_RECORD])] }, refundHandler);

  // 8d. Exchange Products & Adjust Price Variation
  const exchangeOrderSchema = z.object({
    items: z
      .array(
        z.object({
          productId: z.coerce.number().int().positive(),
          quantity: z.coerce.number().int().positive().default(1),
        })
      )
      .min(1, 'At least one product is required'),
    priceAdjustment: z.coerce.number().optional().default(0),
    adjustmentNote: z.string().max(255).optional(),
  });
  const exchangeHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = exchangeOrderSchema.parse(request.body);
    try {
      const order = await exchangeOrderProducts(
        parseInt(id, 10),
        body,
        request.user!,
        request.ip,
        request.headers['user-agent'] as string
      );
      return reply.send({
        success: true,
        message: `Order ${order.orderNumber} updated with replacement products.`,
        order,
      });
    } catch (err: any) {
      return reply.status(err.statusCode || 400).send({
        error: { code: 'ORDER_EXCHANGE_ERROR', message: err.message || 'Unable to exchange products' },
      });
    }
  };
  fastify.patch('/orders/:id/exchange', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL])] }, exchangeHandler);
  fastify.post('/orders/:id/exchange', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL])] }, exchangeHandler);
  fastify.patch('/admin/orders/:id/exchange', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL])] }, exchangeHandler);
  fastify.post('/admin/orders/:id/exchange', { preHandler: [requirePermission([Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL])] }, exchangeHandler);

  // 8e. Collect Payment (or Mark Covered by Package)
  const collectPaymentSchema = z.object({
    paymentMethod: z.enum(['cash', 'upi', 'card', 'bank_transfer', 'package']).default('upi'),
    coveredByPackage: z.boolean().optional(),
    coveredPackageName: z.string().max(150).optional(),
    referenceNumber: z.string().max(100).optional(),
    notes: z.string().max(500).optional(),
  });
  const collectPaymentHandler = async (req: any, reply: any) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid order ID' } });
    const parsed = collectPaymentSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: parsed.error.errors[0]?.message || 'Invalid payment payload' },
      });
    }
    const result = await collectOrderPayment(id, parsed.data, req.user, req.ip, req.headers['user-agent']);
    return reply.send({ success: true, order: result });
  };
  fastify.post('/orders/:id/collect-payment', { preHandler: [requirePermission([Permissions.PHARMACY_DISPENSE, Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL, Permissions.PAYMENT_RECORD])] }, collectPaymentHandler);
  fastify.patch('/orders/:id/collect-payment', { preHandler: [requirePermission([Permissions.PHARMACY_DISPENSE, Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL, Permissions.PAYMENT_RECORD])] }, collectPaymentHandler);
  fastify.post('/admin/orders/:id/collect-payment', { preHandler: [requirePermission([Permissions.PHARMACY_DISPENSE, Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL, Permissions.PAYMENT_RECORD])] }, collectPaymentHandler);
  fastify.patch('/admin/orders/:id/collect-payment', { preHandler: [requirePermission([Permissions.PHARMACY_DISPENSE, Permissions.ORDER_EDIT, Permissions.ORDER_FULFILL, Permissions.PAYMENT_RECORD])] }, collectPaymentHandler);

  // 9. Public / Active Courier Partners List
  fastify.get(
    '/couriers',
    {
      schema: {
        description: 'Get active courier delivery partners for dropdown selection',
        tags: ['Orders & Fulfillment'],
      },
    },
    async (_request, reply) => {
      const couriers = await prisma.courierPartner.findMany({
        where: { active: true },
        orderBy: [{ sort: 'asc' }, { name: 'asc' }],
      });
      return reply.send({ success: true, couriers });
    }
  );

  // 10. Admin Courier Partners Management
  fastify.get(
    '/admin/couriers',
    {
      preHandler: [requirePermission([Permissions.COURIER_MANAGE, Permissions.SETTINGS_MANAGE])],
      schema: {
        description: 'Get all courier partners including inactive for admin management',
        tags: ['Orders & Fulfillment'],
      },
    },
    async (_request, reply) => {
      const couriers = await prisma.courierPartner.findMany({
        orderBy: [{ sort: 'asc' }, { id: 'asc' }],
      });
      return reply.send({ success: true, couriers });
    }
  );

  fastify.post(
    '/admin/couriers',
    {
      preHandler: [requirePermission([Permissions.COURIER_MANAGE, Permissions.SETTINGS_MANAGE])],
      schema: {
        description: 'Create a new courier partner',
        tags: ['Orders & Fulfillment'],
      },
    },
    async (request, reply) => {
      const schema = z.object({
        code: z.string().min(1).max(50).transform((s) => s.trim().toUpperCase().replace(/\s+/g, '_')),
        name: z.string().min(1).max(100),
        trackingUrlTemplate: z.string().url().or(z.string().length(0)).optional().nullable(),
        active: z.boolean().default(true),
        sort: z.number().int().default(0),
      });

      const body = schema.parse(request.body);
      const courier = await prisma.courierPartner.create({
        data: {
          code: body.code,
          name: body.name,
          trackingUrlTemplate: body.trackingUrlTemplate || null,
          active: body.active,
          sort: body.sort,
        },
      });

      return reply.status(201).send({
        success: true,
        message: `Courier partner '${courier.name}' added successfully.`,
        courier,
      });
    }
  );

  fastify.patch(
    '/admin/couriers/:id',
    {
      preHandler: [requirePermission([Permissions.COURIER_MANAGE, Permissions.SETTINGS_MANAGE])],
      schema: {
        description: 'Update a courier partner',
        tags: ['Orders & Fulfillment'],
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        name: z.string().min(1).max(100).optional(),
        trackingUrlTemplate: z.string().url().or(z.string().length(0)).optional().nullable(),
        active: z.boolean().optional(),
        sort: z.number().int().optional(),
      });

      const body = schema.parse(request.body);
      const courier = await prisma.courierPartner.update({
        where: { id: parseInt(id, 10) },
        data: {
          ...(body.name && { name: body.name }),
          ...(body.trackingUrlTemplate !== undefined && { trackingUrlTemplate: body.trackingUrlTemplate || null }),
          ...(body.active !== undefined && { active: body.active }),
          ...(body.sort !== undefined && { sort: body.sort }),
        },
      });

      return reply.send({
        success: true,
        message: `Courier partner '${courier.name}' updated.`,
        courier,
      });
    }
  );

  // Book Hospital Appointment from Order (for Online Consultation Doctors)
  const bookAppointmentHandler = async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = bookAppointmentSchema.parse(request.body);
    try {
      const result = await bookAppointmentFromOrder(
        parseInt(id, 10),
        body,
        request.user!,
        request.ip,
        request.headers['user-agent'] as string
      );
      return reply.status(201).send(result);
    } catch (err: any) {
      return reply.status(400).send({
        error: { code: 'APPOINTMENT_BOOK_FAILED', message: err.message || 'Failed to book appointment' },
      });
    }
  };
  fastify.post(
    '/orders/:id/book-appointment',
    { preHandler: [requirePermission([Permissions.ONLINE_CONSULT_ORDERS_VIEW, Permissions.ORDER_VIEW, Permissions.CASE_EDIT, Permissions.LEAD_EDIT])] },
    bookAppointmentHandler
  );
  fastify.post(
    '/admin/orders/:id/book-appointment',
    { preHandler: [requirePermission([Permissions.ONLINE_CONSULT_ORDERS_VIEW, Permissions.ORDER_VIEW, Permissions.CASE_EDIT, Permissions.LEAD_EDIT])] },
    bookAppointmentHandler
  );

  // Shiprocket Fulfillment Endpoints
  fastify.post(
    '/orders/:id/shiprocket/push',
    { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] },
    async (request, reply) => {
      const orderId = parseInt((request.params as { id: string }).id, 10);
      if (isNaN(orderId)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid order ID' } });
      const body = (request.body || {}) as any;
      const order = await pushOrderToShiprocket(orderId, body, request.user!);
      return reply.send({ order });
    }
  );

  fastify.get(
    '/orders/:id/shiprocket/couriers',
    { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.ORDER_VIEW, Permissions.PHARMACY_DISPENSE])] },
    async (request, reply) => {
      const orderId = parseInt((request.params as { id: string }).id, 10);
      if (isNaN(orderId)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid order ID' } });
      const q = (request.query || {}) as any;
      const res = await checkCourierServiceability(orderId, {
        weightKg: q.weightKg ? Number(q.weightKg) : undefined,
      });
      return reply.send(res);
    }
  );

  fastify.post(
    '/orders/:id/shiprocket/assign-awb',
    { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.PHARMACY_DISPENSE])] },
    async (request, reply) => {
      const orderId = parseInt((request.params as { id: string }).id, 10);
      if (isNaN(orderId)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid order ID' } });
      const body = (request.body || {}) as { courierId?: number };
      const order = await assignShiprocketAwb(
        orderId,
        body.courierId ? Number(body.courierId) : undefined,
        request.user!
      );
      return reply.send({ order });
    }
  );

  fastify.post(
    '/orders/:id/shiprocket/sync',
    { preHandler: [requirePermission([Permissions.ORDER_FULFILL, Permissions.ORDER_EDIT, Permissions.ORDER_VIEW, Permissions.PHARMACY_DISPENSE])] },
    async (request, reply) => {
      const orderId = parseInt((request.params as { id: string }).id, 10);
      if (isNaN(orderId)) return reply.status(400).send({ error: { code: 'INVALID_ID', message: 'Invalid order ID' } });
      const res = await syncShiprocketTracking(orderId);
      return reply.send(res);
    }
  );
};

export const shiprocketWebhookRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post('/webhooks/shiprocket', async (request, reply) => {
    const token =
      (request.headers['x-api-key'] as string | undefined) ||
      (request.headers['x-shiprocket-token'] as string | undefined);
    const res = await handleShiprocketWebhook(request.body, token);
    return reply.send(res);
  });
};

