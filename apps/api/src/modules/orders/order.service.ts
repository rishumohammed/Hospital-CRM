import { prisma } from '../../database/client';
import { logger } from '../../logger';
import { recordAuditLog } from '../audit/audit.service';
import { UserContext, scopeWhere } from '../rbac/scope';
import { deductProductStock, restoreProductStock } from '../products/product.service';
import { generateReceiptNumber, createInvoice } from '../finance/invoice.service';
import {
  Permissions,
  OrderStatuses,
  OrderStatus,
  PaymentStatuses,
  calculateLineGst,
  summarizeDocumentGst,
  isInterStateSupply,
  round2,
} from '@hospital-crm/shared';
import { getEffectiveScope } from '../rbac/scope';
import { executeBookAppointmentForLead, BookAppointmentInput } from '../leads/lead.service';

export function normalizePhoneNumber(phone: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

/**
 * Generates human-readable sequential order number: ORD-YYYYMM-XXXX
 */
export async function generateOrderNumber(tx?: any): Promise<string> {
  const db = tx || prisma;
  const now = new Date();
  const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `ORD-${yearMonth}-`;

  const lastOrder = await db.order.findFirst({
    where: { orderNumber: { startsWith: prefix } },
    orderBy: { id: 'desc' },
    select: { orderNumber: true },
  });

  let seq = 1;
  if (lastOrder?.orderNumber) {
    const parts = lastOrder.orderNumber.split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) {
      seq = lastSeq + 1;
    }
  }

  return `${prefix}${String(seq).padStart(4, '0')}`;
}

export interface CreateOrderInput {
  leadId?: number;
  customerId?: number;
  recipientName: string;
  phoneNumber: string;
  secondaryPhone?: string;
  shippingAddress: string;
  city?: string;
  state?: string;
  pincode?: string;
  customerNotes?: string;
  paymentMethod?: string; // cod | prepaid | upi | cash | card
  paymentStatus?: string; // pending | paid | cod_pending | failed
  shippingCharge?: number;
  discount?: number;
  orderChannel?: 'counter_otc' | 'counter_rx' | 'courier';
  instantDispense?: boolean;
  externalRxRef?: string;
  branchId?: number;
  customerGstin?: string;
  items: Array<{
    productId: number;
    quantity: number;
    unit?: string;
    unitPrice?: number;
  }>;
}

