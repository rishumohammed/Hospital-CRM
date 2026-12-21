import 'dotenv/config';
import { prisma } from './client';
import { calculateLineGst, summarizeDocumentGst, round2 } from '@hospital-crm/shared';

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const amountArg = args.find((a) => a.startsWith('--amount='));

  let targetShipping = 0;
  if (amountArg) {
    targetShipping = Number(amountArg.split('=')[1]);
  } else {
    const setting = await prisma.setting.findUnique({
      where: { key: 'shipping_label' },
    });
    const val = setting?.value as Record<string, any> | null;
    targetShipping = Number(val?.defaultShippingCharge ?? 0);
  }

  if (!Number.isFinite(targetShipping) || targetShipping <= 0) {
    console.log(
      `No positive Default Shipping Fee configured in Settings (found: ${targetShipping}). ` +
        `Set Default Shipping Fee in Settings -> Shipping & Label Settings (or pass --amount=60) and re-run.`
    );
    return;
  }

  console.log(`==> Backfilling shippingCharge = ₹${targetShipping} (${dryRun ? 'DRY RUN' : 'LIVE UPDATE'})`);

  const orders = await prisma.order.findMany({
    where: {
      shippingCharge: { not: targetShipping },
      status: { notIn: ['cancelled', 'returned', 'refund_pending'] },
      AND: [
        { NOT: { shippingAddress: { startsWith: 'Campus Walk-in' } } },
        { NOT: { shippingAddress: { startsWith: 'Hospital Pharmacy' } } },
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
    },
    include: {
      items: {
        include: {
          product: { select: { gstRate: true, taxInclusive: true } },
        },
      },
      invoices: {
        where: { status: { not: 'void' } },
        select: { id: true, invoiceNumber: true, paidAmount: true },
      },
    },
    orderBy: { id: 'asc' },
  });

  console.log(`==> Found ${orders.length} online/courier order(s) with shippingCharge != ₹${targetShipping}.`);
  if (orders.length === 0) return;

  let updatedOrders = 0;
  let updatedInvoices = 0;

  for (const order of orders) {
    const gstResults = order.items.map((it) =>
      calculateLineGst({
        unitPrice: Number(it.unitPrice),
        quantity: it.quantity,
        discount: 0,
        gstRate: Number(it.gstRate ?? it.product?.gstRate ?? 0),
        taxInclusive: it.product?.taxInclusive !== false,
        isInterState: order.isInterState,
      })
    );

    const docGst = summarizeDocumentGst(gstResults, targetShipping);
    const discount = Number(order.discount || 0);
    const newTotalAmount = round2(Math.max(0, docGst.grandTotal - discount));

    if (dryRun) {
      console.log(
        `  [DRY RUN] ${order.orderNumber} (status=${order.status}): shipping ₹${Number(order.shippingCharge)} -> ₹${targetShipping}, total ₹${Number(order.totalAmount)} -> ₹${newTotalAmount}`
      );
      updatedOrders++;
      continue;
    }

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          shippingCharge: targetShipping,
          taxableAmount: docGst.taxableAmount,
          cgstAmount: docGst.cgstAmount,
          sgstAmount: docGst.sgstAmount,
          igstAmount: docGst.igstAmount,
          totalTax: docGst.totalTax,
          totalAmount: newTotalAmount,
        },
      });

      for (const inv of order.invoices) {
        if (Number(inv.paidAmount) === 0) {
          await tx.invoice.update({
            where: { id: inv.id },
            data: {
              taxableAmount: docGst.taxableAmount,
              cgstAmount: docGst.cgstAmount,
              sgstAmount: docGst.sgstAmount,
              igstAmount: docGst.igstAmount,
              totalTax: docGst.totalTax,
              totalAmount: newTotalAmount,
              balanceDue: newTotalAmount,
            },
          });
          updatedInvoices++;
        }
      }
    });

    updatedOrders++;
  }

  console.log(
    `✓ Completed (${dryRun ? 'DRY RUN' : 'LIVE'}): ${updatedOrders} order(s) processed, ${updatedInvoices} unpaid invoice(s) synced.`
  );
}

main()
  .catch((err) => {
    console.error('Backfill failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
