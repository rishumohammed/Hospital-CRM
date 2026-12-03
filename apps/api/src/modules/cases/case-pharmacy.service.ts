import { prisma } from '../../database/client';
import { UserContext, scopeWhere } from '../rbac/scope';
import { Permissions } from '@hospital-crm/shared';
import { recordAuditLog } from '../audit/audit.service';
import { generateOrderNumber, normalizePhoneNumber } from '../orders/order.service';
import { deductProductStock } from '../products/product.service';

export interface PrescribeProductItem {
  productId: number;
  quantity: number;
  unit?: string;
  unitPrice?: number;
  dosageInstructions?: string;
}

export interface DispensePrescriptionInput {
  items: PrescribeProductItem[];
  paymentMethod?: 'cash' | 'upi' | 'card' | 'cod' | 'prepaid';
  paymentStatus?: 'pending' | 'paid';
  customerNotes?: string;
}

export async function dispenseCasePrescription(
  caseId: number,
  input: DispensePrescriptionInput,
  user: UserContext,
  ip?: string,
  userAgent?: string
): Promise<any> {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', Permissions.CASE_EDIT),
    },
    include: {
      patient: true,
      branch: true,
    },
  });

  if (!patientCase) {
    const err = new Error('Case not found or access denied');
    (err as any).statusCode = 404;
    throw err;
  }

  if (!input.items || input.items.length === 0) {
    const err = new Error('Prescription must include at least one medicine/product');
    (err as any).statusCode = 400;
    throw err;
  }

  const patient = patientCase.patient;
  const cleanPhone = normalizePhoneNumber(patient.mobileNorm);

  // Find or create ProductCustomer
  let customer = await prisma.productCustomer.findFirst({
    where: { phoneNorm: cleanPhone },
  });

  if (!customer) {
    customer = await prisma.productCustomer.create({
      data: {
        name: patient.name,
        phone: patient.mobileNorm,
        phoneNorm: cleanPhone,
        address: 'OPD Walk-in / Samad Elements Campus',
        city: 'Kottakkal',
        state: 'Kerala',
        pincode: '676503',
      },
    });
  }

  // Fetch products to calculate pricing
  const productIds = input.items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  let subtotal = 0;
  const orderItemsData: any[] = [];
  const itemSummaries: string[] = [];

  for (const item of input.items) {
    const prod = productMap.get(item.productId);
    if (!prod) {
      const err = new Error(`Product with ID ${item.productId} not found`);
      (err as any).statusCode = 400;
      throw err;
    }

    const price = item.unitPrice !== undefined ? item.unitPrice : Number(prod.price);
    const lineTotal = price * item.quantity;
    subtotal += lineTotal;

    orderItemsData.push({
      productId: item.productId,
      quantity: item.quantity,
      unit: item.unit?.trim() || prod.unit || 'pcs',
      unitPrice: price,
      totalPrice: lineTotal,
    });

    const itemUnit = item.unit?.trim() || prod.unit || 'pcs';
    itemSummaries.push(
      `${prod.name} (Qty: ${item.quantity} ${itemUnit}${item.dosageInstructions ? ' - ' + item.dosageInstructions : ''})`
    );
  }

  const orderNumber = await generateOrderNumber();
  const paymentStatus = input.paymentStatus || 'pending';
  const paymentMethod = input.paymentMethod || 'upi';

  const order = await prisma.order.create({
    data: {
      orderNumber,
      customerId: customer.id,
      leadId: patientCase.leadId || null,
      status: 'order_received', // In dispensary queue
      paymentMethod,
      paymentStatus,
      subtotal,
      totalAmount: subtotal,
      recipientName: patient.name,
      phoneNumber: cleanPhone,
      shippingAddress: 'OPD Dispensary Counter Collection',
      city: 'Kottakkal',
      state: 'Kerala',
      pincode: '676503',
      customerNotes: input.customerNotes
        ? `Prescribed in Case #${caseId} | ${input.customerNotes}`
        : `Prescribed in Case #${caseId} by Dr. Staff`,
      createdById: user.id,
      items: {
        create: orderItemsData,
      },
    },
    include: {
      items: {
        include: {
          product: { select: { id: true, name: true, sku: true, price: true, packSize: true } },
        },
      },
      customer: true,
    },
  });

  // Deduct stock quantity for dispensed items
  await deductProductStock(
    prisma,
    input.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    user.id,
    `Pharmacy Dispense #${order.orderNumber}`
  );

  // Log on Case Timeline
  await prisma.interaction.create({
    data: {
      type: 'note',
      direction: 'inbound',
      userId: user.id,
      caseId,
      note: `Prescription Dispensed to Pharmacy: Order #${order.orderNumber} (₹${subtotal.toLocaleString('en-IN')}). Items: ${itemSummaries.join(', ')}`,
      occurredAt: new Date(),
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'CASE_PRESCRIPTION_DISPENSED',
    entity: 'order',
    entityId: order.id,
    after: { caseId, orderNumber: order.orderNumber, subtotal, itemCount: input.items.length },
    ip,
    userAgent,
  });

  return order;
}

export async function getCasePrescriptions(caseId: number, user: UserContext): Promise<any[]> {
  const patientCase = await prisma.case.findFirst({
    where: {
      id: caseId,
      archivedAt: null,
      ...scopeWhere(user, 'case', Permissions.CASE_VIEW),
    },
    include: { patient: true },
  });

  if (!patientCase) {
    const err = new Error('Case not found or access denied');
    (err as any).statusCode = 404;
    throw err;
  }

  const cleanPhone = normalizePhoneNumber(patientCase.patient.mobileNorm);

  return prisma.order.findMany({
    where: {
      customer: { phoneNorm: cleanPhone },
    },
    include: {
      items: {
        include: {
          product: { select: { id: true, name: true, sku: true, price: true, packSize: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}