export async function createOrder(input: CreateOrderInput, user: UserContext, ip?: string, userAgent?: string) {
  if (!input.items || input.items.length === 0) {
    throw new Error('Order must contain at least one product item.');
  }

  const isCounterSale = input.orderChannel === 'counter_otc' || input.orderChannel === 'counter_rx';
  const effectiveName = input.recipientName?.trim() || (isCounterSale ? 'Walk-in Customer' : '');
  const effectivePhone = input.phoneNumber?.trim() || '';

  if (!isCounterSale) {
    if (!effectiveName) throw new Error('Recipient name is required.');
    if (effectivePhone.length < 8) throw new Error('Phone number is required.');
  }

  const phoneNorm = effectivePhone ? normalizePhoneNumber(effectivePhone) : 'WALKIN_GUEST';
  const secondaryPhoneNorm = input.secondaryPhone ? normalizePhoneNumber(input.secondaryPhone) : null;

  return await prisma.$transaction(async (tx) => {
    // 1. Resolve or Create ProductCustomer
    let customerId = input.customerId;

    if (!customerId) {
      // Find existing customer by normalized phone (or walk-in guest)
      const existingCustomer = await tx.productCustomer.findFirst({
        where: {
          OR: [
            { phoneNorm },
            ...(secondaryPhoneNorm ? [{ secondaryPhoneNorm }] : []),
          ],
        },
      });

      if (existingCustomer) {
        customerId = existingCustomer.id;
        if (effectivePhone) {
          // Update contact details if new ones provided
          await tx.productCustomer.update({
            where: { id: existingCustomer.id },
            data: {
              name: effectiveName || existingCustomer.name,
              address: input.shippingAddress || existingCustomer.address,
              city: input.city || existingCustomer.city,
              state: input.state || existingCustomer.state,
              pincode: input.pincode || existingCustomer.pincode,
            },
          });
        }
      } else {
        const newCustomer = await tx.productCustomer.create({
          data: {
            name: effectiveName,
            phone: effectivePhone || 'N/A',
            phoneNorm,
            secondaryPhone: input.secondaryPhone,
            secondaryPhoneNorm,
            address: input.shippingAddress,
            city: input.city,
            state: input.state,
            pincode: input.pincode,
            segment: 'buyer',
          },
        });
        customerId = newCustomer.id;
      }
    }

    // 2. Fetch Branch & Validate Products
    const targetBranchId = input.branchId || user.branchIds?.[0];
    const branch = targetBranchId
      ? await tx.branch.findUnique({ where: { id: targetBranchId } })
      : await tx.branch.findFirst({ where: { archivedAt: null }, orderBy: { id: 'asc' } });

    const customerGstin = input.customerGstin?.trim().toUpperCase() || null;
    const isInterState = isCounterSale
      ? false
      : isInterStateSupply(branch?.state, input.state, customerGstin, branch?.stateCode);
    const placeOfSupply = isCounterSale
      ? branch?.state || null
      : input.state?.trim() || branch?.state || null;

    if (customerGstin && customerId) {
      await tx.productCustomer.update({
        where: { id: customerId },
        data: { gstin: customerGstin },
      });
    }

    const productIds = input.items.map((i) => i.productId);
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    let rawSubtotal = 0;
    const rxRequiredNames: string[] = [];
    const preparedItems = input.items.map((item) => {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new Error(`Product with ID ${item.productId} was not found.`);
      }
      if (product.prescriptionRequired) {
        rxRequiredNames.push(product.name);
      }
      const unitPrice = item.unitPrice !== undefined ? Number(item.unitPrice) : Number(product.price);
      const quantity = Math.max(1, item.quantity);
      const lineGross = round2(unitPrice * quantity);
      rawSubtotal += lineGross;

      return {
        product,
        unitPrice,
        quantity,
        unit: item.unit?.trim() || product.unit || 'pcs',
        lineGross,
        gstRate: Number(product.gstRate || 0),
        taxInclusive: product.taxInclusive !== false,
      };
    });

    if (input.orderChannel === 'counter_otc' && rxRequiredNames.length > 0 && !input.externalRxRef?.trim()) {
      throw new Error(
        `Prescription required for: ${rxRequiredNames.join(', ')}. Enter an External Rx Reference / Doctor Name to dispense.`
      );
    }

    const shippingCharge = input.shippingCharge ? Number(input.shippingCharge) : 0;
    const discount = input.discount ? Number(input.discount) : 0;

    // Distribute order-level discount proportionally across items for accurate line GST
    let remainingDiscount = discount;
    const gstResults: ReturnType<typeof calculateLineGst>[] = [];
    const orderItemsData = preparedItems.map((item, idx) => {
      const itemDiscount =
        discount > 0 && rawSubtotal > 0
          ? idx === preparedItems.length - 1
            ? round2(remainingDiscount)
            : round2((item.lineGross / rawSubtotal) * discount)
          : 0;
      remainingDiscount = round2(remainingDiscount - itemDiscount);

      const gst = calculateLineGst({
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        discount: itemDiscount,
        gstRate: item.gstRate,
        taxInclusive: item.taxInclusive,
        isInterState,
      });
      gstResults.push(gst);

      return {
        productId: item.product.id,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice,
        totalPrice: gst.lineTotal,
        hsnCode: item.product.hsnCode || null,
        gstRate: item.gstRate,
        taxInclusive: item.taxInclusive,
        taxableAmount: gst.taxableAmount,
        cgstAmount: gst.cgstAmount,
        sgstAmount: gst.sgstAmount,
        igstAmount: gst.igstAmount,
        totalTax: gst.totalTax,
      };
    });

    const docGst = summarizeDocumentGst(gstResults, shippingCharge);
    const subtotal = round2(rawSubtotal);
    const totalAmount = docGst.grandTotal;

    // 3. Generate sequential order number
    const orderNumber = await generateOrderNumber(tx);

    const now = new Date();
    const isInstant = input.instantDispense === true;
    const finalNotes = input.externalRxRef?.trim()
      ? `${input.customerNotes ? input.customerNotes + ' | ' : ''}External Rx: ${input.externalRxRef.trim()}`
      : input.customerNotes;

    // 4. Create Order
    const order = await tx.order.create({
      data: {
        orderNumber,
        customerId: customerId!,
        leadId: input.leadId,
        branchId: branch?.id || null,
        status: isInstant ? OrderStatuses.DELIVERED : OrderStatuses.ORDER_RECEIVED,
        ...(isInstant ? { deliveredAt: now, deliveredById: user.id } : {}),
        paymentMethod: input.paymentMethod || 'cod',
        paymentStatus: input.paymentStatus || 'pending',
        subtotal,
        shippingCharge,
        discount,
        taxableAmount: docGst.taxableAmount,
        cgstAmount: docGst.cgstAmount,
        sgstAmount: docGst.sgstAmount,
        igstAmount: docGst.igstAmount,
        totalTax: docGst.totalTax,
        isInterState,
        placeOfSupply,
        customerGstin,
        totalAmount,
        recipientName: effectiveName,
        phoneNumber: effectivePhone || 'N/A',
        secondaryPhone: input.secondaryPhone,
        shippingAddress: input.shippingAddress,
        city: input.city,
        state: input.state,
        pincode: input.pincode,
        customerNotes: finalNotes,
        createdById: user.id,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: {
          include: { product: true },
        },
        customer: true,
      },
    });

    // Deduct stock quantity for ordered items
    await deductProductStock(
      tx,
      input.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      user.id,
      `Order #${orderNumber}`
    );

    // 5. If linked to lead, update lead status & attach customer
    if (input.leadId) {
      await tx.lead.update({
        where: { id: input.leadId },
        data: {
          customerId,
          saleConfirmedAt: new Date(),
          saleAmount: totalAmount,
          orderReference: orderNumber,
          status: 'converted',
        },
      });

      // Log interaction
      const itemNames = order.items.map((i) => `${i.product.name} (x${i.quantity})`).join(', ');
      await tx.interaction.create({
        data: {
          leadId: input.leadId,
          userId: user.id,
          type: 'call',
          direction: 'outbound',
          note: `Order Approved: ${orderNumber}. Total: ₹${totalAmount.toFixed(2)}. Items: ${itemNames}`,
          occurredAt: new Date(),
        },
      });
    }

    // 6. Record Audit Log
    await recordAuditLog({
      userId: user.id,
      entity: 'order',
      entityId: order.id,
      action: 'ORDER_CREATED',
      after: {
        orderNumber,
        customerId,
        totalAmount,
        itemCount: order.items.length,
      },
      ip,
      userAgent,
    });

    logger.info({ orderNumber, totalAmount, userId: user.id }, 'Product order created successfully');
    return order;
  });
}

/**
 * Mark order as Packed (ready for courier handover)
 */
export async function packOrder(orderId: number, user: UserContext, ip?: string, userAgent?: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
  });

  if (!order) throw new Error('Order not found.');
  if (order.status === OrderStatuses.CANCELLED || order.status === OrderStatuses.REFUND_PENDING) {
    throw new Error('Cannot pack a cancelled or refund-pending order.');
  }

  const now = new Date();
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: OrderStatuses.PACKED,
      packedAt: now,
      packedById: user.id,
    },
    include: {
      items: { include: { product: true } },
      customer: true,
      courierPartner: true,
    },
  });

  await recordAuditLog({
    userId: user.id,
    entity: 'order',
    entityId: orderId,
    action: 'ORDER_PACKED',
    after: { status: OrderStatuses.PACKED, packedAt: now },
    ip,
    userAgent,
  });

  return updated;
}

export interface DispatchOrderInput {
  courierPartnerId?: number;
  courierName?: string;
  trackingNumber: string;
}

/**
 * Mark order as Dispatched with Courier and AWB Tracking Number
 */
