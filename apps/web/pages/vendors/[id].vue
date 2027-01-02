<template>
  <div class="space-y-6 max-w-6xl mx-auto pb-12">
    <!-- Breadcrumb & Actions -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div class="flex items-center space-x-2 text-xs text-slate-500">
        <NuxtLink to="/vendors" class="hover:text-teal-600 font-semibold flex items-center gap-1">
          <span>← Back to Vendors</span>
        </NuxtLink>
        <span>/</span>
        <span class="text-slate-700 dark:text-slate-300 font-semibold">{{ vendor?.name || 'Vendor' }}</span>
      </div>

      <div v-if="vendor && canManage" class="flex items-center gap-2">
        <button
          type="button"
          @click="openBillModal"
          class="min-h-[38px] px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
        >
          <span>+ Record Bill</span>
        </button>
        <button
          type="button"
          @click="openPaymentModal()"
          class="min-h-[38px] px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
        >
          <span>💸 Record Payment</span>
        </button>
      </div>
    </div>

    <div v-if="loading" class="py-20 flex flex-col items-center justify-center space-y-2">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
      <span class="text-xs text-slate-500">Loading vendor ledger...</span>
    </div>

    <div v-else-if="!vendor" class="p-8 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200">
      <p class="text-sm text-slate-500">Vendor not found.</p>
    </div>

    <div v-else class="space-y-6">
      <!-- Profile Header Card -->
      <div class="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-4">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div class="flex items-center flex-wrap gap-2.5">
              <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">{{ vendor.name }}</h1>
              <span
                v-if="vendor.defaultExpenseHeader"
                class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
              >
                {{ vendor.defaultExpenseHeader.name }}
              </span>
              <span
                v-if="(vendor.summary?.payableDue || 0) > 0"
                class="px-3 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200"
              >
                Payable Due: ₹{{ formatMoney(vendor.summary.payableDue) }}
              </span>
              <span
                v-else-if="(vendor.summary?.creditAvailable || 0) > 0"
                class="px-3 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
              >
                Advance Credit: ₹{{ formatMoney(vendor.summary.creditAvailable) }}
              </span>
              <span
                v-else
                class="px-3 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600"
              >
                Settled
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2">
              <div v-if="vendor.contactPerson">👤 {{ vendor.contactPerson }}</div>
              <div v-if="vendor.phone">📞 {{ vendor.phone }}</div>
              <div v-if="vendor.email">✉️ {{ vendor.email }}</div>
              <div v-if="vendor.gstin" class="font-mono">GSTIN: {{ vendor.gstin }}</div>
              <div v-if="vendor.address">📍 {{ vendor.address }}</div>
            </div>
          </div>

          <div class="flex items-center gap-5 text-right">
            <div>
              <div class="text-[11px] text-slate-400 uppercase tracking-wider">Total Billed</div>
              <div class="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                ₹{{ formatMoney(vendor.summary?.totalBilled) }}
              </div>
            </div>
            <div class="h-8 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <div class="text-[11px] text-slate-400 uppercase tracking-wider">Total Paid</div>
              <div class="text-xl font-bold text-teal-600 dark:text-teal-400 mt-0.5">
                ₹{{ formatMoney(vendor.summary?.totalPaid) }}
              </div>
            </div>
            <div class="h-8 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <div class="text-[11px] text-slate-400 uppercase tracking-wider">
                {{ (vendor.summary?.netBalance || 0) >= 0 ? 'Advance Credit' : 'Balance Due' }}
              </div>
              <div
                :class="[
                  'text-xl font-bold mt-0.5',
                  (vendor.summary?.payableDue || 0) > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : (vendor.summary?.creditAvailable || 0) > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
                ]"
              >
                ₹{{ formatMoney(Math.abs(vendor.summary?.netBalance || 0)) }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        <button
          v-for="tab in [
            { id: 'bills', label: `Bills / Expenses (${vendor.expenses?.length || 0})` },
            { id: 'payments', label: `Payments (${vendor.payments?.length || 0})` },
            { id: 'ledger', label: `Combined Ledger (${vendor.ledger?.length || 0})` },
          ]"
          :key="tab.id"
          type="button"
          @click="activeTab = tab.id as any"
          :class="[
            'px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer',
            activeTab === tab.id
              ? 'bg-teal-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
          ]"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- Tab 1: Bills -->
      <div v-if="activeTab === 'bills'" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div v-if="!vendor.expenses?.length" class="p-10 text-center text-sm text-slate-400">
          No bills recorded for this vendor yet.
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th class="px-4 py-3">Bill #</th>
                <th class="px-4 py-3">Date</th>
                <th class="px-4 py-3">Header</th>
                <th class="px-4 py-3 text-right">Bill Amount</th>
                <th class="px-4 py-3 text-right">Paid</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
              <tr v-for="exp in vendor.expenses" :key="exp.id" class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30">
                <td class="px-4 py-3 font-semibold text-slate-900 dark:text-white">{{ exp.expenseNumber }}</td>
                <td class="px-4 py-3 text-xs text-slate-500">{{ formatDate(exp.expenseDate) }}</td>
                <td class="px-4 py-3">
                  <span class="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs font-medium">
                    {{ exp.expenseHeader?.name || exp.category }}
                  </span>
                  <div v-if="exp.notes" class="text-[11px] text-slate-400 mt-0.5">{{ exp.notes }}</div>
                </td>
                <td class="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                  ₹{{ formatMoney(exp.amount) }}
                </td>
                <td class="px-4 py-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300">
                  <div>₹{{ formatMoney(exp.paidAmount) }}</div>
                  <div v-if="Number(exp.creditApplied || 0) > 0" class="text-[10px] text-emerald-600">
                    (incl. ₹{{ formatMoney(exp.creditApplied) }} credit)
                  </div>
                </td>
                <td class="px-4 py-3">
                  <span :class="statusBadgeClass(exp.paymentStatus)" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                    {{ statusLabel(exp) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right space-x-2">
                  <button
                    v-if="canManage && ['unpaid', 'partial'].includes(exp.paymentStatus)"
                    type="button"
                    @click="openPaymentModal(exp)"
                    class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Pay Due
                  </button>
                  <button
                    v-if="canManage"
                    type="button"
                    @click="deleteBill(exp.id)"
                    class="text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tab 2: Payments -->
      <div v-if="activeTab === 'payments'" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div v-if="!vendor.payments?.length" class="p-10 text-center text-sm text-slate-400">
          No payments recorded for this vendor yet.
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th class="px-4 py-3">Payment #</th>
                <th class="px-4 py-3">Date</th>
                <th class="px-4 py-3">Method &amp; Ref</th>
                <th class="px-4 py-3">Linked Bill</th>
                <th class="px-4 py-3 text-right">Amount</th>
                <th class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
              <tr v-for="p in vendor.payments" :key="p.id" class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30">
                <td class="px-4 py-3 font-semibold text-slate-900 dark:text-white">{{ p.paymentNumber }}</td>
                <td class="px-4 py-3 text-xs text-slate-500">{{ formatDate(p.paymentDate) }}</td>
                <td class="px-4 py-3 text-xs">
                  <span class="uppercase font-semibold">{{ p.paymentMethod.replace('_', ' ') }}</span>
                  <span v-if="p.referenceNumber" class="text-slate-400 ml-1">({{ p.referenceNumber }})</span>
                  <div v-if="p.notes" class="text-[11px] text-slate-400 mt-0.5">{{ p.notes }}</div>
                </td>
                <td class="px-4 py-3 text-xs font-mono">
                  {{ p.expense?.expenseNumber || 'General / Advance' }}
                </td>
                <td class="px-4 py-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{{ formatMoney(p.amount) }}
                </td>
                <td class="px-4 py-3 text-right">
                  <button
                    v-if="canManage"
                    type="button"
                    @click="deletePayment(p.id)"
                    class="text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tab 3: Combined Ledger -->
      <div v-if="activeTab === 'ledger'" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div v-if="!vendor.ledger?.length" class="p-10 text-center text-sm text-slate-400">
          No ledger entries yet.
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th class="px-4 py-3">Date</th>
                <th class="px-4 py-3">Ref #</th>
                <th class="px-4 py-3">Description</th>
                <th class="px-4 py-3 text-right">Billed (+)</th>
                <th class="px-4 py-3 text-right">Paid (-)</th>
                <th class="px-4 py-3 text-right">Running Balance</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
              <tr v-for="row in vendor.ledger" :key="row.id" class="hover:bg-slate-50/80 dark:hover:bg-slate-700/30">
                <td class="px-4 py-3 text-xs text-slate-500">{{ formatDate(row.date) }}</td>
                <td class="px-4 py-3 font-mono text-xs font-semibold">{{ row.refNumber }}</td>
                <td class="px-4 py-3 text-xs">
                  <div class="font-medium text-slate-800 dark:text-slate-200">{{ row.description }}</div>
                  <div v-if="row.notes" class="text-[11px] text-slate-400">{{ row.notes }}</div>
                </td>
                <td class="px-4 py-3 text-right font-mono text-xs text-rose-600">
                  {{ row.billedAmount > 0 ? `₹${formatMoney(row.billedAmount)}` : '—' }}
                </td>
                <td class="px-4 py-3 text-right font-mono text-xs text-emerald-600">
                  {{ row.paidAmount > 0 ? `₹${formatMoney(row.paidAmount)}` : '—' }}
                </td>
                <td class="px-4 py-3 text-right font-mono text-xs font-bold">
                  <span v-if="row.runningBalance < 0" class="text-rose-600">
                    ₹{{ formatMoney(Math.abs(row.runningBalance)) }} Due
                  </span>
                  <span v-else-if="row.runningBalance > 0" class="text-emerald-600">
                    ₹{{ formatMoney(row.runningBalance) }} Adv
                  </span>
                  <span v-else class="text-slate-500">₹0.00</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Record Bill Modal -->
    <UModal v-model="showBillModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Record Bill — {{ vendor?.name }}</h2>
          <button type="button" @click="showBillModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div
          v-if="(vendor?.summary?.creditAvailable || 0) > 0"
          class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1.5"
        >
          <label class="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 cursor-pointer">
            <input v-model="billForm.applyCredit" type="checkbox" class="rounded border-emerald-400 text-emerald-600" />
            <span>Apply ₹{{ formatMoney(vendor.summary.creditAvailable) }} available vendor advance credit</span>
          </label>
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Expense Header *</label>
            <select v-model="billForm.expenseHeaderId" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null" disabled>Select expense header...</option>
              <option v-for="h in headers" :key="h.id" :value="h.id">{{ h.name }}</option>
            </select>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Bill Amount (₹) *</label>
              <input v-model.number="billForm.amount" @input="onBillAmountChange" type="number" step="0.01" min="0.01" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Paid Now (₹)</label>
              <input v-model.number="billForm.paidAmount" type="number" step="0.01" min="0" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Method</label>
              <select v-model="billForm.paymentMethod" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Bill Date</label>
              <input v-model="billForm.expenseDate" type="date" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Reference / UTR #</label>
              <input v-model="billForm.referenceNumber" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
              <input v-model="billForm.notes" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>
        </div>

        <p v-if="modalError" class="text-xs font-semibold text-rose-600">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showBillModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer">Cancel</button>
          <button type="button" :disabled="submitting" @click="submitBill" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer">
            {{ submitting ? 'Saving...' : 'Save Bill' }}
          </button>
        </div>
      </div>
    </UModal>

    <!-- Record Payment Modal -->
    <UModal v-model="showPaymentModal">
      <div class="p-6 space-y-4 bg-white dark:bg-slate-800 rounded-2xl">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">
            {{ payForm.expenseId ? 'Pay Bill Due' : 'Record Vendor Payment' }}
          </h2>
          <button type="button" @click="showPaymentModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">
            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
          </button>
        </div>

        <div class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Amount Paid (₹) *</label>
              <input v-model.number="payForm.amount" type="number" step="0.01" min="0.01" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Method</label>
              <select v-model="payForm.paymentMethod" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Payment Date</label>
              <input v-model="payForm.paymentDate" type="date" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Reference / UTR #</label>
              <input v-model="payForm.referenceNumber" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input v-model="payForm.notes" type="text" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <p v-if="modalError" class="text-xs font-semibold text-rose-600">{{ modalError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="showPaymentModal = false" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer">Cancel</button>
          <button type="button" :disabled="submitting" @click="submitPayment" class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer">
            {{ submitting ? 'Saving...' : 'Confirm Payment' }}
          </button>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '~/stores/auth';

const route = useRoute();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const canManage = computed(() =>
  authStore.hasPermission('expense.manage') || authStore.hasPermission('accounts.manage')
);

const loading = ref(false);
const submitting = ref(false);
const vendor = ref<any>(null);
const headers = ref<any[]>([]);
const activeTab = ref<'bills' | 'payments' | 'ledger'>('bills');

const showBillModal = ref(false);
const showPaymentModal = ref(false);
const modalError = ref('');

const billForm = reactive({
  expenseHeaderId: null as number | null,
  amount: 0,
  paidAmount: 0,
  applyCredit: true,
  paymentMethod: 'bank_transfer',
  expenseDate: formatLocalDateYMD(),
  referenceNumber: '',
  notes: '',
});

const payForm = reactive({
  expenseId: null as number | null,
  amount: 0,
  paymentMethod: 'bank_transfer',
  paymentDate: formatLocalDateYMD(),
  referenceNumber: '',
  notes: '',
});

const authHeaders = (): Record<string, string> => {
  const token = authStore.token || authStore.accessToken;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const formatMoney = (val: any) =>
  Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDate = (d: string) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const statusBadgeClass = (status: string) => {
  if (status === 'paid') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (status === 'overpaid') return 'bg-teal-50 text-teal-700 border border-teal-200';
  if (status === 'partial') return 'bg-amber-50 text-amber-700 border border-amber-200';
  return 'bg-rose-50 text-rose-700 border border-rose-200';
};

const statusLabel = (exp: any) => {
  const bill = Number(exp.amount || 0);
  const paid = Number(exp.paidAmount || 0);
  if (exp.paymentStatus === 'partial') return `Partial (₹${formatMoney(bill - paid)} due)`;
  if (exp.paymentStatus === 'unpaid') return `Unpaid (₹${formatMoney(bill)} due)`;
  if (exp.paymentStatus === 'overpaid') return `Overpaid (+₹${formatMoney(paid - bill)})`;
  return 'Paid';
};

const fetchVendor = async () => {
  loading.value = true;
  try {
    const res = await fetch(`${apiBase}/vendors/${route.params.id}`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      vendor.value = await res.json();
    }
  } finally {
    loading.value = false;
  }
};

const fetchHeaders = async () => {
  const res = await fetch(`${apiBase}/expense-headers`, { headers: authHeaders(), credentials: 'include' });
  if (res.ok) {
    const json = await res.json();
    headers.value = json.data || [];
  }
};

const onBillAmountChange = () => {
  const credit = billForm.applyCredit ? Number(vendor.value?.summary?.creditAvailable || 0) : 0;
  billForm.paidAmount = Math.max(0, Number((Number(billForm.amount || 0) - credit).toFixed(2)));
};

const openBillModal = () => {
  modalError.value = '';
  billForm.expenseHeaderId = vendor.value?.defaultExpenseHeaderId || headers.value[0]?.id || null;
  billForm.amount = 0;
  billForm.paidAmount = 0;
  billForm.applyCredit = (vendor.value?.summary?.creditAvailable || 0) > 0;
  billForm.paymentMethod = 'bank_transfer';
  billForm.expenseDate = formatLocalDateYMD();
  billForm.referenceNumber = '';
  billForm.notes = '';
  showBillModal.value = true;
};

const submitBill = async () => {
  modalError.value = '';
  if (!billForm.expenseHeaderId) {
    modalError.value = 'Please select an expense header';
    return;
  }
  submitting.value = true;
  try {
    const res = await fetch(`${apiBase}/accounts/expenses`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        ...billForm,
        vendorId: Number(route.params.id),
        vendorName: vendor.value?.name || '',
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      modalError.value = err?.error?.message || 'Failed to record bill';
      return;
    }
    showBillModal.value = false;
    await fetchVendor();
  } finally {
    submitting.value = false;
  }
};

const openPaymentModal = (exp?: any) => {
  modalError.value = '';
  if (exp) {
    payForm.expenseId = exp.id;
    payForm.amount = Math.max(0, Number((Number(exp.amount) - Number(exp.paidAmount || 0)).toFixed(2)));
    payForm.notes = `Settlement for ${exp.expenseNumber}`;
  } else {
    payForm.expenseId = null;
    payForm.amount = Number(vendor.value?.summary?.payableDue || 0);
    payForm.notes = '';
  }
  payForm.paymentMethod = 'bank_transfer';
  payForm.paymentDate = formatLocalDateYMD();
  payForm.referenceNumber = '';
  showPaymentModal.value = true;
};

const submitPayment = async () => {
  modalError.value = '';
  if (!payForm.amount || payForm.amount <= 0) {
    modalError.value = 'Payment amount must be greater than zero';
    return;
  }
  submitting.value = true;
  try {
    const res = await fetch(`${apiBase}/vendors/${route.params.id}/payments`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(payForm),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      modalError.value = err?.error?.message || 'Failed to record payment';
      return;
    }
    showPaymentModal.value = false;
    await fetchVendor();
  } finally {
    submitting.value = false;
  }
};

const deleteBill = async (id: number) => {
  if (!confirm('Delete this bill and its linked payments?')) return;
  const res = await fetch(`${apiBase}/accounts/expenses/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
    credentials: 'include',
  });
  if (res.ok) await fetchVendor();
};

const deletePayment = async (paymentId: number) => {
  if (!confirm('Delete this vendor payment?')) return;
  const res = await fetch(`${apiBase}/vendors/${route.params.id}/payments/${paymentId}`, {
    method: 'DELETE',
    headers: authHeaders(),
    credentials: 'include',
  });
  if (res.ok) await fetchVendor();
};

onMounted(async () => {
  await Promise.all([fetchHeaders(), fetchVendor()]);
});
</script>

