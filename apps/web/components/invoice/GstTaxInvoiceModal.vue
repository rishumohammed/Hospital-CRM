<template>
  <UModal :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)" :ui="{ width: 'sm:max-w-4xl' }">
    <div v-if="order" class="p-6 space-y-4 bg-white text-slate-900 rounded-3xl">
      <!-- Top Controls -->
      <div class="flex items-center justify-between border-b border-slate-200 pb-3">
        <div class="flex items-center gap-3">
          <span class="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold uppercase tracking-wider">
            {{ isTaxInvoice ? 'GST Tax Invoice (Rule 46)' : 'Bill of Supply (GST Exempt)' }}
          </span>
          <select
            v-model="copyLabel"
            class="text-xs px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 font-semibold"
          >
            <option value="ORIGINAL FOR RECIPIENT">Original for Recipient</option>
            <option value="DUPLICATE FOR SUPPLIER">Duplicate for Supplier</option>
            <option value="TRIPLICATE FOR TRANSPORTER">Triplicate for Transporter</option>
          </select>
        </div>
        <div class="flex items-center gap-2">
          <UButton type="button" @click="printGstInvoice" color="teal" icon="i-heroicons-printer">
            Print / Download PDF
          </UButton>
          <button @click="$emit('update:modelValue', false)" class="p-1.5 text-slate-400 hover:text-slate-600">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>
      </div>

      <!-- Printable A4 Invoice Preview -->
      <div ref="invoicePrintArea" class="border border-slate-400 text-[11px] leading-snug text-slate-900 bg-white">
        <!-- Top Full-Width Title Strip -->
        <div class="border-b border-slate-400 px-3 py-1.5 bg-slate-50 flex items-center justify-between">
          <div class="w-40"></div>
          <div class="text-center">
            <div class="text-sm font-extrabold uppercase tracking-wider text-slate-900">
              {{ isTaxInvoice ? 'TAX INVOICE' : 'BILL OF SUPPLY' }}
            </div>
            <div class="text-[9px] text-slate-500">
              {{ isTaxInvoice ? '(Under Rule 46 of CGST Rules, 2017)' : '(Supply of Exempted Goods / Services)' }}
            </div>
          </div>
          <div class="w-40 text-right text-[9px] font-bold uppercase text-slate-700">
            ({{ copyLabel }})
          </div>
        </div>

        <!-- Full-Width Hospital Logo, Name, Address & Contact Header -->
        <div class="border-b border-slate-400 p-3 flex items-center gap-4 bg-white">
          <img
            :src="logoUrl"
            alt="Hospital Logo"
            class="h-12 w-auto max-w-[140px] object-contain shrink-0"
          />
          <div class="space-y-0.5 flex-1 min-w-0">
            <div class="text-sm font-extrabold uppercase tracking-wide text-slate-900">
              {{ branch?.legalName || branch?.name || "Samad's Elements" }}
            </div>
            <div class="text-[10px] font-semibold text-slate-600">
              Traditional Treatment Centre{{ branch?.name && branch?.legalName ? ` — ${branch.name}` : '' }}
            </div>
            <div class="text-[10px] text-slate-700">
              {{ branch?.address || 'Hospital Address Line 1, City, State - PIN' }}
            </div>
            <div class="text-[10px] text-slate-600 font-mono">
              Tel: {{ branch?.phone || '+91 00000 00000' }} · Email: {{ branch?.email || 'info@samadselements.com' }}
            </div>
            <div class="text-[10px] font-mono text-slate-700">
              <strong>GSTIN/UIN:</strong> {{ branch?.gstin || 'Not Configured' }} ·
              <span class="font-sans"><strong>State:</strong> {{ branch?.state || 'Kerala' }} (<strong>Code:</strong> {{ branch?.stateCode || '32' }})</span>
            </div>
          </div>
        </div>

        <!-- Buyer (Bill To / Ship To) & Invoice Metadata Grid -->
        <div class="grid grid-cols-12 border-b border-slate-400">
          <div class="col-span-7 p-3 border-r border-slate-400 space-y-2">
            <div class="space-y-0.5">
              <div class="text-[9px] uppercase font-bold text-slate-500">Buyer (Bill To)</div>
              <div class="font-bold text-xs">{{ order.recipientName || 'Walk-in Customer' }}</div>
              <div class="text-[10px] font-mono" v-if="order.phoneNumber && order.phoneNumber !== 'N/A'">Mob: {{ order.phoneNumber }}</div>
              <div class="text-[10px] text-slate-700" v-if="order.shippingAddress">{{ order.shippingAddress }}</div>
              <div class="text-[10px] font-mono" v-if="order.customerGstin">
                <strong>Customer GSTIN:</strong> {{ order.customerGstin }}
              </div>
            </div>
            <div v-if="order.city || order.state || order.pincode" class="pt-1 border-t border-dashed border-slate-300 space-y-0.5">
              <div class="text-[9px] uppercase font-bold text-slate-500">Consignee (Ship To)</div>
              <div class="text-[10px] text-slate-700">
                {{ [order.shippingAddress, order.city, order.state, order.pincode].filter(Boolean).join(', ') }}
              </div>
            </div>
          </div>

          <div class="col-span-5 grid grid-cols-2 text-[10px]">
            <div class="p-2 border-b border-r border-slate-300">
              <div class="text-[9px] text-slate-500 uppercase">Invoice No.</div>
              <div class="font-mono font-bold">{{ order.orderNumber }}</div>
            </div>
            <div class="p-2 border-b border-slate-300">
              <div class="text-[9px] text-slate-500 uppercase">Dated</div>
              <div class="font-mono font-semibold">{{ formattedDate }}</div>
            </div>
            <div class="p-2 border-b border-r border-slate-300">
              <div class="text-[9px] text-slate-500 uppercase">Place of Supply</div>
              <div class="font-semibold">{{ order.placeOfSupply || branch?.state || 'Intra-State' }}</div>
            </div>
            <div class="p-2 border-b border-slate-300">
              <div class="text-[9px] text-slate-500 uppercase">Reverse Charge</div>
              <div class="font-semibold">No</div>
            </div>
            <div class="p-2 border-r border-slate-300">
              <div class="text-[9px] text-slate-500 uppercase">Payment Mode</div>
              <div class="font-semibold uppercase">{{ order.paymentMethod || 'UPI' }}</div>
            </div>
            <div class="p-2">
              <div class="text-[9px] text-slate-500 uppercase">Payment Status</div>
              <div class="font-semibold uppercase">{{ order.paymentStatus || 'PAID' }}</div>
            </div>
          </div>
        </div>

        <!-- Itemized Particulars Table -->
        <table class="w-full border-collapse border-b border-slate-400 text-[10px]">
          <thead>
            <tr class="bg-slate-100 border-b border-slate-400 text-[9px] uppercase font-bold">
              <th class="p-1.5 border-r border-slate-300 text-center w-8">Sl</th>
              <th class="p-1.5 border-r border-slate-300 text-left">Description of Goods / Services</th>
              <th class="p-1.5 border-r border-slate-300 text-center w-20">HSN/SAC</th>
              <th class="p-1.5 border-r border-slate-300 text-center w-14">Qty (UQC)</th>
              <th class="p-1.5 border-r border-slate-300 text-right w-16">Rate</th>
              <th class="p-1.5 border-r border-slate-300 text-right w-20">Taxable Val</th>
              <template v-if="!order.isInterState">
                <th class="p-1.5 border-r border-slate-300 text-right w-20">CGST</th>
                <th class="p-1.5 border-r border-slate-300 text-right w-20">SGST</th>
              </template>
              <template v-else>
                <th class="p-1.5 border-r border-slate-300 text-right w-24">IGST</th>
              </template>
              <th class="p-1.5 text-right w-20">Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(it, idx) in (order.items || [])" :key="it.id || idx" class="border-b border-slate-200">
              <td class="p-1.5 border-r border-slate-300 text-center font-mono">{{ Number(idx) + 1 }}</td>
              <td class="p-1.5 border-r border-slate-300 font-semibold">{{ it.product?.name || 'Medicine' }}</td>
              <td class="p-1.5 border-r border-slate-300 text-center font-mono">{{ it.hsnCode || it.product?.hsnCode || '-' }}</td>
              <td class="p-1.5 border-r border-slate-300 text-center font-mono">{{ it.quantity }} NOS</td>
              <td class="p-1.5 border-r border-slate-300 text-right font-mono">{{ fmt(it.unitPrice) }}</td>
              <td class="p-1.5 border-r border-slate-300 text-right font-mono">{{ fmt(it.taxableAmount ?? it.totalPrice) }}</td>
              <template v-if="!order.isInterState">
                <td class="p-1.5 border-r border-slate-300 text-right font-mono">
                  {{ fmt(it.cgstAmount || 0) }} <span class="text-[8px] text-slate-500">({{ Number(it.gstRate || 0) / 2 }}%)</span>
                </td>
                <td class="p-1.5 border-r border-slate-300 text-right font-mono">
                  {{ fmt(it.sgstAmount || 0) }} <span class="text-[8px] text-slate-500">({{ Number(it.gstRate || 0) / 2 }}%)</span>
                </td>
              </template>
              <template v-else>
                <td class="p-1.5 border-r border-slate-300 text-right font-mono">
                  {{ fmt(it.igstAmount || 0) }} <span class="text-[8px] text-slate-500">({{ Number(it.gstRate || 0) }}%)</span>
                </td>
              </template>
              <td class="p-1.5 text-right font-mono font-bold">{{ fmt(it.totalPrice) }}</td>
            </tr>
          </tbody>
        </table>

        <!-- Summary & Totals -->
        <div class="grid grid-cols-12 border-b border-slate-400">
          <div class="col-span-7 p-2.5 border-r border-slate-400 flex flex-col justify-between">
            <div>
              <div class="text-[9px] uppercase font-bold text-slate-500">Amount Chargeable (in words)</div>
              <div class="font-bold text-[11px] mt-0.5">INR {{ amountInWords(Number(order.totalAmount || 0)) }}</div>
            </div>
            <div class="text-[9px] text-slate-500 mt-2">
              Tax Amount Subject to Reverse Charge: <strong>Nil</strong>
            </div>
          </div>

          <div class="col-span-5 p-2.5 space-y-1 text-[10px]">
            <div class="flex justify-between">
              <span class="text-slate-600">Taxable Value:</span>
              <span class="font-mono">₹{{ fmt(order.taxableAmount ?? order.subtotal) }}</span>
            </div>
            <div v-if="Number(order.discount || 0) > 0" class="flex justify-between">
              <span class="text-slate-600">Discount:</span>
              <span class="font-mono">- ₹{{ fmt(order.discount) }}</span>
            </div>
            <div v-if="Number(order.shippingCharge || 0) > 0" class="flex justify-between">
              <span class="text-slate-600">Shipping Charge:</span>
              <span class="font-mono">₹{{ fmt(order.shippingCharge) }}</span>
            </div>
            <template v-if="!order.isInterState">
              <div class="flex justify-between">
                <span class="text-slate-600">Total CGST:</span>
                <span class="font-mono">₹{{ fmt(order.cgstAmount || 0) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-600">Total SGST:</span>
                <span class="font-mono">₹{{ fmt(order.sgstAmount || 0) }}</span>
              </div>
            </template>
            <div v-else class="flex justify-between">
              <span class="text-slate-600">Total IGST:</span>
              <span class="font-mono">₹{{ fmt(order.igstAmount || 0) }}</span>
            </div>
            <div class="flex justify-between text-xs font-extrabold border-t border-slate-300 pt-1">
              <span>Grand Total:</span>
              <span class="font-mono">₹{{ fmt(order.totalAmount) }}</span>
            </div>
          </div>
        </div>

        <!-- HSN / SAC Tax Summary Table -->
        <table class="w-full border-collapse border-b border-slate-400 text-[9px]">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-300 font-bold uppercase text-slate-600">
              <th class="p-1.5 border-r border-slate-300 text-left">HSN / SAC</th>
              <th class="p-1.5 border-r border-slate-300 text-right">Taxable Value</th>
              <template v-if="!order.isInterState">
                <th class="p-1.5 border-r border-slate-300 text-right">CGST Rate &amp; Amt</th>
                <th class="p-1.5 border-r border-slate-300 text-right">SGST Rate &amp; Amt</th>
              </template>
              <template v-else>
                <th class="p-1.5 border-r border-slate-300 text-right">IGST Rate &amp; Amt</th>
              </template>
              <th class="p-1.5 text-right">Total Tax</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="h in hsnBreakdown" :key="h.key" class="border-b border-slate-200">
              <td class="p-1.5 border-r border-slate-300 font-mono">{{ h.hsnCode }}</td>
              <td class="p-1.5 border-r border-slate-300 text-right font-mono">₹{{ fmt(h.taxable) }}</td>
              <template v-if="!order.isInterState">
                <td class="p-1.5 border-r border-slate-300 text-right font-mono">{{ h.gstRate / 2 }}% | ₹{{ fmt(h.cgst) }}</td>
                <td class="p-1.5 border-r border-slate-300 text-right font-mono">{{ h.gstRate / 2 }}% | ₹{{ fmt(h.sgst) }}</td>
              </template>
              <template v-else>
                <td class="p-1.5 border-r border-slate-300 text-right font-mono">{{ h.gstRate }}% | ₹{{ fmt(h.igst) }}</td>
              </template>
              <td class="p-1.5 text-right font-mono font-semibold">₹{{ fmt(h.totalTax) }}</td>
            </tr>
          </tbody>
        </table>

        <!-- Declaration & Authorized Signatory -->
        <div class="grid grid-cols-12 text-[9px]">
          <div class="col-span-7 p-2.5 border-r border-slate-400 space-y-1">
            <div class="font-bold uppercase text-slate-600">Declaration</div>
            <p class="text-slate-600">
              We declare that this invoice shows the actual price of the goods/services described and that all particulars are true and correct.
            </p>
          </div>
          <div class="col-span-5 p-2.5 flex flex-col justify-between text-right min-h-[70px]">
            <div class="font-bold">For {{ branch?.legalName || branch?.name || "Samad's Elements" }}</div>
            <div class="text-slate-500 pt-5 border-t border-dashed border-slate-300 mt-4">Authorised Signatory</div>
          </div>
        </div>
      </div>
    </div>
  </UModal>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { amountInWords, round2 } from '@hospital-crm/shared';

const props = defineProps<{
  modelValue: boolean;
  order: any | null;
  branch: any | null;
}>();

defineEmits<{
  (e: 'update:modelValue', val: boolean): void;
}>();

const copyLabel = ref('ORIGINAL FOR RECIPIENT');
const invoicePrintArea = ref<HTMLElement | null>(null);
const logoUrl = computed(() =>
  typeof window !== 'undefined' ? `${window.location.origin}/logo.webp` : '/logo.webp'
);

const isTaxInvoice = computed(() => {
  if (!props.order) return true;
  const tax = Number(props.order.totalTax || 0);
  const anyRate = (props.order.items || []).some((i: any) => Number(i.gstRate || 0) > 0);
  return tax > 0 || anyRate;
});

const formattedDate = computed(() => {
  if (!props.order?.createdAt) return '';
  return new Date(props.order.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
});

const hsnBreakdown = computed(() => {
  const map = new Map<string, { key: string; hsnCode: string; gstRate: number; taxable: number; cgst: number; sgst: number; igst: number; totalTax: number }>();
  for (const it of props.order?.items || []) {
    const hsnCode = it.hsnCode || it.product?.hsnCode || 'UNCLASSIFIED';
    const gstRate = Number(it.gstRate || 0);
    const key = `${hsnCode}__${gstRate}`;
    const cur = map.get(key) || { key, hsnCode, gstRate, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
    cur.taxable = round2(cur.taxable + Number(it.taxableAmount ?? it.totalPrice ?? 0));
    cur.cgst = round2(cur.cgst + Number(it.cgstAmount || 0));
    cur.sgst = round2(cur.sgst + Number(it.sgstAmount || 0));
    cur.igst = round2(cur.igst + Number(it.igstAmount || 0));
    cur.totalTax = round2(cur.totalTax + Number(it.totalTax || 0));
    map.set(key, cur);
  }
  return Array.from(map.values());
});

function fmt(val: any): string {
  return Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function printGstInvoice() {
  if (!invoicePrintArea.value) return;
  const win = window.open('', '_blank', 'width=900,height=750');
  if (!win) {
    window.print();
    return;
  }
  const html = invoicePrintArea.value.outerHTML;
  win.document.open();
  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Tax Invoice - ${props.order?.orderNumber || ''}</title>
        <style>
          @page { size: A4; margin: 10mm; }
          * { box-sizing: border-box; }
          body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; margin: 0; padding: 8px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .border { border: 1px solid #94a3b8; }
          .border-b { border-bottom: 1px solid #94a3b8; }
          .border-r { border-right: 1px solid #94a3b8; }
          .border-t { border-top: 1px solid #94a3b8; }
          .border-dashed { border-top-style: dashed; }
          .border-slate-400 { border-color: #94a3b8; }
          .border-slate-300 { border-color: #cbd5e1; }
          .border-slate-200 { border-color: #e2e8f0; }
          .bg-white { background: #fff; }
          .bg-slate-50 { background: #f8fafc; }
          .bg-slate-100 { background: #f1f5f9; }
          .grid { display: grid; }
          .grid-cols-12 { grid-template-columns: repeat(12, minmax(0, 1fr)); }
          .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .col-span-8 { grid-column: span 8 / span 8; }
          .col-span-7 { grid-column: span 7 / span 7; }
          .col-span-5 { grid-column: span 5 / span 5; }
          .col-span-4 { grid-column: span 4 / span 4; }
          .flex { display: flex; }
          .flex-1 { flex: 1 1 0%; }
          .flex-col { flex-direction: column; }
          .items-start { align-items: flex-start; }
          .items-center { align-items: center; }
          .items-end { align-items: flex-end; }
          .justify-center { justify-content: center; }
          .justify-between { justify-between: space-between; justify-content: space-between; }
          .min-w-0 { min-width: 0; }
          .whitespace-nowrap { white-space: nowrap; }
          .gap-3 { gap: 10px; }
          .gap-4 { gap: 14px; }
          .shrink-0 { flex-shrink: 0; }
          .h-12 { height: 48px; }
          .w-40 { width: 160px; }
          .py-1\.5 { padding-top: 5px; padding-bottom: 5px; }
          .w-auto { width: auto; }
          .max-w-\[140px\] { max-width: 140px; }
          .object-contain { object-fit: contain; }
          .text-base { font-size: 16px; }
          .tracking-wide { letter-spacing: 0.025em; }
          .p-3 { padding: 10px; }
          .p-2\.5 { padding: 8px; }
          .p-2 { padding: 6px; }
          .p-1\.5 { padding: 5px; }
          .px-3 { padding-left: 10px; padding-right: 10px; }
          .py-2 { padding-top: 6px; padding-bottom: 6px; }
          .pt-1 { padding-top: 4px; }
          .pt-5 { padding-top: 18px; }
          .mt-0\.5 { margin-top: 2px; }
          .mt-2 { margin-top: 6px; }
          .mt-4 { margin-top: 14px; }
          .space-y-0\.5 > * + * { margin-top: 2px; }
          .space-y-1 > * + * { margin-top: 4px; }
          .space-y-1\.5 > * + * { margin-top: 6px; }
          .w-full { width: 100%; }
          .w-36 { width: 140px; }
          .w-8 { width: 28px; }
          .w-14 { width: 56px; }
          .w-16 { width: 64px; }
          .w-20 { width: 80px; }
          .w-24 { width: 96px; }
          .min-h-\[70px\] { min-height: 70px; }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .text-left { text-align: left; }
          .text-sm { font-size: 14px; }
          .text-xs { font-size: 12px; }
          .text-\[11px\] { font-size: 11px; }
          .text-\[10px\] { font-size: 10px; }
          .text-\[9px\] { font-size: 9px; }
          .text-\[8px\] { font-size: 8px; }
          .font-extrabold { font-weight: 800; }
          .font-bold { font-weight: 700; }
          .font-semibold { font-weight: 600; }
          .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
          .uppercase { text-transform: uppercase; }
          .tracking-wider { letter-spacing: 0.05em; }
          .leading-snug { line-height: 1.35; }
          .text-slate-900 { color: #0f172a; }
          .text-slate-700 { color: #334155; }
          .text-slate-600 { color: #475569; }
          .text-slate-500 { color: #64748b; }
          table { width: 100%; border-collapse: collapse; }
        </style>
      </head>
      <body>${html}</body>
    </html>
  `);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 150);
}
</script>