export async function dispatchOrder(
  orderId: number,
  input: DispatchOrderInput,
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
  });

  if (!order) throw new Error('Order not found.');
  if (order.status === OrderStatuses.CANCELLED) {
    throw new Error('Cannot dispatch a cancelled order.');
  }
  if (!input.trackingNumber) {
    throw new Error('AWB / Tracking Number is required for dispatch.');
  }

  let courierName = input.courierName;
  let trackingUrl: string | null = null;

  if (input.courierPartnerId) {
    const courier = await prisma.courierPartner.findUnique({
      where: { id: input.courierPartnerId },
    });
    if (courier) {
      courierName = courier.name;
      if (courier.trackingUrlTemplate) {
        trackingUrl = courier.trackingUrlTemplate.replace('{TRACKING_NUMBER}', input.trackingNumber.trim());
      }
    }
  }

  const now = new Date();
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: OrderStatuses.DISPATCHED,
      courierPartnerId: input.courierPartnerId,
      courierName: courierName || 'Standard Courier',
      trackingNumber: input.trackingNumber.trim(),
      trackingUrl,
      dispatchedAt: now,
      dispatchedById: user.id,
    },
    include: {
      items: { include: { product: true } },
      customer: true,
      courierPartner: true,
    },
  });

  await recordAuditLog({
    userId: user.id,
    entity: 'order',
    entityId: orderId,
    action: 'ORDER_DISPATCHED',
    after: {
      status: OrderStatuses.DISPATCHED,
      courierName,
      trackingNumber: input.trackingNumber,
      dispatchedAt: now,
    },
    ip,
    userAgent,
  });

  return updated;
}

/**
 * Mark order as Delivered. Automatically calculates next purchase date
 * and schedules a replenishment follow-up reminder for the telecaller.
 */
export async function deliverOrder(orderId: number, user: UserContext, ip?: string, userAgent?: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: true } },
      customer: true,
    },
  });

  if (!order) throw new Error('Order not found.');
  if (order.status === OrderStatuses.CANCELLED) {
    throw new Error('Cannot mark a cancelled order as delivered.');
  }

  const now = new Date();

  return await prisma.$transaction(async (tx) => {
    // 1. Update Order
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatuses.DELIVERED,
        deliveredAt: now,
        deliveredById: user.id,
        paymentStatus: order.paymentMethod === 'cod' ? 'paid' : order.paymentStatus,
      },
      include: {
        items: { include: { product: true } },
        customer: true,
        courierPartner: true,
      },
    });

    // 2. Update Customer Stats
    await tx.productCustomer.update({
      where: { id: order.customerId },
      data: {
        ordersCount: { increment: 1 },
        totalSpend: { increment: order.totalAmount },
        lastOrderAt: now,
        segment: 'buyer',
      },
    });

    // 3. Record Audit Log
    await recordAuditLog({
      userId: user.id,
      entity: 'order',
      entityId: orderId,
      action: 'ORDER_DELIVERED',
      after: {
        status: OrderStatuses.DELIVERED,
        deliveredAt: now,
      },
      ip,
      userAgent,
    });

    logger.info({ orderId, orderNumber: order.orderNumber }, 'Order delivered');
    return updatedOrder;
  });
}

export interface OutOfStockInput {
  note?: string;
  customerInformed: boolean;
  backInStockDueAt?: string | Date;
}

/**
 * Mark order as Out of Stock, flag customer contact, and set back-in-stock reminder
 */
export async function markOutOfStock(
  orderId: number,
  input: OutOfStockInput,
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true },
  });

  if (!order) throw new Error('Order not found.');
  const now = new Date();
  const backInStockDate = input.backInStockDueAt
    ? new Date(input.backInStockDueAt)
    : new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  return await prisma.$transaction(async (tx) => {
    // 1. Create callback task for when stock arrives
    const task = await tx.task.create({
      data: {
        title: `Back in Stock Follow-up: ${order.customer.name} (Order ${order.orderNumber})`,
        type: 'callback',
        dueAt: backInStockDate,
        leadId: order.leadId,
        ownerId: order.createdById || user.id,
        status: 'open',
        priority: 'urgent',
      },
    });

    // 2. Update Order
    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatuses.OUT_OF_STOCK,
        outOfStockAt: now,
        outOfStockNote: input.note || 'Items temporarily out of stock',
        customerInformed: input.customerInformed,
        backInStockDueAt: backInStockDate,
      },
      include: {
        items: { include: { product: true } },
        customer: true,
        courierPartner: true,
      },
    });

    // 3. Record Audit Log
    await recordAuditLog({
      userId: user.id,
      entity: 'order',
      entityId: orderId,
      action: 'ORDER_OUT_OF_STOCK',
      after: {
        status: OrderStatuses.OUT_OF_STOCK,
        note: input.note,
        customerInformed: input.customerInformed,
        backInStockDate,
        followupTaskId: task.id,
      },
      ip,
      userAgent,
    });

    return updated;
  });
}

/**
 * Helper to check if an order has any recorded payment
 */
function getOrderPaidAmount(order: any): number {
  const invoicePaid = (order.invoices || []).reduce(
    (sum: number, inv: any) => sum + (inv.status !== 'void' ? Number(inv.paidAmount || 0) : 0),
    0
  );
  if (invoicePaid > 0) return round2(invoicePaid);
  if (order.paymentStatus === PaymentStatuses.PAID) {
    return round2(Number(order.totalAmount || 0));
  }
  return 0;
}

/**
 * Cancel an order before dispatch (order_received | packed | out_of_stock).
 * Paid orders move to refund_pending; unpaid orders become cancelled immediately.
 */
