<template>
  <div class="space-y-6 max-w-6xl mx-auto pb-12">
    <!-- Breadcrumb & Back Button -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-2 text-xs text-slate-500">
        <NuxtLink
          :to="route.query.from === 'online-orders' ? '/online-orders' : '/orders'"
          class="hover:text-teal-600 font-semibold flex items-center gap-1"
        >
          <span>← {{ route.query.from === 'online-orders' ? 'Back to Online Orders' : 'Back to Orders' }}</span>
        </NuxtLink>
        <span>/</span>
        <span class="font-mono text-slate-700 dark:text-slate-300 font-semibold">{{ order?.orderNumber || 'Order' }}</span>
      </div>

      <!-- Action Buttons -->
      <div v-if="order" class="flex items-center gap-2">
        <button
          type="button"
          @click="printAddressSticker"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4 text-teal-600" />
          <span>Print Address Sticker</span>
        </button>

        <button
          type="button"
          :disabled="printingInvoice"
          @click="printOrderInvoice"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-60"
        >
          <UIcon name="i-heroicons-document-text" class="w-4 h-4 text-indigo-600" />
          <span>{{ printingInvoice ? 'Preparing Invoice...' : 'Print Invoice' }}</span>
        </button>

        <button
          v-if="canBookFromOrder"
          type="button"
          @click="showOrderBookModal = true"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <UIcon name="i-heroicons-calendar-days" class="w-4 h-4" />
          <span>{{ order.lead?.appointments?.length ? 'Reschedule Appointment' : 'Book Appointment' }}</span>
        </button>

        <button
          v-if="canFulfillOrders && order.status === 'order_received'"
          @click="showPackModal = true"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs transition-colors flex items-center gap-1 shadow-xs"
        >
          <span>🏷️ Pack Order</span>
        </button>

        <button
          v-if="canFulfillOrders && order.status === 'order_received'"
          @click="showOutOfStockModal = true"
          class="min-h-[38px] px-3 py-1.5 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors"
        >
          <span>⚠️ Out of Stock</span>
        </button>

        <button
          v-if="canFulfillOrders && order.status === 'packed'"
          @click="showDispatchModal = true"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors flex items-center gap-1 shadow-xs"
        >
          <span>🚚 Dispatch with Courier</span>
        </button>

        <button
          v-if="canFulfillOrders && order.status === 'dispatched'"
          @click="showDeliverModal = true"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
        >
          <span>✅ Mark as Delivered</span>
        </button>

        <button
          v-if="canFulfillOrders && order.status === 'dispatched'"
          type="button"
          @click="exceptionModalsRef?.openReturn(order)"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-orange-300 text-orange-700 hover:bg-orange-50 text-xs font-semibold transition-colors cursor-pointer"
        >
          <span>↩ Mark Returned</span>
        </button>

        <button
          v-if="canFulfillOrders && ['returned', 'refund_pending'].includes(order.status) && !order.returnReceivedAt"
          type="button"
          @click="exceptionModalsRef?.openReturnReceived(order)"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
        >
          <span>✓ Confirm Return Received</span>
        </button>

        <button
          v-if="canFulfillOrders && (order.status === 'refund_pending' || order.paymentStatus === 'refund_pending')"
          type="button"
          @click="exceptionModalsRef?.openRefund(order)"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
        >
          <span>💸 Complete Refund</span>
        </button>

        <button
          v-if="canFulfillOrders && ['order_received', 'packed', 'out_of_stock', 'returned', 'refund_pending'].includes(order.status)"
          type="button"
          @click="exceptionModalsRef?.openExchange(order)"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-teal-300 text-teal-700 hover:bg-teal-50 text-xs font-semibold transition-colors cursor-pointer"
        >
          <span>🔄 Change Product</span>
        </button>

        <button
          v-if="canFulfillOrders && ['order_received', 'packed', 'out_of_stock'].includes(order.status)"
          type="button"
          @click="exceptionModalsRef?.openCancel(order)"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
        >
          <span>✕ Cancel Order</span>
        </button>

        <button
          v-if="canFulfillOrders && order.status === 'out_of_stock'"
          @click="showPackModal = true"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors flex items-center gap-1 shadow-xs"
        >
          <span>📦 Restocked & Pack</span>
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="py-20 flex flex-col items-center justify-center space-y-2">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
      <span class="text-xs text-slate-500">Loading order details...</span>
    </div>

    <div v-else-if="!order" class="p-8 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200">
      <p class="text-sm text-slate-500">Order not found.</p>
    </div>

    <!-- Order Content -->
    <div v-else class="space-y-6">
      <!-- Order Header Card -->
      <div class="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div class="flex items-center space-x-3">
              <h1 class="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
                {{ order.orderNumber }}
              </h1>
              <span
                :class="[
                  'inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border',
                  getStatusBadgeClass(order.status)
                ]"
              >
                <span class="w-2 h-2 rounded-full" :class="getStatusDotClass(order.status)" />
                <span>{{ formatStatusLabel(order.status) }}</span>
              </span>
            </div>
            <p class="text-xs text-slate-500 mt-1">
              Placed on {{ formatDate(order.createdAt) }}
              <span v-if="order.createdBy"> • Created by {{ order.createdBy.name }}</span>
            </p>
          </div>

          <div class="text-right">
            <div class="text-xs text-slate-400">Total Order Value</div>
            <div class="text-2xl font-bold text-teal-600">
              ₹{{ formatCurrency(order.totalAmount) }}
            </div>
            <div class="text-xs font-semibold text-slate-500 uppercase mt-0.5">
              {{ order.paymentMethod }} • {{ order.paymentStatus }}
            </div>
          </div>
        </div>

        <!-- Exception / Return / Refund Banners -->
        <div
          v-if="order.status === 'refund_pending' || order.paymentStatus === 'refund_pending'"
          class="p-3.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-purple-900 dark:text-purple-200 flex flex-wrap items-center justify-between gap-2"
        >
          <div>
            <strong>Refund Pending:</strong>
            <span v-if="order.cancelReason"> Cancellation reason: {{ order.cancelReason }}.</span>
            <span v-else-if="order.returnReason"> Return reason: {{ order.returnReason }}.</span>
            <span> Complete the refund to finalize cancellation/closure.</span>
          </div>
        </div>

        <div
          v-else-if="order.status === 'returned' || (order.status === 'refund_pending' && order.returnedAt)"
          class="p-3.5 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 text-xs text-orange-900 dark:text-orange-200 space-y-1.5"
        >
          <div>
            <strong>Order Returned (Undelivered):</strong> {{ order.returnReason || 'Returned without delivery' }}
            <span v-if="order.returnedAt"> • {{ formatDate(order.returnedAt) }}</span>
            <span v-if="order.returnedBy"> by {{ order.returnedBy.name }}</span>
          </div>
          <div v-if="order.returnReceivedAt" class="flex flex-wrap items-center gap-2 pt-1 border-t border-orange-200/70 dark:border-orange-800/70">
            <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 font-bold text-[11px]">
              ✓ Return Received Back ({{ (order.returnCondition || 'good').toUpperCase() }})
            </span>
            <span>{{ formatDate(order.returnReceivedAt) }}</span>
            <span v-if="order.returnReceivedBy">by {{ order.returnReceivedBy.name }}</span>
            <span class="px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-800 text-[11px] font-semibold">
              {{ order.stockRestored ? 'Stock Restored' : 'Stock Not Restored' }}
            </span>
            <span v-if="order.returnReceivedNotes" class="italic text-orange-800 dark:text-orange-300">
              — "{{ order.returnReceivedNotes }}"
            </span>
          </div>
          <div v-else class="flex items-center gap-2 pt-1 border-t border-orange-200/70 dark:border-orange-800/70">
            <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 font-bold text-[11px]">
              ⏳ Awaiting Physical Return
            </span>
            <span class="text-orange-800 dark:text-orange-300">
              Stock will be restored once the parcel is confirmed received back.
            </span>
          </div>
        </div>

        <div
          v-else-if="order.status === 'cancelled'"
          class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-900 dark:text-rose-200"
        >
          <strong>Order Cancelled:</strong> {{ order.cancelReason || 'Cancelled' }}
          <span v-if="order.cancelledAt"> • {{ formatDate(order.cancelledAt) }}</span>
          <span v-if="order.paymentStatus === 'refund_completed'" class="ml-2 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
            Refund Completed (₹{{ formatCurrency(order.refundAmount) }})
          </span>
        </div>

        <!-- Fulfillment Stepper -->
        <div class="pt-4 border-t border-slate-100 dark:border-slate-700">
          <div class="grid grid-cols-4 gap-2 text-center text-xs">
            <!-- Step 1: Received -->
            <div class="p-2.5 rounded-xl border bg-amber-50/70 border-amber-300 dark:bg-amber-950/40">
              <div class="font-bold text-amber-800 dark:text-amber-200">1. Order Received</div>
              <div class="text-[10px] text-slate-400 mt-0.5">{{ formatDateOnly(order.createdAt) }}</div>
              <div v-if="order.createdBy" class="text-[10px] text-amber-700/80 dark:text-amber-300/80 font-medium mt-0.5 truncate">
                by {{ order.createdBy.name }}
              </div>
            </div>

            <!-- Step 2: Packed -->
            <div
              :class="[
                'p-2.5 rounded-xl border transition-colors',
                order.packedAt
                  ? 'bg-blue-50/70 border-blue-300 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200 font-bold'
                  : 'bg-slate-50 border-slate-200 text-slate-400 dark:bg-slate-900/40 dark:border-slate-800'
              ]"
            >
              <div>2. Packed</div>
              <div class="text-[10px] text-slate-400 mt-0.5 font-normal">{{ order.packedAt ? formatDateOnly(order.packedAt) : 'Pending' }}</div>
              <div v-if="order.packedBy" class="text-[10px] text-blue-700/80 dark:text-blue-300/80 font-medium mt-0.5 truncate">
                by {{ order.packedBy.name }}
              </div>
            </div>

            <!-- Step 3: Dispatched -->
            <div
              :class="[
                'p-2.5 rounded-xl border transition-colors',
                order.dispatchedAt
                  ? 'bg-indigo-50/70 border-indigo-300 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200 font-bold'
                  : 'bg-slate-50 border-slate-200 text-slate-400 dark:bg-slate-900/40 dark:border-slate-800'
              ]"
            >
              <div>3. Dispatched</div>
              <div class="text-[10px] text-slate-400 mt-0.5 font-normal">{{ order.dispatchedAt ? formatDateOnly(order.dispatchedAt) : 'Pending' }}</div>
              <div v-if="order.dispatchedBy" class="text-[10px] text-indigo-700/80 dark:text-indigo-300/80 font-medium mt-0.5 truncate">
                by {{ order.dispatchedBy.name }}
              </div>
            </div>

            <!-- Step 4: Delivered -->
            <div
              :class="[
                'p-2.5 rounded-xl border transition-colors',
                order.deliveredAt
                  ? 'bg-emerald-50/70 border-emerald-300 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 font-bold'
                  : 'bg-slate-50 border-slate-200 text-slate-400 dark:bg-slate-900/40 dark:border-slate-800'
              ]"
            >
              <div>4. Delivered</div>
              <div class="text-[10px] text-slate-400 mt-0.5 font-normal">{{ order.deliveredAt ? formatDateOnly(order.deliveredAt) : 'Pending' }}</div>
              <div v-if="order.deliveredBy" class="text-[10px] text-emerald-700/80 dark:text-emerald-300/80 font-medium mt-0.5 truncate">
                by {{ order.deliveredBy.name }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Out of Stock Warning Banner (if applicable) -->
      <div
        v-if="order.status === 'out_of_stock'"
        class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 shadow-2xs space-y-2"
      >
        <div class="flex items-center gap-2 text-rose-800 dark:text-rose-200 font-bold text-sm">
          <span>⚠️ Awaiting Stock / Out of Stock</span>
        </div>
        <p class="text-xs text-rose-700 dark:text-rose-300">
          Reason: {{ order.outOfStockNote || 'Stock shortage at warehouse' }}
        </p>
        <div class="flex items-center gap-4 text-xs font-semibold text-rose-800 dark:text-rose-300">
          <span>📅 Expected Arrival: {{ order.backInStockDueAt ? formatDateOnly(order.backInStockDueAt) : 'Unspecified' }}</span>
          <span>•</span>
          <span>{{ order.customerInformed ? '✓ Customer informed via phone' : '⚠️ Customer not informed yet' }}</span>
        </div>
      </div>

      <!-- Two Column Details Grid -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Column 1 & 2: Items & Pricing -->
        <div class="md:col-span-2 space-y-6">
          <!-- Items Table Card -->
          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
            <div class="p-4 border-b border-slate-100 dark:border-slate-700 font-semibold text-sm text-slate-900 dark:text-slate-100">
              Ordered Items ({{ order.items?.length || 0 }})
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-sm">
                <thead>
                  <tr class="bg-slate-50 dark:bg-slate-900/50 text-slate-500 text-xs font-semibold uppercase">
                    <th class="py-3 px-4">Product Name & SKU</th>
                    <th class="py-3 px-4 text-right">Price</th>
                    <th class="py-3 px-4 text-center">Qty</th>
                    <th class="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-700 text-xs">
                  <tr v-for="item in order.items" :key="item.id">
                    <td class="py-3.5 px-4">
                      <div class="font-semibold text-slate-900 dark:text-slate-100">{{ item.product.name }}</div>
                      <div class="text-[11px] font-mono text-slate-400">{{ item.product.sku }}</div>
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono">
                      ₹{{ formatCurrency(item.unitPrice) }}
                    </td>
                    <td class="py-3.5 px-4 text-center font-bold">
                      x{{ item.quantity }} {{ item.unit || item.product?.unit || 'pcs' }}
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-slate-100">
                      ₹{{ formatCurrency(item.totalPrice) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Pricing Breakdown Footer -->
            <div class="p-4 bg-slate-50/60 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700 text-xs space-y-1.5">
              <div class="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span class="font-mono">₹{{ formatCurrency(order.subtotal) }}</span>
              </div>
              <div class="flex justify-between text-slate-500">
                <span>Shipping Fee</span>
                <span class="font-mono">₹{{ formatCurrency(order.shippingCharge) }}</span>
              </div>
              <div v-if="Number(order.discount) > 0" class="flex justify-between text-emerald-600">
                <span>Discount</span>
                <span class="font-mono">-₹{{ formatCurrency(order.discount) }}</span>
              </div>
              <div class="flex justify-between font-bold text-sm text-slate-900 dark:text-slate-100 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                <span>Total Amount</span>
                <span class="font-mono text-teal-600">₹{{ formatCurrency(order.totalAmount) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Column 3: Customer & Shipping & Courier Info -->
        <div class="space-y-6">
          <!-- Customer & Delivery Address Card -->
          <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Customer & Shipping</h3>
              <button
                type="button"
                @click="printAddressSticker"
                class="text-[11px] font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400 flex items-center gap-1 cursor-pointer"
                title="Print standard address sticker"
              >
                <UIcon name="i-heroicons-printer" class="w-3.5 h-3.5" />
                <span>Print Sticker</span>
              </button>
            </div>
            
            <div>
              <div class="font-bold text-slate-900 dark:text-slate-100 text-sm">
                {{ order.recipientName }}
              </div>
              <div class="text-xs text-slate-500 mt-0.5">
                📞 {{ order.phoneNumber }}
              </div>
              <div v-if="order.secondaryPhone" class="text-xs text-slate-400">
                Alt: {{ order.secondaryPhone }}
              </div>
              <div class="flex flex-wrap items-center gap-2 mt-2.5">
                <a
                  v-if="order.phoneNumber"
                  :href="`tel:${order.phoneNumber}`"
                  class="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <UIcon name="i-heroicons-phone" class="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
                <a
                  v-if="order.phoneNumber"
                  :href="`https://wa.me/${String(order.phoneNumber).replace(/[^0-9]/g, '')}`"
                  target="_blank"
                  class="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <UIcon name="i-heroicons-chat-bubble-left-right" class="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
              <div v-if="order.lead?.owner?.name || order.createdBy?.name" class="text-[11px] text-slate-500 mt-2">
                Telecaller / Owner: <strong class="text-slate-700 dark:text-slate-300">{{ order.lead?.owner?.name || order.createdBy?.name }}</strong>
              </div>
              <div v-if="order.lead?.appointments?.length" class="mt-2 p-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-[11px] text-violet-800 dark:text-violet-200">
                <div class="font-semibold">📅 Hospital Appointment Booked</div>
                <div class="mt-0.5">{{ order.lead.appointments[0].doctorName }} • {{ formatDate(order.lead.appointments[0].startsAt) }}</div>
              </div>
            </div>

            <div class="pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
              <span class="text-slate-400 block mb-1">Delivery Address:</span>
              <p class="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                {{ order.shippingAddress }}<br />
                {{ order.city }}{{ order.state ? `, ${order.state}` : '' }} {{ order.pincode ? `- ${order.pincode}` : '' }}
              </p>
            </div>

            <div v-if="order.customerId" class="pt-2 border-t border-slate-100 dark:border-slate-700">
              <NuxtLink
                :to="`/customers/${order.customerId}`"
                class="text-xs font-semibold text-teal-600 hover:underline flex items-center gap-1"
              >
                <span>View Full Customer Profile →</span>
              </NuxtLink>
            </div>
          </div>

          <!-- Courier & Tracking Card -->
          <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-3">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Shipping Partner & AWB</h3>

            <div v-if="order.trackingNumber" class="space-y-2">
              <div>
                <span class="text-xs text-slate-400">Carrier:</span>
                <div class="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  {{ order.courierName || 'Standard Courier' }}
                </div>
              </div>

              <div>
                <span class="text-xs text-slate-400">AWB Tracking Number:</span>
                <div class="font-mono font-bold text-sm text-indigo-600 mt-0.5">
                  {{ order.trackingNumber }}
                </div>
              </div>

              <div v-if="order.trackingUrl" class="pt-2">
                <a
                  :href="order.trackingUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 w-full justify-center px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold border border-indigo-200 transition-colors"
                >
                  <span>Track Package Online</span>
                  <UIcon name="i-heroicons-arrow-top-right-on-square" class="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div v-else class="text-xs text-slate-400 italic">
              Package has not been dispatched yet.
            </div>

            <!-- Shiprocket Fulfillment Actions -->
            <div v-if="canFulfillOrders" class="pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2.5">
              <div class="flex items-center justify-between text-[11px]">
                <span class="font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                  <span>🚀 Shiprocket</span>
                </span>
                <span v-if="order.shiprocketStatus" class="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-semibold text-[10px]">
                  {{ order.shiprocketStatus }}
                </span>
              </div>

              <div v-if="!order.shiprocketOrderId" class="space-y-2">
                <div class="grid grid-cols-4 gap-1.5 text-[10px]">
                  <input v-model.number="srPkg.length" type="number" min="1" placeholder="L" title="Length (cm)" class="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
                  <input v-model.number="srPkg.breadth" type="number" min="1" placeholder="B" title="Breadth (cm)" class="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
                  <input v-model.number="srPkg.height" type="number" min="1" placeholder="H" title="Height (cm)" class="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
                  <input v-model.number="srPkg.weightKg" type="number" min="0.1" step="0.1" placeholder="kg" title="Weight (kg)" class="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
                </div>
                <button
                  type="button"
                  @click="pushToShiprocket"
                  :disabled="srLoading"
                  class="w-full px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {{ srLoading ? 'Pushing...' : 'Push Order to Shiprocket' }}
                </button>
              </div>

              <div v-else-if="!order.trackingNumber" class="space-y-2">
                <div class="text-[11px] text-slate-500 font-mono">SR Order #{{ order.shiprocketOrderId }}</div>
                <div class="flex gap-1.5">
                  <button
                    type="button"
                    @click="loadShiprocketCouriers"
                    :disabled="srLoading"
                    class="flex-1 px-2.5 py-1.5 rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-[11px] font-semibold cursor-pointer"
                  >
                    Check Couriers
                  </button>
                  <button
                    type="button"
                    @click="assignShiprocketAwb()"
                    :disabled="srLoading"
                    class="flex-1 px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Auto-Assign AWB
                  </button>
                </div>
                <div v-if="srCouriers.length > 0" class="max-h-36 overflow-y-auto space-y-1 pt-1">
                  <button
                    v-for="c in srCouriers"
                    :key="c.courierId"
                    type="button"
                    @click="assignShiprocketAwb(c.courierId)"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-[11px] flex items-center justify-between cursor-pointer"
                  >
                    <span class="font-semibold truncate">{{ c.courierName }}</span>
                    <span class="font-mono text-indigo-600 shrink-0 ml-2">₹{{ c.rate }} ({{ c.estimatedDeliveryDays }}d)</span>
                  </button>
                </div>
              </div>

              <div v-else class="flex flex-wrap gap-2">
                <a
                  v-if="order.shiprocketLabelUrl"
                  :href="order.shiprocketLabelUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex-1 text-center px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-semibold"
                >
                  Download Label
                </a>
                <button
                  type="button"
                  @click="syncShiprocketStatus"
                  :disabled="srLoading"
                  class="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-[11px] font-semibold cursor-pointer"
                >
                  {{ srLoading ? 'Syncing...' : 'Sync Tracking' }}
                </button>
              </div>

              <p v-if="srError" class="text-[11px] text-rose-600 font-semibold">{{ srError }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modals Reuse -->
    <!-- PACK MODAL -->
    <div v-if="showPackModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div class="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 border border-slate-200 dark:border-slate-700">
        <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">🏷️ Confirm Order Packed</h3>
        <p class="text-xs text-slate-600 dark:text-slate-300">
          Confirm that items are verified and packed into shipment box.
        </p>
        <input
          v-model="packNotes"
          type="text"
          placeholder="Packing notes (optional)"
          class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <div class="flex justify-end gap-2 pt-2">
          <button @click="showPackModal = false" class="px-4 py-2 rounded-xl text-xs">Cancel</button>
          <button @click="executePack" class="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold">Confirm Packed</button>
        </div>
      </div>
    </div>

    <!-- DISPATCH MODAL -->
    <div v-if="showDispatchModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div class="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 border border-slate-200 dark:border-slate-700">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">🚚 Dispatch Shipment</h3>
          <button @click="showDispatchModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="inline-flex w-full rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-700 text-xs">
          <button
            type="button"
            @click="detailDispatchMode = 'manual'"
            :class="detailDispatchMode === 'manual' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'"
            class="flex-1 py-1.5 rounded-lg font-semibold transition cursor-pointer"
          >
            Manual Courier
          </button>
          <button
            type="button"
            @click="detailDispatchMode = 'shiprocket'"
            :class="detailDispatchMode === 'shiprocket' ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-500'"
            class="flex-1 py-1.5 rounded-lg font-semibold transition cursor-pointer"
          >
            🚀 Shiprocket
          </button>
        </div>

        <div v-if="detailDispatchMode === 'shiprocket'" class="space-y-3 text-xs">
          <div class="grid grid-cols-4 gap-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">L (cm)</label>
              <input v-model.number="srPkg.length" type="number" min="1" class="w-full px-2 py-1.5 rounded-xl border font-mono" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">B (cm)</label>
              <input v-model.number="srPkg.breadth" type="number" min="1" class="w-full px-2 py-1.5 rounded-xl border font-mono" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">H (cm)</label>
              <input v-model.number="srPkg.height" type="number" min="1" class="w-full px-2 py-1.5 rounded-xl border font-mono" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">Wt (kg)</label>
              <input v-model.number="srPkg.weightKg" type="number" min="0.1" step="0.1" class="w-full px-2 py-1.5 rounded-xl border font-mono" />
            </div>
          </div>
          <p v-if="srError" class="text-[11px] text-rose-600 font-semibold">{{ srError }}</p>
          <div class="flex justify-end gap-2 pt-2">
            <button @click="showDispatchModal = false" class="px-4 py-2 rounded-xl text-xs">Cancel</button>
            <button
              type="button"
              @click="dispatchDetailViaShiprocket"
              :disabled="srLoading"
              class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold disabled:opacity-50"
            >
              {{ srLoading ? 'Processing...' : (order?.shiprocketOrderId ? 'Assign AWB & Dispatch' : 'Dispatch via Shiprocket') }}
            </button>
          </div>
        </div>

        <template v-else>
          <div class="space-y-3 text-xs">
            <div>
              <label class="block font-semibold mb-1">Courier Partner</label>
              <select v-model="dispatchCourierId" class="w-full min-h-[40px] px-3 py-2 rounded-xl border text-xs">
                <option v-for="c in couriers" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold mb-1">AWB Tracking #</label>
              <input v-model="dispatchAwb" type="text" placeholder="AWB Number" class="w-full min-h-[40px] px-3 py-2 rounded-xl border font-mono text-xs uppercase" />
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button @click="showDispatchModal = false" class="px-4 py-2 rounded-xl text-xs">Cancel</button>
            <button @click="executeDispatch" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Confirm Dispatch</button>
          </div>
        </template>
      </div>
    </div>

    <!-- DELIVER MODAL -->
    <div v-if="showDeliverModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div class="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 border border-slate-200 dark:border-slate-700">
        <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">✅ Confirm Delivery</h3>
        <p class="text-xs text-slate-600">Confirm delivery to customer.</p>
        <div class="flex justify-end gap-2 pt-2">
          <button @click="showDeliverModal = false" class="px-4 py-2 rounded-xl text-xs">Cancel</button>
          <button @click="executeDeliver" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">Confirm Delivered</button>
        </div>
      </div>
    </div>

    <!-- OUT OF STOCK MODAL -->
    <div v-if="showOutOfStockModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div class="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 border border-slate-200 dark:border-slate-700">
        <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">⚠️ Flag Out of Stock</h3>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold mb-1">Stock Note</label>
            <input v-model="oosNote" type="text" placeholder="Reason" class="w-full min-h-[40px] px-3 py-2 rounded-xl border text-xs" />
          </div>
          <div>
            <label class="block font-semibold mb-1">Expected Restock Date</label>
            <input v-model="oosDate" type="date" class="w-full min-h-[40px] px-3 py-2 rounded-xl border text-xs" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button @click="showOutOfStockModal = false" class="px-4 py-2 rounded-xl text-xs">Cancel</button>
          <button @click="executeOutOfStock" class="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold">Save & Set Reminder</button>
        </div>
      </div>
    </div>

    <OrderExceptionModals ref="exceptionModalsRef" @updated="fetchOrderDetails" />

    <BookAppointmentModal
      :is-open="showOrderBookModal"
      :lead="order?.lead"
      :order-id="order?.id"
      @close="showOrderBookModal = false"
      @booked="onOrderAppointmentBooked"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { amountInWords } from '@hospital-crm/shared';
import { useAuthStore } from '../../stores/auth';
import OrderExceptionModals from '../../components/orders/OrderExceptionModals.vue';
import BookAppointmentModal from '../../components/lead/BookAppointmentModal.vue';

const exceptionModalsRef = ref<any>(null);
const authStoreForCaps = useAuthStore();

const canFulfillOrders = computed(() => {
  const roleCode = String(authStoreForCaps.user?.roleCode || '').toLowerCase();
  return (
    authStoreForCaps.hasPermission('order.fulfill') ||
    authStoreForCaps.hasPermission('order.edit') ||
    authStoreForCaps.hasPermission('pharmacy.dispense') ||
    ['owner', 'admin', 'super_admin'].includes(roleCode)
  );
});

const canBookFromOrder = computed(() => {
  const roleCode = String(authStoreForCaps.user?.roleCode || '').toLowerCase();
  const inOnlineContext =
    route.query.from === 'online-orders' ||
    (!canFulfillOrders.value && authStoreForCaps.hasPermission('online_consult_orders.view')) ||
    roleCode === 'online_consultation_doctor';
  if (!inOnlineContext) return false;
  return (
    authStoreForCaps.hasPermission('online_consult_orders.view') ||
    ['owner', 'admin', 'super_admin', 'online_consultation_doctor'].includes(roleCode)
  );
});

const showOrderBookModal = ref(false);

async function onOrderAppointmentBooked() {
  showOrderBookModal.value = false;
  await fetchOrderDetails();
}

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase;

const orderId = route.params.id as string;
const loading = ref(false);
const printingInvoice = ref(false);
const order = ref<any>(null);
const couriers = ref<any[]>([]);
const shippingLabelSettings = ref({
  senderName: "Samad's Elements Traditional Treatment Centre & Research Institute Private Limited",
  senderAddress: 'Karimpurvila, Poonthura P.O, Thiruvananthapuram',
  senderPin: '695026',
  senderPhone: '9740056005',
  postOfficeId: '1942804804',
});

// Modals
const showPackModal = ref(false);
const packNotes = ref('');

const showDispatchModal = ref(false);
const dispatchCourierId = ref<number | null>(null);
const dispatchAwb = ref('');

const showDeliverModal = ref(false);

const showOutOfStockModal = ref(false);
const oosNote = ref('');
const oosDate = ref(new Date().toLocaleDateString('en-CA'));

const getAuthHeaders = (): Record<string, string> => {
  const token = authStore.token || authStore.accessToken || (typeof window !== 'undefined' ? localStorage.getItem('hospital_crm_token') : null);
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

const fetchOrderDetails = async () => {
  loading.value = true;
  try {
    const res = await $fetch<any>(`${apiBase}/orders/${orderId}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    order.value = res;
  } catch (err: any) {
    console.error('Failed to load order:', err);
  } finally {
    loading.value = false;
  }
};

const fetchCouriers = async () => {
  try {
    const res = await $fetch<any>(`${apiBase}/couriers`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    couriers.value = res.couriers || (Array.isArray(res) ? res : []);
    if (couriers.value.length > 0) {
      dispatchCourierId.value = couriers.value[0].id;
    }
  } catch (err) {
    console.error('Failed to load couriers:', err);
  }
};

const getInvoiceItemBaseRate = (item: any) => {
  const qty = Number(item.quantity || 1);
  if (qty > 0 && Number(item.taxableAmount) > 0) {
    return Number(item.taxableAmount) / qty;
  }
  const unitPrice = Number(item.unitPrice || 0);
  const gstRate = Number(item.gstRate || 0);
  if (item.taxInclusive && gstRate > 0) {
    return unitPrice / (1 + gstRate / 100);
  }
  return unitPrice;
};

const triggerInvoicePrintIframe = (inv: any) => {
  const branchName = inv.branch?.legalName || inv.branch?.name || "Samad's Elements";
  const itemRows = (inv.items || [])
    .map(
      (item: any, idx: number) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(item.description)}</strong></td>
        <td>${escapeHtml(item.hsnSac || '—')}</td>
        <td class="num">${item.quantity}</td>
        <td class="num">₹${formatCurrency(getInvoiceItemBaseRate(item))}</td>
        <td class="num">₹${formatCurrency(item.totalTax)} (${Number(item.gstRate || 0)}%)</td>
        <td class="num"><strong>₹${formatCurrency(item.lineTotal)}</strong></td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice - ${escapeHtml(inv.invoiceNumber)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; background: #fff; font-size: 12px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 1px solid #cbd5e1; padding-bottom: 16px; margin-bottom: 18px; }
    .kicker { font-size: 10px; font-weight: 800; letter-spacing: 0.12em; color: #0d9488; text-transform: uppercase; }
    .inv-num { font-size: 20px; font-weight: 800; margin-top: 2px; }
    .meta { font-size: 11px; color: #475569; margin-top: 2px; }
    .right { text-align: right; display: flex; flex-direction: column; align-items: flex-end; }
    .logo { height: 42px; width: auto; object-fit: contain; margin-bottom: 6px; }
    .branch-name { font-size: 14px; font-weight: 800; }
    .branch-addr { font-size: 11px; color: #475569; max-width: 280px; white-space: pre-line; margin-top: 2px; }
    .bill-row { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 18px; }
    .label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin-bottom: 3px; }
    .party-name { font-size: 14px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; margin-bottom: 18px; }
    th { background: #f8fafc; font-size: 10px; text-transform: uppercase; color: #475569; padding: 8px 10px; text-align: left; border-bottom: 1px solid #cbd5e1; }
    th.num, td.num { text-align: right; white-space: nowrap; }
    td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11.5px; }
    .totals-wrap { display: flex; justify-content: flex-end; }
    .totals { width: 260px; font-size: 12px; }
    .t-row { display: flex; justify-content: space-between; padding: 4px 0; color: #334155; }
    .t-grand { display: flex; justify-content: space-between; padding: 8px 0 4px; margin-top: 4px; border-top: 1px solid #cbd5e1; font-size: 14px; font-weight: 800; color: #0f172a; }
    .t-paid { color: #059669; }
    .t-due { color: #d97706; font-weight: 700; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="kicker">Tax Invoice</div>
      <div class="inv-num">${escapeHtml(inv.invoiceNumber)}</div>
      <div class="meta">Issue Date: ${escapeHtml(formatDateOnly(inv.issueDate))}</div>
      ${inv.dueDate ? `<div class="meta">Due Date: ${escapeHtml(formatDateOnly(inv.dueDate))}</div>` : ''}
    </div>
    <div class="right">
      <img src="${window.location.origin}/logo.webp" alt="Samad's Elements" class="logo" />
      <div class="branch-name">${escapeHtml(branchName)}</div>
      ${inv.branch?.address ? `<div class="branch-addr">${escapeHtml(inv.branch.address)}</div>` : ''}
      ${inv.branch?.state ? `<div class="meta">${escapeHtml(inv.branch.state)}</div>` : ''}
      ${inv.branch?.gstin ? `<div class="meta"><strong>GSTIN:</strong> ${escapeHtml(inv.branch.gstin)}</div>` : ''}
    </div>
  </div>

  <div class="bill-row">
    <div>
      <div class="label">Bill To</div>
      <div class="party-name">${escapeHtml(inv.partyName)}</div>
      ${inv.partyPhone ? `<div class="meta">${escapeHtml(inv.partyPhone)}</div>` : ''}
      ${inv.partyAddress ? `<div class="meta">${escapeHtml(inv.partyAddress)}</div>` : ''}
      ${inv.partyGstin ? `<div class="meta">GSTIN: ${escapeHtml(inv.partyGstin)}</div>` : ''}
    </div>
    <div style="text-align: right;">
      <div class="label">Place of Supply</div>
      <div style="font-weight: 700;">${escapeHtml(inv.placeOfSupply || (inv.isInterState ? 'Inter-State' : 'Intra-State'))}</div>
      <div class="meta">Source: ${escapeHtml(inv.invoiceType)}</div>
      ${inv.order?.orderNumber ? `<div class="meta">Order: ${escapeHtml(inv.order.orderNumber)}</div>` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Description</th>
        <th>HSN/SAC</th>
        <th class="num">Qty</th>
        <th class="num">Rate</th>
        <th class="num">GST</th>
        <th class="num">Total</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>

  <div class="totals-wrap">
    <div class="totals">
      <div class="t-row"><span>Taxable Amount</span><span>₹${formatCurrency(inv.taxableAmount)}</span></div>
      ${Number(inv.cgstAmount) > 0 ? `<div class="t-row"><span>CGST</span><span>₹${formatCurrency(inv.cgstAmount)}</span></div>` : ''}
      ${Number(inv.sgstAmount) > 0 ? `<div class="t-row"><span>SGST</span><span>₹${formatCurrency(inv.sgstAmount)}</span></div>` : ''}
      ${Number(inv.igstAmount) > 0 ? `<div class="t-row"><span>IGST</span><span>₹${formatCurrency(inv.igstAmount)}</span></div>` : ''}
      <div class="t-grand"><span>Grand Total</span><span>₹${formatCurrency(inv.totalAmount)}</span></div>
      <div class="t-row t-paid"><span>Paid</span><span>₹${formatCurrency(inv.paidAmount)}</span></div>
      <div class="t-row t-due"><span>Balance Due</span><span>₹${formatCurrency(inv.balanceDue)}</span></div>
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1500);
  }, 300);
};

const printOrderInvoice = async () => {
  if (!order.value) return;
  printingInvoice.value = true;
  try {
    let invId = order.value.invoices?.[0]?.id;
    if (!invId) {
      const created = await $fetch<any>(`${apiBase}/invoices`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          invoiceType: 'order',
          orderId: order.value.id,
        }),
      });
      const invObj = created?.data || created;
      invId = invObj?.id;
      if (invId) {
        order.value.invoices = [invObj];
      }
    }
    if (!invId) {
      alert('Unable to create invoice for printing.');
      return;
    }

    const fullInvoice = await $fetch<any>(`${apiBase}/invoices/${invId}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    triggerInvoicePrintIframe(fullInvoice);
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to print invoice');
  } finally {
    printingInvoice.value = false;
  }
};

const executePack = async () => {
  try {
    await $fetch<any>(`${apiBase}/orders/${orderId}/pack`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: { packingNotes: packNotes.value },
    });
    showPackModal.value = false;
    await fetchOrderDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to pack order');
  }
};

const executeDispatch = async () => {
  if (!dispatchAwb.value.trim()) {
    alert('Please provide an AWB Tracking Number');
    return;
  }
  try {
    await $fetch<any>(`${apiBase}/orders/${orderId}/dispatch`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: {
        courierPartnerId: dispatchCourierId.value || undefined,
        trackingNumber: dispatchAwb.value.trim(),
      },
    });
    showDispatchModal.value = false;
    await fetchOrderDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to dispatch order');
  }
};

const executeDeliver = async () => {
  try {
    await $fetch<any>(`${apiBase}/orders/${orderId}/deliver`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: {},
    });
    showDeliverModal.value = false;
    await fetchOrderDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to deliver order');
  }
};

const executeOutOfStock = async () => {
  try {
    await $fetch<any>(`${apiBase}/orders/${orderId}/out-of-stock`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: {
        note: oosNote.value.trim() || undefined,
        customerInformed: true,
        backInStockDueAt: oosDate.value || undefined,
      },
    });
    showOutOfStockModal.value = false;
    await fetchOrderDetails();
  } catch (err: any) {
    alert(err.data?.error?.message || 'Failed to mark out of stock');
  }
};

// Formatters
const formatCurrency = (val: any) => {
  const n = Number(val);
  return isNaN(n) ? '0.00' : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatDate = (val: any) => {
  if (!val) return '—';
  const d = new Date(val);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const formatDateOnly = (val: any) => {
  if (!val) return '—';
  const d = new Date(val);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatStatusLabel = (st: string) => {
  switch (st) {
    case 'order_received': return 'Order Received';
    case 'packed': return 'Packed';
    case 'dispatched': return 'Dispatched';
    case 'delivered': return 'Delivered';
    case 'out_of_stock': return 'Out of Stock';
    case 'returned': return 'Returned';
    case 'refund_pending': return 'Refund Pending';
    case 'cancelled': return 'Cancelled';
    default: return st;
  }
};

const getStatusBadgeClass = (st: string) => {
  switch (st) {
    case 'order_received': return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300';
    case 'packed': return 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300';
    case 'dispatched': return 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300';
    case 'delivered': return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300';
    case 'out_of_stock': return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300';
    case 'returned': return 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300';
    case 'refund_pending': return 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300';
    case 'cancelled': return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400';
    default: return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const getStatusDotClass = (st: string) => {
  switch (st) {
    case 'order_received': return 'bg-amber-500';
    case 'packed': return 'bg-blue-500';
    case 'dispatched': return 'bg-indigo-500';
    case 'delivered': return 'bg-emerald-500';
    case 'out_of_stock': return 'bg-rose-500';
    case 'returned': return 'bg-orange-500';
    case 'refund_pending': return 'bg-purple-500';
    default: return 'bg-slate-400';
  }
};

const escapeHtml = (val: any) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const fetchShippingLabelSettings = async () => {
  try {
    const res = await $fetch<any>(`${apiBase}/settings/shipping_label`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (res?.value && typeof res.value === 'object') {
      shippingLabelSettings.value = { ...shippingLabelSettings.value, ...res.value };
    }
  } catch {
    // fallback to defaults
  }
};

const wrapSvgLines = (text: string, maxChars: number, maxLines = 6): string[] => {
  const paragraphs = String(text || '')
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let current = '';
    for (const w of words) {
      if (!current) {
        current = w;
      } else if ((current + ' ' + w).length <= maxChars) {
        current += ' ' + w;
      } else {
        lines.push(current);
        current = w;
      }
      if (lines.length >= maxLines) break;
    }
    if (current && lines.length < maxLines) lines.push(current);
    if (lines.length >= maxLines) break;
  }
  return lines.slice(0, maxLines);
};

const printAddressSticker = () => {
  if (!order.value) return;
  const o = order.value;
  const lbl = shippingLabelSettings.value;
  const cityState = [o.city, o.state].filter(Boolean).join(', ');
  const pin = o.pincode ? String(o.pincode).trim() : '';
  const phones = [o.phoneNumber, o.secondaryPhone].filter(Boolean).join(' / ');
  const paymentLine =
    o.paymentMethod === 'cod' && o.paymentStatus !== 'paid'
      ? `COD: ₹${formatCurrency(o.totalAmount)}`
      : 'PREPAID';

  const fromNameLines = wrapSvgLines(lbl.senderName, 42, 2);
  const fromAddrLines = wrapSvgLines(lbl.senderAddress, 48, 2);
  const toNameLines = wrapSvgLines(o.recipientName, 38, 1);
  const toAddrText = [o.shippingAddress, o.state].filter(Boolean).join(', ');
  const toAddrLines = wrapSvgLines(toAddrText, 48, 3);

  const renderLines = (lines: string[], x: number, startY: number, lineHeight: number, cls: string) =>
    lines
      .map((ln, idx) => `<text x="${x}" y="${startY + idx * lineHeight}" class="${cls}">${escapeHtml(ln)}</text>`)
      .join('');

  const fromAddrStartY = 50 + fromNameLines.length * 18 + 3;
  const fromRuleY = fromAddrStartY + fromAddrLines.length * 16 + 3;
  const fromMetaY = fromRuleY + 16;

  const toAddrStartY = 217 + toNameLines.length * 18 + 4;
  const toRuleY = Math.min(284, toAddrStartY + toAddrLines.length * 16 + 5);
  const toMetaY = toRuleY + 17;
  const paymentModeLabel =
    o.paymentMethod === 'cod' && o.paymentStatus !== 'paid' ? 'COD' : 'PREPAID';
  const wordsText = `${paymentModeLabel}: ₹${formatCurrency(o.totalAmount)} (${amountInWords(Number(o.totalAmount || 0))})`;
  const wordsLines = wrapSvgLines(wordsText, 46, 2);

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Address Sticker - ${escapeHtml(o.orderNumber)}</title>
  <style>
    @page {
      size: 4.5in 3.5in;
      margin: 1.5mm;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 4.38in;
      height: 3.38in;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    }
    svg {
      width: 4.36in;
      height: 3.36in;
      display: block;
    }
    .badge-txt { font-size: 14px; font-weight: 800; fill: #ffffff; letter-spacing: 1px; }
    .sender-name { font-size: 15px; font-weight: 800; fill: #0b2447; }
    .to-name { font-size: 15.5px; font-weight: 800; fill: #0b2447; }
    .addr { font-size: 13px; fill: #1e293b; }
    .meta-bold { font-size: 13.5px; font-weight: 800; fill: #0b2447; }
    .post-id { font-size: 13.5px; font-weight: 800; fill: #0b2447; font-family: monospace; }
    .footer-txt { font-size: 11px; font-weight: 700; fill: #475569; font-family: monospace; }
    .words-txt { font-size: 14.5px; font-weight: 800; fill: #0b2447; }
    @media print {
      body { margin: 0; width: 4.38in; height: 3.38in; }
    }
  </style>
</head>
<body>
  <svg viewBox="0 0 432 336" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="3" width="426" height="330" rx="8" fill="#ffffff" stroke="#0b2447" stroke-width="2" />
    <line x1="3" y1="168" x2="429" y2="168" stroke="#0b2447" stroke-width="2" />

    <!-- TOP: FROM -->
    <rect x="14" y="10" width="70" height="22" rx="4" fill="#0b2447" />
    <text x="49" y="26" text-anchor="middle" class="badge-txt">FROM</text>
    ${renderLines(fromNameLines, 14, 50, 18, 'sender-name')}
    ${renderLines(fromAddrLines, 14, fromAddrStartY, 16, 'addr')}
    <line x1="14" y1="${fromRuleY}" x2="418" y2="${fromRuleY}" stroke="#cbd5e1" stroke-width="1" />
    <text x="14" y="${fromMetaY}" class="meta-bold">${lbl.senderPin ? `PIN: ${escapeHtml(lbl.senderPin)}` : ''}</text>
    <text x="130" y="${fromMetaY}" class="meta-bold">${lbl.senderPhone ? `Phone: ${escapeHtml(lbl.senderPhone)}` : ''}</text>
    ${lbl.postOfficeId ? `<text x="14" y="${fromMetaY + 19}" class="post-id">Post Office ID: ${escapeHtml(lbl.postOfficeId)}</text>` : ''}

    <!-- BOTTOM: TO -->
    <rect x="14" y="176" width="52" height="22" rx="4" fill="#0b2447" />
    <text x="40" y="192" text-anchor="middle" class="badge-txt">TO</text>
    <text x="418" y="192" text-anchor="end" class="footer-txt">${escapeHtml(o.orderNumber)}</text>
    ${renderLines(toNameLines, 14, 217, 18, 'to-name')}
    ${renderLines(toAddrLines, 14, toAddrStartY, 16, 'addr')}
    <line x1="14" y1="${toRuleY}" x2="418" y2="${toRuleY}" stroke="#cbd5e1" stroke-width="1" />
    ${o.city ? `<text x="14" y="${toMetaY}" class="meta-bold">${escapeHtml(o.city)}</text>` : ''}
    ${pin ? `<text x="${o.city ? 120 : 14}" y="${toMetaY}" class="meta-bold">PIN: ${escapeHtml(pin)}</text>` : ''}
    <text x="418" y="${toMetaY}" text-anchor="end" class="meta-bold">Mobile: ${escapeHtml(phones || 'N/A')}</text>
    ${renderLines(wordsLines, 14, toMetaY + 19, 16, 'words-txt')}
  </svg>
  <script>
    window.onload = function() {
      window.focus();
      window.print();
    };
  <\/script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=540,height=440');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
};

const detailDispatchMode = ref<'manual' | 'shiprocket'>('manual');
const srLoading = ref(false);
const srError = ref('');
const srCouriers = ref<any[]>([]);
const srPkg = ref({ length: 15, breadth: 12, height: 8, weightKg: 0.5 });

async function dispatchDetailViaShiprocket() {
  if (!order.value) return;
  if (!order.value.shiprocketOrderId) {
    await pushToShiprocket();
    if (srError.value) return;
  }
  await assignShiprocketAwb();
  if (!srError.value) showDispatchModal.value = false;
}

async function pushToShiprocket() {
  if (!order.value) return;
  srLoading.value = true;
  srError.value = '';
  try {
    const res = await fetch(`${apiBase}/orders/${order.value.id}/shiprocket/push`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(srPkg.value),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || data?.error?.message || 'Failed to push to Shiprocket');
    await fetchOrderDetails();
  } catch (err: any) {
    srError.value = err.message;
  } finally {
    srLoading.value = false;
  }
}

async function loadShiprocketCouriers() {
  if (!order.value) return;
  srLoading.value = true;
  srError.value = '';
  try {
    const res = await fetch(
      `${apiBase}/orders/${order.value.id}/shiprocket/couriers?weightKg=${srPkg.value.weightKg}`,
      { headers: getAuthHeaders(), credentials: 'include' }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || data?.error?.message || 'Failed to load couriers');
    srCouriers.value = data?.couriers || [];
  } catch (err: any) {
    srError.value = err.message;
  } finally {
    srLoading.value = false;
  }
}

async function assignShiprocketAwb(courierId?: number) {
  if (!order.value) return;
  srLoading.value = true;
  srError.value = '';
  try {
    const res = await fetch(`${apiBase}/orders/${order.value.id}/shiprocket/assign-awb`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(courierId ? { courierId } : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || data?.error?.message || 'Failed to assign AWB');
    srCouriers.value = [];
    await fetchOrderDetails();
  } catch (err: any) {
    srError.value = err.message;
  } finally {
    srLoading.value = false;
  }
}

async function syncShiprocketStatus() {
  if (!order.value) return;
  srLoading.value = true;
  srError.value = '';
  try {
    const res = await fetch(`${apiBase}/orders/${order.value.id}/shiprocket/sync`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || data?.error?.message || 'Failed to sync tracking');
    await fetchOrderDetails();
  } catch (err: any) {
    srError.value = err.message;
  } finally {
    srLoading.value = false;
  }
}

onMounted(() => {
  fetchOrderDetails();
  fetchCouriers();
  fetchShippingLabelSettings();
});
</script>

