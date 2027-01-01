<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-16">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <NuxtLink to="/reports" class="text-xs font-semibold text-teal-600 hover:underline">
            ← Reports
          </NuxtLink>
          <span class="text-xs text-slate-400">• Tax &amp; Compliance</span>
        </div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
          <UIcon name="i-heroicons-document-text" class="w-6 h-6 text-teal-600" />
          <span>GST Tax &amp; GSTR-1 Summary Report</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Consolidated Taxable Value, CGST, SGST, IGST, B2B vs B2C split, and HSN/SAC summary across Orders, Pharmacy, and Labs.
        </p>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <input
          v-model="startDate"
          type="date"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
        />
        <span class="text-xs text-slate-400">to</span>
        <input
          v-model="endDate"
          type="date"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
        />
        <select
          v-if="branches.length > 1"
          v-model="selectedBranchId"
          @change="loadReport"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
        >
          <option :value="null">All Branches</option>
          <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
        </select>
        <button
          type="button"
          @click="loadReport"
          class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
        >
          Apply
        </button>
        <button
          type="button"
          @click="exportCsv"
          :disabled="invoices.length === 0"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-semibold disabled:opacity-40"
        >
          Export GSTR-1 CSV
        </button>
      </div>
    </div>

    <!-- Summary KPI Cards -->
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">Invoices</div>
        <div class="text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ summary.invoiceCount }}</div>
        <div class="text-[10px] text-slate-400 mt-0.5">B2B: {{ summary.b2bCount }} · B2C: {{ summary.b2cCount }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">Taxable Value</div>
        <div class="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">₹{{ summary.taxableAmount.toLocaleString('en-IN') }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">CGST</div>
        <div class="text-xl font-bold font-mono text-teal-600 mt-1">₹{{ summary.cgstAmount.toLocaleString('en-IN') }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">SGST</div>
        <div class="text-xl font-bold font-mono text-teal-600 mt-1">₹{{ summary.sgstAmount.toLocaleString('en-IN') }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <div class="text-[11px] font-semibold uppercase text-slate-400">IGST</div>
        <div class="text-xl font-bold font-mono text-blue-600 mt-1">₹{{ summary.igstAmount.toLocaleString('en-IN') }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
        <div class="text-[11px] font-semibold uppercase text-emerald-700 dark:text-emerald-300">Total Tax + Value</div>
        <div class="text-xl font-bold font-mono text-emerald-800 dark:text-emerald-200 mt-1">₹{{ summary.totalAmount.toLocaleString('en-IN') }}</div>
        <div class="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">Total GST: ₹{{ summary.totalTax.toLocaleString('en-IN') }}</div>
      </div>
    </div>

    <!-- HSN / SAC Summary Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div class="px-4 py-3 border-b border-slate-100 dark:border-slate-700 font-semibold text-sm text-slate-900 dark:text-slate-100">
        HSN / SAC Rate-Wise Summary
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-4">HSN / SAC</th>
              <th class="py-3 px-4 text-center">GST %</th>
              <th class="py-3 px-4 text-center">Qty</th>
              <th class="py-3 px-4 text-right">Taxable (₹)</th>
              <th class="py-3 px-4 text-right">CGST (₹)</th>
              <th class="py-3 px-4 text-right">SGST (₹)</th>
              <th class="py-3 px-4 text-right">IGST (₹)</th>
              <th class="py-3 px-4 text-right">Total (₹)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
            <tr v-for="h in hsnSummary" :key="`${h.hsnSac}-${h.gstRate}`">
              <td class="py-3 px-4 font-mono font-semibold">{{ h.hsnSac }}</td>
              <td class="py-3 px-4 text-center font-mono">{{ h.gstRate }}%</td>
              <td class="py-3 px-4 text-center font-mono">{{ h.count }}</td>
              <td class="py-3 px-4 text-right font-mono">₹{{ h.taxableAmount.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-4 text-right font-mono">₹{{ h.cgstAmount.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-4 text-right font-mono">₹{{ h.sgstAmount.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-4 text-right font-mono">₹{{ h.igstAmount.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-4 text-right font-mono font-bold">₹{{ h.totalAmount.toLocaleString('en-IN') }}</td>
            </tr>
            <tr v-if="hsnSummary.length === 0">
              <td colspan="8" class="py-8 text-center text-slate-400">No taxable records found for this period.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Invoice Ledger -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div class="px-4 py-3 border-b border-slate-100 dark:border-slate-700 font-semibold text-sm text-slate-900 dark:text-slate-100">
        Invoice Register
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-4">Invoice #</th>
              <th class="py-3 px-4">Date</th>
              <th class="py-3 px-4">Type</th>
              <th class="py-3 px-4">Party / GSTIN</th>
              <th class="py-3 px-4">Place of Supply</th>
              <th class="py-3 px-4 text-right">Taxable</th>
              <th class="py-3 px-4 text-right">CGST</th>
              <th class="py-3 px-4 text-right">SGST</th>
              <th class="py-3 px-4 text-right">IGST</th>
              <th class="py-3 px-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
            <tr v-for="inv in invoices" :key="inv.id">
              <td class="py-3 px-4 font-mono font-bold text-teal-700 dark:text-teal-300">{{ inv.invoiceNumber }}</td>
              <td class="py-3 px-4 text-slate-500">{{ new Date(inv.date).toLocaleDateString('en-GB') }}</td>
              <td class="py-3 px-4">{{ inv.type }}</td>
              <td class="py-3 px-4">
                <div class="font-semibold">{{ inv.partyName }}</div>
                <div v-if="inv.partyGstin" class="text-[10px] font-mono text-slate-500">{{ inv.partyGstin }}</div>
              </td>
              <td class="py-3 px-4 text-slate-500">{{ inv.placeOfSupply }}</td>
              <td class="py-3 px-4 text-right font-mono">₹{{ inv.taxableAmount.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-4 text-right font-mono">₹{{ inv.cgstAmount.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-4 text-right font-mono">₹{{ inv.sgstAmount.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-4 text-right font-mono">₹{{ inv.igstAmount.toLocaleString('en-IN') }}</td>
              <td class="py-3 px-4 text-right font-mono font-bold">₹{{ inv.totalAmount.toLocaleString('en-IN') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';

const api = useApi();

const today = formatLocalDateYMD();

const startDate = ref(today);
const endDate = ref(today);
const branches = ref<any[]>([]);
const selectedBranchId = ref<number | null>(null);

const summary = ref({
  invoiceCount: 0,
  taxableAmount: 0,
  cgstAmount: 0,
  sgstAmount: 0,
  igstAmount: 0,
  totalTax: 0,
  totalAmount: 0,
  b2bCount: 0,
  b2bTaxable: 0,
  b2cCount: 0,
  b2cTaxable: 0,
});
const hsnSummary = ref<any[]>([]);
const invoices = ref<any[]>([]);

async function fetchBranches() {
  try {
    const res: any = await api.get('/branches');
    branches.value = res?.branches || res?.data || (Array.isArray(res) ? res : []);
  } catch {}
}

async function loadReport() {
  try {
    const res: any = await api.get('/reports/business/gst-summary', {
      params: {
        startDate: startDate.value,
        endDate: endDate.value,
        ...(selectedBranchId.value ? { branchId: selectedBranchId.value } : {}),
      },
    });
    if (res) {
      summary.value = res.summary || summary.value;
      hsnSummary.value = res.hsnSummary || [];
      invoices.value = res.invoices || [];
    }
  } catch (err) {
    console.error('Failed to load GST summary:', err);
  }
}

function exportCsv() {
  const headers = ['Invoice #', 'Date', 'Type', 'Party Name', 'Party GSTIN', 'Place of Supply', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total Tax', 'Grand Total'];
  const rows = invoices.value.map((inv) => [
    inv.invoiceNumber,
    formatLocalDateYMD(new Date(inv.date)),
    inv.type,
    `"${(inv.partyName || '').replace(/"/g, '""')}"`,
    inv.partyGstin || '',
    `"${(inv.placeOfSupply || '').replace(/"/g, '""')}"`,
    inv.taxableAmount,
    inv.cgstAmount,
    inv.sgstAmount,
    inv.igstAmount,
    inv.totalTax,
    inv.totalAmount,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `GSTR1_Summary_${startDate.value}_to_${endDate.value}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

onMounted(async () => {
  await fetchBranches();
  await loadReport();
});
</script>