export async function cancelOrder(
  orderId: number,
  reason: string,
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      invoices: { where: { status: { not: 'void' } } },
    },
  });

  if (!order) {
    const err: any = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }

  const cancellableStatuses: string[] = [
    OrderStatuses.ORDER_RECEIVED,
    OrderStatuses.PACKED,
    OrderStatuses.OUT_OF_STOCK,
  ];
  if (order.status === OrderStatuses.CANCELLED) {
    const err: any = new Error('Order is already cancelled.');
    err.statusCode = 400;
    throw err;
  }
  if (!cancellableStatuses.includes(order.status)) {
    const err: any = new Error('Orders cannot be cancelled once dispatched or delivered.');
    err.statusCode = 400;
    throw err;
  }

  const now = new Date();
  const cleanReason = reason?.trim() || 'Customer requested cancellation';
  const paidAmount = getOrderPaidAmount(order);
  const isPaid = paidAmount > 0;
  const nextStatus = isPaid ? OrderStatuses.REFUND_PENDING : OrderStatuses.CANCELLED;
  const nextPaymentStatus = isPaid ? PaymentStatuses.REFUND_PENDING : order.paymentStatus;

  const updated = await prisma.$transaction(async (tx: any) => {
    const ord = await tx.order.update({
      where: { id: orderId },
      data: {
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        cancelledAt: now,
        cancelReason: cleanReason,
        stockRestored: true,
      },
      include: {
        items: { include: { product: true } },
        customer: true,
      },
    });

    if (!order.stockRestored && order.items?.length) {
      await restoreProductStock(
        tx,
        order.items.map((i: any) => ({ productId: i.productId, quantity: i.quantity })),
        user.id,
        `Order ${order.orderNumber} cancelled: ${cleanReason}`
      );
    }

    if (!isPaid && order.invoices?.length) {
      for (const inv of order.invoices) {
        if (Number(inv.paidAmount || 0) === 0) {
          await tx.invoice.update({
            where: { id: inv.id },
            data: {
              status: 'void',
              voidedAt: now,
              voidReason: `Order cancelled: ${cleanReason}`,
            },
          });
        }
      }
    }

    if (order.leadId) {
      await tx.task.updateMany({
        where: {
          leadId: order.leadId,
          status: 'open',
          title: { contains: order.orderNumber },
        },
        data: { status: 'cancelled', updatedAt: now },
      });

      await tx.interaction.create({
        data: {
          leadId: order.leadId,
          userId: user.id,
          type: 'note',
          note: `Order ${order.orderNumber} ${isPaid ? 'marked Refund Pending' : 'cancelled'}. Reason: ${cleanReason}`,
          occurredAt: now,
        },
      });
    }

    return ord;
  });

  await recordAuditLog({
    userId: user.id,
    entity: 'order',
    entityId: orderId,
    action: isPaid ? 'ORDER_REFUND_PENDING' : 'ORDER_CANCELLED',
    after: { status: nextStatus, paymentStatus: nextPaymentStatus, cancelReason: cleanReason },
    ip,
    userAgent,
  });

  return updated;
}

/**
 * Mark a dispatched order as Returned (undelivered / RTO) and restore stock.
 */
export async function returnOrder(
  orderId: number,
  reason: string,
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      invoices: { where: { status: { not: 'void' } } },
    },
  });

  if (!order) {
    const err: any = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }
  if (order.status !== OrderStatuses.DISPATCHED) {
    const err: any = new Error('Only dispatched orders can be marked as returned.');
    err.statusCode = 400;
    throw err;
  }

  const now = new Date();
  const cleanReason = reason?.trim() || 'Returned undelivered';
  const paidAmount = getOrderPaidAmount(order);
  const isPaid = paidAmount > 0;
  const nextPaymentStatus = isPaid ? PaymentStatuses.REFUND_PENDING : order.paymentStatus;

  const updated = await prisma.$transaction(async (tx: any) => {
    const ord = await tx.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatuses.RETURNED,
        paymentStatus: nextPaymentStatus,
        returnedAt: now,
        returnedById: user.id,
        returnReason: cleanReason,
        stockRestored: order.stockRestored,
      },
      include: {
        items: { include: { product: true } },
        customer: true,
      },
    });

    if (!isPaid && order.invoices?.length) {
      for (const inv of order.invoices) {
        if (Number(inv.paidAmount || 0) === 0) {
          await tx.invoice.update({
            where: { id: inv.id },
            data: {
              status: 'void',
              voidedAt: now,
              voidReason: `Order returned undelivered: ${cleanReason}`,
            },
          });
        }
      }
    }

    if (order.leadId) {
      await tx.interaction.create({
        data: {
          leadId: order.leadId,
          userId: user.id,
          type: 'note',
          note: `Order ${order.orderNumber} returned undelivered (RTO). Reason: ${cleanReason}${isPaid ? ' — Refund Pending' : ''}`,
          occurredAt: now,
        },
      });
    }

    return ord;
  });

  await recordAuditLog({
    userId: user.id,
    entity: 'order',
    entityId: orderId,
    action: 'ORDER_RETURNED',
    after: { status: OrderStatuses.RETURNED, paymentStatus: nextPaymentStatus, returnReason: cleanReason },
    ip,
    userAgent,
  });

  return updated;
}

export async function confirmReturnReceived(
  orderId: number,
  input: { condition?: 'good' | 'damaged' | 'partial'; restoreStock?: boolean; notes?: string },
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
    },
  });

  if (!order) {
    const err: any = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }

  if (order.status !== OrderStatuses.RETURNED && order.status !== OrderStatuses.REFUND_PENDING) {
    const err: any = new Error('Only returned or refund-pending orders can be confirmed as received back.');
    err.statusCode = 400;
    throw err;
  }

  if (order.returnReceivedAt) {
    const err: any = new Error('Return receipt has already been confirmed for this order.');
    err.statusCode = 400;
    throw err;
  }

  const now = new Date();
  const condition = input.condition || 'good';
  const shouldRestoreStock = input.restoreStock !== false && !order.stockRestored && (order.items?.length || 0) > 0;
  const cleanNotes = input.notes?.trim() || null;

  const updated = await prisma.$transaction(async (tx: any) => {
    const ord = await tx.order.update({
      where: { id: orderId },
      data: {
        returnReceivedAt: now,
        returnReceivedById: user.id,
        returnCondition: condition,
        returnReceivedNotes: cleanNotes,
        ...(shouldRestoreStock ? { stockRestored: true } : {}),
      },
      include: {
        items: { include: { product: true } },
        customer: true,
        returnReceivedBy: { select: { id: true, name: true } },
      },
    });

    if (shouldRestoreStock) {
      await restoreProductStock(
        tx,
        order.items.map((i: any) => ({ productId: i.productId, quantity: i.quantity })),
        user.id,
        `Order ${order.orderNumber} return received back (${condition})${cleanNotes ? `: ${cleanNotes}` : ''}`
      );
    }

    if (order.leadId) {
      await tx.interaction.create({
        data: {
          leadId: order.leadId,
          userId: user.id,
          type: 'note',
          note: `Returned order ${order.orderNumber} received back at warehouse (${condition}).${shouldRestoreStock ? ' Stock restored.' : ''}${cleanNotes ? ` Note: ${cleanNotes}` : ''}`,
          occurredAt: now,
        },
      });
    }

    return ord;
  });

  await recordAuditLog({
    userId: user.id,
    entity: 'order',
    entityId: orderId,
    action: 'ORDER_RETURN_RECEIVED',
    after: {
      returnReceivedAt: now,
      returnCondition: condition,
      stockRestored: shouldRestoreStock || order.stockRestored,
      notes: cleanNotes,
    },
    ip,
    userAgent,
  });

  return updated;
}

export interface CompleteRefundInput {
  refundAmount?: number;
  paymentMethod: 'cash' | 'upi' | 'card' | 'bank_transfer' | 'cheque' | 'cod';
  referenceNumber?: string;
  notes?: string;
}

/**
 * Complete refund for a refund_pending or returned order; transitions refund_pending -> cancelled.
 */
export async function completeOrderRefund(
  orderId: number,
  input: CompleteRefundInput,
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      invoices: { where: { status: { not: 'void' } } },
    },
  });

  if (!order) {
    const err: any = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }

  const canRefund =
    order.status === OrderStatuses.REFUND_PENDING ||
    order.paymentStatus === PaymentStatuses.REFUND_PENDING;

  if (!canRefund) {
    const err: any = new Error('Order does not have a pending refund.');
    err.statusCode = 400;
    throw err;
  }

  const now = new Date();
  const paidAmount = getOrderPaidAmount(order);
  const refundAmt = round2(
    input.refundAmount !== undefined && input.refundAmount > 0
      ? input.refundAmount
      : paidAmount || Number(order.totalAmount || 0)
  );
  const nextStatus =
    order.status === OrderStatuses.REFUND_PENDING ? OrderStatuses.CANCELLED : order.status;

  const updated = await prisma.$transaction(async (tx: any) => {
    if (order.invoices?.length) {
      for (const inv of order.invoices) {
        const invPaid = Number(inv.paidAmount || 0);
        if (invPaid > 0 && refundAmt > 0) {
          const receiptNumber = await generateReceiptNumber(tx);
          const appliedRefund = round2(Math.min(invPaid, refundAmt));
          await tx.payment.create({
            data: {
              receiptNumber,
              invoiceId: inv.id,
              branchId: inv.branchId,
              amount: appliedRefund,
              paymentMethod: input.paymentMethod,
              paymentType: 'refund',
              referenceNumber: input.referenceNumber?.trim() || null,
              notes: input.notes?.trim() || `Order ${order.orderNumber} refund completed`,
              recordedById: user.id,
              paymentDate: now,
            },
          });
          const nextInvPaid = round2(Math.max(0, invPaid - appliedRefund));
          await tx.invoice.update({
            where: { id: inv.id },
            data: {
              paidAmount: nextInvPaid,
              status: 'void',
              voidedAt: now,
              voidReason: `Refund completed (${input.referenceNumber || input.paymentMethod})`,
            },
          });
        } else if (invPaid === 0) {
          await tx.invoice.update({
            where: { id: inv.id },
            data: {
              status: 'void',
              voidedAt: now,
              voidReason: 'Order refund completed',
            },
          });
        }
      }
    }

    const ord = await tx.order.update({
      where: { id: orderId },
      data: {
        status: nextStatus,
        paymentStatus: PaymentStatuses.REFUND_COMPLETED,
        refundedAt: now,
        refundedById: user.id,
        refundAmount: refundAmt,
        refundReference: input.referenceNumber?.trim() || null,
        refundNotes: input.notes?.trim() || null,
      },
      include: {
        items: { include: { product: true } },
        customer: true,
      },
    });

    if (order.leadId) {
      await tx.interaction.create({
        data: {
          leadId: order.leadId,
          userId: user.id,
          type: 'note',
          note: `Refund completed for Order ${order.orderNumber}: ₹${refundAmt.toFixed(2)} via ${input.paymentMethod.toUpperCase()}${input.referenceNumber ? ` (Ref: ${input.referenceNumber})` : ''}.`,
          occurredAt: now,
        },
      });
    }

    return ord;
  });

  await recordAuditLog({
    userId: user.id,
    entity: 'order',
    entityId: orderId,
    action: 'ORDER_REFUND_COMPLETED',
    after: {
      status: nextStatus,
      paymentStatus: PaymentStatuses.REFUND_COMPLETED,
      refundAmount: refundAmt,
      refundReference: input.referenceNumber || null,
    },
    ip,
    userAgent,
  });

  return updated;
}

export interface ExchangeOrderInput {
  items: Array<{ productId: number; quantity: number }>;
  priceAdjustment?: number; // positive = extra charge, negative = discount/waiver
  adjustmentNote?: string;
}

/**
 * Exchange products on an order and adjust price variation; moves order to order_received for re-packing.
 */
export async function exchangeOrderProducts(
  orderId: number,
  input: ExchangeOrderInput,
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: true } },
      invoices: { where: { status: { not: 'void' } } },
    },
  });

  if (!order) {
    const err: any = new Error('Order not found.');
    err.statusCode = 404;
    throw err;
  }

  const exchangeableStatuses: string[] = [
    OrderStatuses.ORDER_RECEIVED,
    OrderStatuses.PACKED,
    OrderStatuses.OUT_OF_STOCK,
    OrderStatuses.RETURNED,
    OrderStatuses.REFUND_PENDING,
  ];
  if (!exchangeableStatuses.includes(order.status)) {
    const err: any = new Error('Delivered, dispatched, or finalized cancelled orders cannot be exchanged.');
    err.statusCode = 400;
    throw err;
  }
  if (!input.items || input.items.length === 0) {
    const err: any = new Error('At least one replacement product is required.');
    err.statusCode = 400;
    throw err;
  }

  const now = new Date();
  const productIds = input.items.map((i) => i.productId);
  const dbProducts = await prisma.product.findMany({
    where: { id: { in: productIds }, archivedAt: null },
  });
  const productMap = new Map(dbProducts.map((p: any) => [p.id, p]));

  const lineItems: any[] = [];
  let subtotal = 0;

  for (const item of input.items) {
    const prod: any = productMap.get(item.productId);
    if (!prod) {
      const err: any = new Error(`Product #${item.productId} not found.`);
      err.statusCode = 400;
      throw err;
    }
    const unitPrice = Number(prod.price);
    const qty = Math.max(1, Math.floor(item.quantity));
    const gstRate = Number(prod.gstRate || 0);
    const taxInclusive = prod.taxInclusive !== false;

    const gst = calculateLineGst({
      unitPrice,
      quantity: qty,
      discount: 0,
      gstRate,
      taxInclusive,
      isInterState: order.isInterState,
    });

    subtotal += unitPrice * qty;
    lineItems.push({
      productId: prod.id,
      quantity: qty,
      unit: prod.unit || 'pcs',
      unitPrice,
      totalPrice: gst.lineTotal,
      hsnCode: prod.hsnCode || null,
      gstRate,
      taxInclusive,
      taxableAmount: gst.taxableAmount,
      cgstAmount: gst.cgstAmount,
      sgstAmount: gst.sgstAmount,
      igstAmount: gst.igstAmount,
      totalTax: gst.totalTax,
      _gst: gst,
    });
  }

  const rawAdj = round2(Number(input.priceAdjustment || 0));
  const discount = rawAdj < 0 ? round2(Math.abs(rawAdj)) : 0;
  const extraCharge = rawAdj > 0 ? rawAdj : 0;
  const gstSummary = summarizeDocumentGst(
    lineItems.map((l) => l._gst),
    Number(order.shippingCharge || 0) + extraCharge
  );

  const newTotalAmount = round2(Math.max(0, gstSummary.grandTotal - discount));
  const alreadyPaid = getOrderPaidAmount(order);

  let nextPaymentStatus = order.paymentStatus;
  if (alreadyPaid > 0) {
    if (newTotalAmount > alreadyPaid) {
      nextPaymentStatus = PaymentStatuses.PARTIALLY_PAID;
    } else if (newTotalAmount < alreadyPaid) {
      nextPaymentStatus = PaymentStatuses.REFUND_PENDING;
    } else {
      nextPaymentStatus = PaymentStatuses.PAID;
    }
  } else if (order.paymentStatus === PaymentStatuses.REFUND_PENDING || order.paymentStatus === PaymentStatuses.REFUND_COMPLETED) {
    nextPaymentStatus = order.paymentMethod === 'cod' ? PaymentStatuses.COD_PENDING : PaymentStatuses.PENDING;
  }

  const updated = await prisma.$transaction(async (tx: any) => {
    // 1. Restore previous item stock if not already restored
    if (!order.stockRestored && order.items?.length) {
      await restoreProductStock(
        tx,
        order.items.map((i: any) => ({ productId: i.productId, quantity: i.quantity })),
        user.id,
        `Product exchange (removed) on ${order.orderNumber}`
      );
    }

    // 2. Deduct stock for new items
    await deductProductStock(
      tx,
      lineItems.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      user.id,
      `Product exchange (added) on ${order.orderNumber}`
    );

    // 3. Replace OrderItems
    await tx.orderItem.deleteMany({ where: { orderId } });

    // 4. Void unpaid linked invoices so a fresh invoice reflects new items/totals
    if (order.invoices?.length) {
      for (const inv of order.invoices) {
        if (Number(inv.paidAmount || 0) === 0) {
          await tx.invoice.update({
            where: { id: inv.id },
            data: {
              status: 'void',
              voidedAt: now,
              voidReason: `Order ${order.orderNumber} products exchanged`,
            },
          });
        }
      }
    }

    const oldTotal = Number(order.totalAmount || 0);
    const priceDiff = round2(newTotalAmount - oldTotal);
    const adjNote = input.adjustmentNote?.trim()
      ? ` | Adjustment: ₹${rawAdj} (${input.adjustmentNote.trim()})`
      : rawAdj !== 0
      ? ` | Adjustment: ₹${rawAdj}`
      : '';

    const ord = await tx.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatuses.ORDER_RECEIVED,
        paymentStatus: nextPaymentStatus,
        subtotal: round2(subtotal + extraCharge),
        discount,
        taxableAmount: gstSummary.taxableAmount,
        cgstAmount: gstSummary.cgstAmount,
        sgstAmount: gstSummary.sgstAmount,
        igstAmount: gstSummary.igstAmount,
        totalTax: gstSummary.totalTax,
        totalAmount: newTotalAmount,
        stockRestored: false,
        packedAt: null,
        packedById: null,
        cancelledAt: null,
        cancelReason: null,
        returnedAt: null,
        returnedById: null,
        returnReason: null,
        customerNotes: `${order.customerNotes ? order.customerNotes + ' | ' : ''}Exchanged on ${now.toISOString().slice(0, 10)}${adjNote}`,
        items: {
          create: lineItems.map(({ _gst, ...itemData }) => itemData),
        },
      },
      include: {
        items: { include: { product: true } },
        customer: true,
      },
    });

    if (order.leadId) {
      await tx.interaction.create({
        data: {
          leadId: order.leadId,
          userId: user.id,
          type: 'note',
          note: `Order ${order.orderNumber} products exchanged. Old Total: ₹${oldTotal.toFixed(2)}, New Total: ₹${newTotalAmount.toFixed(2)} (Variation: ${priceDiff >= 0 ? '+' : ''}₹${priceDiff.toFixed(2)})${adjNote}.`,
          occurredAt: now,
        },
      });
    }

    return ord;
  });

  await recordAuditLog({
    userId: user.id,
    entity: 'order',
    entityId: orderId,
    action: 'ORDER_PRODUCTS_EXCHANGED',
    after: {
      oldTotalAmount: Number(order.totalAmount || 0),
      newTotalAmount,
      priceAdjustment: rawAdj,
      paymentStatus: nextPaymentStatus,
    },
    ip,
    userAgent,
  });

  return updated;
}

export interface CollectOrderPaymentInput {
  paymentMethod: 'cash' | 'upi' | 'card' | 'bank_transfer' | 'package';
  coveredByPackage?: boolean;
  coveredPackageName?: string;
  referenceNumber?: string;
  notes?: string;
}

/**
 * Collects payment for an order (Pharmacy counter / pending order) or marks it Covered by Package.
 */
export async function collectOrderPayment(
  orderId: number,
  input: CollectOrderPaymentInput,
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, ...scopeWhere(user, 'order', Permissions.ORDER_VIEW) },
    include: {
      invoices: { where: { status: { not: 'void' } } },
    },
  });

  if (!order) {
    const err = new Error('Order not found or access denied');
    (err as any).statusCode = 404;
    throw err;
  }

  if (order.status === OrderStatuses.CANCELLED) {
    const err = new Error('Cannot collect payment for a cancelled order');
    (err as any).statusCode = 400;
    throw err;
  }

  if (order.paymentStatus === PaymentStatuses.PAID) {
    const err = new Error('Order is already marked as paid');
    (err as any).statusCode = 400;
    throw err;
  }

  const isPackage = Boolean(input.coveredByPackage || input.paymentMethod === 'package');
  const resolvedMethod = isPackage ? 'package' : input.paymentMethod;
  const pkgLabel = input.coveredPackageName?.trim() || 'Treatment Package';
  const now = new Date();

  let nextNotes = order.customerNotes || '';
  if (isPackage) {
    const tag = `[Covered under Package: ${pkgLabel}]`;
    nextNotes = nextNotes ? `${nextNotes} | ${tag}` : tag;
  } else if (input.notes?.trim()) {
    nextNotes = nextNotes ? `${nextNotes} | ${input.notes.trim()}` : input.notes.trim();
  }

  const updated = await prisma.$transaction(async (tx: any) => {
    const ord = await tx.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: PaymentStatuses.PAID,
        paymentMethod: resolvedMethod,
        customerNotes: nextNotes || null,
      },
      include: {
        customer: true,
        items: { include: { product: true } },
      },
    });

    for (const inv of order.invoices) {
      const totalAmt = round2(Number(inv.totalAmount || 0));
      const dueAmt = round2(Number(inv.balanceDue || 0));

      if (isPackage) {
        await tx.invoice.update({
          where: { id: inv.id },
          data: {
            status: 'paid',
            paidAmount: totalAmt,
            balanceDue: 0,
            coveredByPackage: true,
            coveredPackageName: pkgLabel,
          },
        });
      } else {
        if (dueAmt > 0) {
          const receiptNumber = await generateReceiptNumber(tx);
          await tx.payment.create({
            data: {
              receiptNumber,
              invoiceId: inv.id,
              branchId: inv.branchId,
              amount: dueAmt,
              paymentMethod: resolvedMethod,
              paymentType: 'payment',
              referenceNumber: input.referenceNumber?.trim() || null,
              notes: input.notes?.trim() || `Pharmacy payment for ${order.orderNumber}`,
              recordedById: user.id,
              paymentDate: now,
            },
          });
        }
        await tx.invoice.update({
          where: { id: inv.id },
          data: {
            status: 'paid',
            paidAmount: totalAmt,
            balanceDue: 0,
          },
        });
      }
    }

    if (order.customerId) {
      await tx.customerInteraction.create({
        data: {
          customerId: order.customerId,
          orderId: order.id,
          createdById: user.id,
          type: 'note',
          note: isPackage
            ? `Order ${order.orderNumber} marked Paid (Covered under Package: ${pkgLabel}).`
            : `Collected ₹${Number(order.totalAmount).toFixed(2)} for Order ${order.orderNumber} via ${resolvedMethod.toUpperCase()}${input.referenceNumber ? ` (Ref: ${input.referenceNumber})` : ''}.`,
          occurredAt: now,
        },
      });
    }

    return ord;
  });

  if (order.invoices.length === 0 && !isPackage && Number(order.totalAmount) > 0) {
    await createInvoice(
      {
        invoiceType: 'order',
        status: 'issued',
        discountAmount: 0,
        isInterState: order.isInterState,
        orderId: order.id,
        branchId: order.branchId || undefined,
        initialPayment: {
          amount: Number(order.totalAmount),
          paymentMethod: resolvedMethod as any,
          referenceNumber: input.referenceNumber?.trim() || undefined,
          notes: input.notes?.trim() || `Pharmacy payment for ${order.orderNumber}`,
        },
      },
      user as any
    );
  }

  await recordAuditLog({
    userId: user.id,
    action: 'ORDER_PAYMENT_COLLECTED',
    entity: 'order',
    entityId: orderId,
    after: {
      paymentStatus: PaymentStatuses.PAID,
      paymentMethod: resolvedMethod,
      coveredByPackage: isPackage,
    },
    ip,
    userAgent,
  });

  return updated;
}

export interface ListOrdersQuery {
  status?: string;
  search?: string;
  courierPartnerId?: number;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

/**
 * Lists orders with status tab filtering, search, and pagination
 */
export async function listOrders(user: UserContext, query: ListOrdersQuery) {
  const orderScope = getEffectiveScope(user, Permissions.ORDER_VIEW);
  const onlineConsultScope = getEffectiveScope(user, Permissions.ONLINE_CONSULT_ORDERS_VIEW);
  const isOnlineConsultOnly = orderScope === 'none' && onlineConsultScope !== 'none';
  const scopeCondition = isOnlineConsultOnly ? {} : scopeWhere(user, 'order', Permissions.ORDER_VIEW);

  const baseWhere: any = { ...scopeCondition };
  const effectiveChannel = isOnlineConsultOnly ? 'courier' : (query as any).channel;

  if (effectiveChannel === 'counter') {
    const counterFilter = {
      OR: [
        { shippingAddress: { startsWith: 'Campus Walk-in' } },
        { shippingAddress: { startsWith: 'Hospital Pharmacy' } },
        { shippingAddress: { startsWith: 'OPD Dispensary' } },
        { customerNotes: { contains: 'Hospital Pharmacy' } },
        { customerNotes: { contains: 'OTC Counter Sale' } },
      ],
    };
    baseWhere.AND = [...(baseWhere.AND || []), counterFilter];
  } else if (effectiveChannel === 'courier') {
    const courierFilter = {
      AND: [
        { NOT: { shippingAddress: { startsWith: 'Campus Walk-in' } } },
        { NOT: { shippingAddress: { startsWith: 'Hospital Pharmacy' } } },
        { NOT: { shippingAddress: { startsWith: 'OPD Dispensary' } } },
        {
          OR: [
            { customerNotes: null },
            {
              AND: [
                { NOT: { customerNotes: { contains: 'Hospital Pharmacy' } } },
                { NOT: { customerNotes: { contains: 'OTC Counter Sale' } } },
              ],
            },
          ],
        },
      ],
    };
    baseWhere.AND = [...(baseWhere.AND || []), courierFilter];
  }

  const where: any = { ...baseWhere };

  if (query.status && query.status !== 'all') {
    where.status = query.status;
  }

  if (query.courierPartnerId) {
    where.courierPartnerId = Number(query.courierPartnerId);
  }

  if (query.dateFrom || query.dateTo) {
    where.createdAt = {};
    if (query.dateFrom) {
      const df = String(query.dateFrom).trim();
      where.createdAt.gte = df.length === 10 ? new Date(`${df}T00:00:00.000Z`) : new Date(df);
    }
    if (query.dateTo) {
      const dt = String(query.dateTo).trim();
      where.createdAt.lte = dt.length === 10 ? new Date(`${dt}T23:59:59.999Z`) : new Date(dt);
    }
  }

  if (query.search) {
    const s = query.search.trim();
    const searchCondition = {
      OR: [
        { orderNumber: { contains: s } },
        { recipientName: { contains: s } },
        { phoneNumber: { contains: s } },
        { trackingNumber: { contains: s } },
        { customer: { name: { contains: s } } },
        { customer: { phone: { contains: s } } },
      ],
    };
    if (where.OR) {
      where.AND = [{ OR: where.OR }, searchCondition];
      delete where.OR;
    } else {
      where.OR = searchCondition.OR;
    }
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;

  const [orders, total, counts] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, sku: true, imageUrl: true },
            },
          },
        },
        customer: true,
        courierPartner: true,
        createdBy: { select: { id: true, name: true } },
        lead: {
          select: {
            id: true,
            status: true,
            owner: { select: { id: true, name: true } },
            appointments: {
              where: { status: 'booked' },
              orderBy: { startsAt: 'asc' },
              take: 1,
              select: { id: true, doctorName: true, startsAt: true, consultationMode: true },
            },
          },
        },
      },
    }),
    prisma.order.count({ where }),
    // Summary status counts for tabs (respecting date range if active)
    prisma.order.groupBy({
      by: ['status'],
      _count: true,
      where: where.createdAt ? { ...baseWhere, createdAt: where.createdAt } : baseWhere,
    }),
  ]);

  const statusCounts: Record<string, number> = {
    all: 0,
    order_received: 0,
    packed: 0,
    dispatched: 0,
    delivered: 0,
    out_of_stock: 0,
    returned: 0,
    refund_pending: 0,
    cancelled: 0,
  };

  for (const c of counts) {
    statusCounts[c.status] = c._count;
    statusCounts.all += c._count;
  }

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    statusCounts,
    counters: statusCounts,
  };
}

/**
 * Get full details of a specific order
 */
export async function getOrderDetails(orderId: number, user: UserContext) {
  const orderScope = getEffectiveScope(user, Permissions.ORDER_VIEW);
  const onlineConsultScope = getEffectiveScope(user, Permissions.ONLINE_CONSULT_ORDERS_VIEW);
  const isOnlineConsultOnly = orderScope === 'none' && onlineConsultScope !== 'none';
  const scopeCondition = isOnlineConsultOnly ? {} : scopeWhere(user, 'order', Permissions.ORDER_VIEW);

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      ...scopeCondition,
    },
    include: {
      items: {
        include: {
          product: {
            include: {
              category: true,
            },
          },
        },
      },
      customer: true,
      courierPartner: true,
      lead: {
        select: {
          id: true,
          status: true,
          name: true,
          mobile: true,
          source: { select: { labelEn: true } },
          campaign: { select: { name: true } },
          owner: { select: { id: true, name: true } },
          appointments: {
            where: { status: 'booked' },
            orderBy: { startsAt: 'asc' },
            take: 1,
            select: { id: true, doctorName: true, startsAt: true, consultationMode: true },
          },
        },
      },
      createdBy: { select: { id: true, name: true, email: true } },
      packedBy: { select: { id: true, name: true } },
      dispatchedBy: { select: { id: true, name: true } },
      deliveredBy: { select: { id: true, name: true } },
      returnedBy: { select: { id: true, name: true } },
      returnReceivedBy: { select: { id: true, name: true } },
      refundedBy: { select: { id: true, name: true } },
      invoices: {
        where: { status: { not: 'void' } },
        orderBy: { id: 'desc' },
        take: 1,
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          totalAmount: true,
          paidAmount: true,
          balanceDue: true,
        },
      },
    },
  });

  if (!order) {
    throw new Error('Order not found or access denied.');
  }

  return order;
}

/**
 * Books a hospital appointment directly from an online/courier order.
 * Preserves the original telecaller's lead ownership so booking follow-ups
 * route to that telecaller, then Reception and Consultation as per workflow.
 */
export async function bookAppointmentFromOrder(
  orderId: number,
  input: BookAppointmentInput,
  user: UserContext,
  ip?: string,
  userAgent?: string
) {
  const order = await getOrderDetails(orderId, user);
  let targetLead: any = null;

  if (order.leadId) {
    targetLead = await prisma.lead.findUnique({
      where: { id: order.leadId },
      include: { branch: { select: { timezone: true } } },
    });
  }

  if (!targetLead) {
    const phoneRaw = order.phoneNumber || order.customer?.phone || '';
    const phoneNorm = order.customer?.phoneNorm || normalizePhoneNumber(phoneRaw);

    if (phoneNorm && phoneNorm !== 'WALKIN_GUEST') {
      targetLead = await prisma.lead.findFirst({
        where: { mobileNorm: phoneNorm, archivedAt: null },
        include: { branch: { select: { timezone: true } } },
        orderBy: { createdAt: 'desc' },
      });
    }

    if (!targetLead) {
      let branchId = order.branchId || user.branchIds?.[0];
      const [defaultBranch, defaultDept, defaultSource] = await Promise.all([
        branchId ? Promise.resolve({ id: branchId }) : prisma.branch.findFirst({ select: { id: true } }),
        prisma.department.findFirst({ select: { id: true } }),
        prisma.source.findFirst({ select: { id: true } }),
      ]);
      branchId = defaultBranch?.id || 1;

      targetLead = await prisma.lead.create({
        data: {
          name: order.recipientName || order.customer?.name || 'Order Patient',
          mobile: phoneRaw || 'N/A',
          mobileNorm: phoneNorm || `ORD_${order.id}`,
          branchId,
          departmentId: defaultDept?.id || 1,
          sourceId: defaultSource?.id || 1,
          leadType: 'treatment',
          status: 'active',
          priority: 'hot',
          ownerId: order.createdById,
          concern: `Created from Order ${order.orderNumber} during online doctor consultation`,
        },
        include: { branch: { select: { timezone: true } } },
      });
    }

    await prisma.order.update({
      where: { id: order.id },
      data: { leadId: targetLead.id },
    });
  }

  return executeBookAppointmentForLead(targetLead, input, user, ip, userAgent);
}

