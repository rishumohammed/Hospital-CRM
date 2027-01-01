<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-16">
    <!-- Top Nav & Actions -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <NuxtLink
            to="/reports"
            class="text-xs font-semibold text-slate-500 hover:text-teal-600 transition-colors flex items-center gap-1"
          >
            <UIcon name="i-heroicons-arrow-left" class="w-3.5 h-3.5" />
            <span>Reports Hub</span>
          </NuxtLink>
        </div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
          <span class="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center text-sm font-semibold shadow-md shadow-purple-500/20">
            <UIcon name="i-heroicons-shopping-bag" class="w-4 h-4" />
          </span>
          <span>Product &amp; Pharmacy Sales Ledger</span>
        </h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Order fulfillment, customer shipments, payment settlements, and SKU sales revenue.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="downloadCsv"
          :disabled="loading || (activeView === 'products' ? filteredProducts.length === 0 : activeView === 'telecallers' ? filteredTelecallers.length === 0 : filteredOrders.length === 0)"
          class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all min-h-[40px] cursor-pointer disabled:opacity-50"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-purple-600" />
          <span>{{ activeView === 'products' ? 'Download Product CSV' : activeView === 'telecallers' ? 'Download Telecaller CSV' : 'Download Orders CSV' }}</span>
        </button>

        <button
          type="button"
          @click="printCurrentReport"
          class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-slate-900/10 transition-all min-h-[40px] cursor-pointer"
        >
          <UIcon name="i-heroicons-printer" class="w-4 h-4" />
          <span>Print / PDF</span>
        </button>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
        <button
          v-for="p in presetButtons"
          :key="p.key"
          type="button"
          @click="selectPreset(p.key)"
          :class="[
            'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all min-h-[36px] cursor-pointer whitespace-nowrap',
            activePreset === p.key
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          ]"
        >
          {{ p.label }}
        </button>
      </div>

      <div class="flex items-center gap-3 flex-wrap">
        <div v-if="activePreset === 'custom'" class="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
          <span class="text-slate-400 font-medium">From:</span>
          <input type="date" v-model="customStart" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <span class="text-slate-400 font-medium ml-1">To:</span>
          <input type="date" v-model="customEnd" class="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer" />
          <button @click="loadData" class="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-semibold hover:bg-purple-700 ml-1">Apply</button>
        </div>

        <div v-if="branches.length > 1" class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branch:</label>
          <select
            v-model="selectedBranchId"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-purple-500 min-h-[36px] cursor-pointer"
          >
            <option :value="null">All Branches</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>
        </div>

        <div v-if="!isOwnScope && telecallers.length > 0" class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Telecaller:</label>
          <select
            v-model="selectedTelecallerId"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-purple-500 min-h-[36px] cursor-pointer"
          >
            <option value="">All Telecallers</option>
            <option v-for="tc in telecallers" :key="tc.id" :value="String(tc.id)">{{ tc.name }}</option>
          </select>
        </div>

        <div class="flex items-center space-x-2">
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Order Status:</label>
          <select
            v-model="selectedStatus"
            @change="loadData"
            class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-purple-500 min-h-[36px] cursor-pointer"
          >
            <option value="all">All Orders</option>
            <option value="delivered">Delivered</option>
            <option value="dispatched">Dispatched / In-Transit</option>
            <option value="order_received">Order Received</option>
            <option value="packed">Packed</option>
            <option value="returned">Returned</option>
            <option value="refund_pending">Refund Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search product, SKU, order #, mobile..."
          class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs min-h-[36px] w-56"
        />
      </div>
    </div>

    <!-- Summary KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Product Orders</div>
        <div class="text-3xl font-bold text-slate-900 dark:text-white">{{ totals.totalOrders }}</div>
        <div class="text-[11px] text-slate-500">{{ totals.deliveredOrders }} successfully delivered</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Gross Sales Revenue</div>
        <div class="text-3xl font-bold text-purple-600 dark:text-purple-400">₹{{ totals.grossRevenue.toLocaleString('en-IN') }}</div>
        <div class="text-[11px] text-slate-500">Across accepted order lines</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">In-Fulfillment / Dispatched</div>
        <div class="text-3xl font-bold text-blue-600 dark:text-blue-400">{{ totals.dispatchedOrders + totals.pendingOrders }}</div>
        <div class="text-[11px] text-slate-500">{{ totals.dispatchedOrders }} in transit • {{ totals.pendingOrders }} processing</div>
      </div>

      <div class="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
        <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Cancelled / Returned</div>
        <div class="text-3xl font-bold text-rose-500">{{ totals.cancelledOrders }}</div>
        <div class="text-[11px] text-slate-500">Total non-fulfilled orders</div>
      </div>
    </div>

    <!-- Top SKUs Summary Table -->
    <div v-if="topProducts.length > 0" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden p-5 space-y-4">
      <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
        Top Performing Medicines &amp; Herbal Products
      </h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div
          v-for="p in topProducts"
          :key="p.sku"
          class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between"
        >
          <div>
            <div class="font-bold text-slate-900 dark:text-slate-100 text-xs">{{ p.name }}</div>
            <div class="text-[10px] text-slate-400 font-mono">SKU: {{ p.sku }} • {{ p.unitsSold }} units</div>
          </div>
          <div class="text-right">
            <div class="text-xs font-bold text-purple-600 dark:text-purple-400 font-mono">
              ₹{{ p.totalRevenue.toLocaleString('en-IN') }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- View Switcher -->
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        @click="activeView = 'products'"
        :class="[
          'px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
          activeView === 'products'
            ? 'bg-purple-600 text-white shadow-sm'
            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
        ]"
      >
        Product-Wise Order Details ({{ filteredProducts.length }})
      </button>
      <button
        type="button"
        @click="activeView = 'telecallers'"
        :class="[
          'px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
          activeView === 'telecallers'
            ? 'bg-purple-600 text-white shadow-sm'
            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
        ]"
      >
        Telecaller-Wise Medicines Sold ({{ filteredTelecallers.length }})
      </button>
      <button
        type="button"
        @click="activeView = 'orders'"
        :class="[
          'px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
          activeView === 'orders'
            ? 'bg-purple-600 text-white shadow-sm'
            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
        ]"
      >
        Order-Level Fulfillment Ledger ({{ filteredOrders.length }})
      </button>
    </div>

    <!-- Product-Wise Order Details Table -->
    <div v-if="activeView === 'products'" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          Product-Wise Order Summary
        </h3>
        <span class="text-xs text-slate-400">{{ filteredProducts.length }} products ordered</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-4">#</th>
              <th class="py-3 px-3.5">Product Name &amp; SKU</th>
              <th class="py-3 px-3.5 text-center">Orders</th>
              <th class="py-3 px-3.5 text-center">Total Qty</th>
              <th class="py-3 px-3.5 text-center">Delivered</th>
              <th class="py-3 px-3.5 text-center">Pending / Transit</th>
              <th class="py-3 px-3.5 text-center">Cancelled / Returned</th>
              <th class="py-3 px-4 text-right">Net Revenue</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="8" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Loading product order details...
              </td>
            </tr>
            <tr v-else-if="filteredProducts.length === 0">
              <td colspan="8" class="py-12 text-center text-slate-400">
                No product orders found in this date range.
              </td>
            </tr>
            <tr
              v-else
              v-for="(p, idx) in filteredProducts"
              :key="p.sku"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-4 font-mono text-slate-400">{{ idx + 1 }}</td>
              <td class="py-3 px-3.5">
                <div class="font-bold text-slate-900 dark:text-slate-100">{{ p.name }}</div>
                <div class="text-[10px] font-mono text-slate-400">SKU: {{ p.sku }} • Unit: {{ p.unit }}</div>
              </td>
              <td class="py-3 px-3.5 text-center font-semibold text-slate-700 dark:text-slate-200">{{ p.ordersCount }}</td>
              <td class="py-3 px-3.5 text-center font-bold text-purple-600 dark:text-purple-400">{{ p.unitsSold }}</td>
              <td class="py-3 px-3.5 text-center font-semibold text-emerald-600">{{ p.deliveredUnits }}</td>
              <td class="py-3 px-3.5 text-center font-semibold text-amber-600">{{ p.pendingUnits }}</td>
              <td class="py-3 px-3.5 text-center font-semibold text-rose-500">{{ p.cancelledOrReturnedUnits }}</td>
              <td class="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                ₹{{ p.totalRevenue.toLocaleString('en-IN') }}
              </td>
            </tr>
          </tbody>
          <tfoot v-if="filteredProducts.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs">
            <tr>
              <td colspan="3" class="py-3.5 px-4 uppercase tracking-wider">Total ({{ filteredProducts.length }} Products)</td>
              <td class="py-3.5 px-3.5 text-center text-purple-600">{{ filteredProducts.reduce((s, p) => s + p.unitsSold, 0) }}</td>
              <td class="py-3.5 px-3.5 text-center text-emerald-600">{{ filteredProducts.reduce((s, p) => s + p.deliveredUnits, 0) }}</td>
              <td class="py-3.5 px-3.5 text-center text-amber-600">{{ filteredProducts.reduce((s, p) => s + p.pendingUnits, 0) }}</td>
              <td class="py-3.5 px-3.5 text-center text-rose-500">{{ filteredProducts.reduce((s, p) => s + p.cancelledOrReturnedUnits, 0) }}</td>
              <td class="py-3.5 px-4 text-right font-mono font-extrabold text-purple-600">
                ₹{{ filteredProducts.reduce((s, p) => s + p.totalRevenue, 0).toLocaleString('en-IN') }}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- Telecaller-Wise Medicines Sold -->
    <div v-else-if="activeView === 'telecallers'" class="space-y-4">
      <div v-if="loading" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center text-slate-400 text-xs">
        <span class="inline-block animate-spin mr-2">⟳</span> Loading telecaller medicine sales...
      </div>
      <div v-else-if="filteredTelecallers.length === 0" class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center text-slate-400 text-xs">
        No medicine sales recorded for telecallers in this date range.
      </div>
      <div
        v-else
        v-for="tc in filteredTelecallers"
        :key="tc.telecallerId ?? tc.telecallerName"
        class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden"
      >
        <div class="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center text-xs font-bold">
              {{ (tc.telecallerName || 'T').charAt(0).toUpperCase() }}
            </span>
            <div>
              <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">{{ tc.telecallerName }}</h3>
              <p class="text-[11px] text-slate-500">
                {{ tc.ordersCount }} orders • {{ tc.unitsSold }} total units • {{ tc.products.length }} medicines
              </p>
            </div>
          </div>
          <div class="flex items-center gap-4 text-xs">
            <div class="text-center">
              <div class="text-[10px] text-slate-400 uppercase font-semibold">Delivered</div>
              <div class="font-bold text-emerald-600">{{ tc.deliveredUnits }}</div>
            </div>
            <div class="text-center">
              <div class="text-[10px] text-slate-400 uppercase font-semibold">Pending</div>
              <div class="font-bold text-amber-600">{{ tc.pendingUnits }}</div>
            </div>
            <div class="text-right">
              <div class="text-[10px] text-slate-400 uppercase font-semibold">Net Revenue</div>
              <div class="font-mono font-extrabold text-purple-600 dark:text-purple-400">₹{{ tc.totalRevenue.toLocaleString('en-IN') }}</div>
            </div>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold">
                <th class="py-2.5 px-4">#</th>
                <th class="py-2.5 px-3.5">Medicine / Product &amp; SKU</th>
                <th class="py-2.5 px-3.5 text-center">Orders</th>
                <th class="py-2.5 px-3.5 text-center">Qty Sold</th>
                <th class="py-2.5 px-3.5 text-center">Delivered</th>
                <th class="py-2.5 px-3.5 text-center">Pending</th>
                <th class="py-2.5 px-3.5 text-center">Cancelled / Returned</th>
                <th class="py-2.5 px-4 text-right">Net Revenue</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
              <tr
                v-for="(p, idx) in tc.products"
                :key="`${tc.telecallerName}-${p.sku}`"
                class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
              >
                <td class="py-2.5 px-4 font-mono text-slate-400">{{ Number(idx) + 1 }}</td>
                <td class="py-2.5 px-3.5">
                  <div class="font-bold text-slate-900 dark:text-slate-100">{{ p.name }}</div>
                  <div class="text-[10px] font-mono text-slate-400">SKU: {{ p.sku }} • Unit: {{ p.unit }}</div>
                </td>
                <td class="py-2.5 px-3.5 text-center font-semibold text-slate-700 dark:text-slate-200">{{ p.ordersCount }}</td>
                <td class="py-2.5 px-3.5 text-center font-bold text-purple-600 dark:text-purple-400">{{ p.unitsSold }}</td>
                <td class="py-2.5 px-3.5 text-center font-semibold text-emerald-600">{{ p.deliveredUnits }}</td>
                <td class="py-2.5 px-3.5 text-center font-semibold text-amber-600">{{ p.pendingUnits }}</td>
                <td class="py-2.5 px-3.5 text-center font-semibold text-rose-500">{{ p.cancelledOrReturnedUnits }}</td>
                <td class="py-2.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                  ₹{{ p.totalRevenue.toLocaleString('en-IN') }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Orders Statement Table -->
    <div v-else class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
          Order-Level Fulfillment Ledger
        </h3>
        <span class="text-xs text-slate-400">{{ filteredOrders.length }} orders recorded</span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 uppercase font-semibold bg-slate-50/50 dark:bg-slate-900/50">
              <th class="py-3 px-3.5">Order #</th>
              <th class="py-3 px-3.5">Date</th>
              <th class="py-3 px-3.5">Customer Name</th>
              <th class="py-3 px-3.5">Mobile</th>
              <th class="py-3 px-3.5">Telecaller</th>
              <th class="py-3 px-3.5">Products / Items</th>
              <th class="py-3 px-3.5 text-center">Payment</th>
              <th class="py-3 px-3.5 text-center">Status</th>
              <th class="py-3 px-3.5 text-right">Order Amount</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-750">
            <tr v-if="loading">
              <td colspan="9" class="py-12 text-center text-slate-400">
                <span class="inline-block animate-spin mr-2">⟳</span> Loading sales records...
              </td>
            </tr>
            <tr v-else-if="filteredOrders.length === 0">
              <td colspan="9" class="py-12 text-center text-slate-400">
                No orders recorded in this date range.
              </td>
            </tr>
            <tr
              v-else
              v-for="o in filteredOrders"
              :key="o.id"
              class="hover:bg-slate-50/70 dark:hover:bg-slate-750/50 transition-colors"
            >
              <td class="py-3 px-3.5 font-bold font-mono text-purple-600 whitespace-nowrap">{{ o.orderNumber }}</td>
              <td class="py-3 px-3.5 text-slate-500 whitespace-nowrap">{{ o.date }}</td>
              <td class="py-3 px-3.5 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">{{ o.customerName }}</td>
              <td class="py-3 px-3.5 font-mono text-slate-500 whitespace-nowrap">{{ o.mobile || '-' }}</td>
              <td class="py-3 px-3.5 font-semibold text-violet-600 dark:text-violet-400 whitespace-nowrap">{{ o.telecallerName || '-' }}</td>
              <td class="py-3 px-3.5 text-slate-700 dark:text-slate-200 max-w-xs truncate" :title="o.itemsSummary">
                {{ o.itemsSummary || 'Standard Package' }}
              </td>
              <td class="py-3 px-3.5 text-center uppercase text-[10px] font-bold tracking-wider text-slate-500">
                {{ o.paymentMethod }}
              </td>
              <td class="py-3 px-3.5 text-center whitespace-nowrap">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                    o.status === 'delivered' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300' :
                    o.status === 'dispatched' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300' :
                    o.status === 'cancelled' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300' :
                    'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                  ]"
                >
                  {{ o.status }}
                </span>
              </td>
              <td class="py-3 px-3.5 text-right font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                ₹{{ o.totalAmount.toLocaleString('en-IN') }}
              </td>
            </tr>
          </tbody>
          <tfoot v-if="orders.length > 0" class="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold text-xs text-slate-900 dark:text-slate-100">
            <tr>
              <td colspan="7" class="py-3.5 px-3.5 uppercase tracking-wider">Gross Total Sales</td>
              <td class="py-3.5 px-3.5 text-center">{{ totals.totalOrders }} Orders</td>
              <td class="py-3.5 px-3.5 text-right font-mono font-extrabold text-purple-600 whitespace-nowrap">
                ₹{{ totals.grossRevenue.toLocaleString('en-IN') }}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useApi } from '~/composables/useApi';
import { exportToCsv, printCurrentReport, getDateRangePresets } from '~/utils/export-helpers';

const api = useApi();

const loading = ref(false);
const activeView = ref<'products' | 'telecallers' | 'orders'>('products');
const searchQuery = ref('');
const activePreset = ref('today');
const customStart = ref('');
const customEnd = ref('');
const selectedStatus = ref('all');
const selectedTelecallerId = ref('');
const isOwnScope = ref(false);
const telecallers = ref<{ id: number; name: string }[]>([]);

const presetButtons = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'this_fy', label: 'This FY' },
  { key: 'last_fy', label: 'Last FY' },
  { key: 'custom', label: 'Custom' },
];

const orders = ref<any[]>([]);
const productSummary = ref<any[]>([]);
const telecallerProductSummary = ref<any[]>([]);
const topProducts = ref<any[]>([]);
const totals = ref({
  totalOrders: 0,
  totalProductsOrdered: 0,
  totalUnitsOrdered: 0,
  grossRevenue: 0,
  deliveredOrders: 0,
  dispatchedOrders: 0,
  cancelledOrders: 0,
  pendingOrders: 0,
});

const filteredProducts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return productSummary.value;
  return productSummary.value.filter((p) =>
    `${p.name || ''} ${p.sku || ''}`.toLowerCase().includes(q)
  );
});

const filteredOrders = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return orders.value;
  return orders.value.filter((o) =>
    `${o.orderNumber || ''} ${o.customerName || ''} ${o.mobile || ''} ${o.telecallerName || ''} ${o.itemsSummary || ''}`
      .toLowerCase()
      .includes(q)
  );
});

const filteredTelecallers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return telecallerProductSummary.value;
  return telecallerProductSummary.value
    .map((tc) => {
      const tcMatch = (tc.telecallerName || '').toLowerCase().includes(q);
      if (tcMatch) return tc;
      const matchingProducts = (tc.products || []).filter((p: any) =>
        `${p.name || ''} ${p.sku || ''}`.toLowerCase().includes(q)
      );
      if (matchingProducts.length === 0) return null;
      return { ...tc, products: matchingProducts };
    })
    .filter(Boolean);
});

function selectPreset(key: string) {
  activePreset.value = key;
  if (key !== 'custom') {
    const presets = getDateRangePresets() as any;
    if (presets[key]) {
      customStart.value = presets[key].start;
      customEnd.value = presets[key].end;
    }
    loadData();
  }
}

async function loadData() {
  loading.value = true;
  try {
    const query: any = {};
    if (activePreset.value === 'custom') {
      if (customStart.value) query.startDate = customStart.value;
      if (customEnd.value) query.endDate = customEnd.value;
    } else {
      const presets = getDateRangePresets() as any;
      if (presets[activePreset.value]) {
        query.startDate = presets[activePreset.value].start;
        query.endDate = presets[activePreset.value].end;
      }
    }
    if (selectedStatus.value !== 'all') query.status = selectedStatus.value;
    if (selectedTelecallerId.value) query.telecallerId = selectedTelecallerId.value;
    if (selectedBranchId.value) query.branchId = selectedBranchId.value;

    const res = await api.get('/reports/business/product-sales', { params: query });
    isOwnScope.value = Boolean(res.isOwnScope);
    telecallers.value = res.telecallers || [];
    orders.value = res.orders || [];
    productSummary.value = res.productSummary || [];
    telecallerProductSummary.value = res.telecallerProductSummary || [];
    topProducts.value = res.topProducts || [];
    totals.value = res.totals || totals.value;
  } catch (err) {
    console.error('Failed to load product sales report:', err);
  } finally {
    loading.value = false;
  }
}

function downloadCsv() {
  if (activeView.value === 'telecallers') {
    const headers = [
      'Telecaller',
      'Product Name',
      'SKU',
      'Unit',
      'Orders Count',
      'Total Qty Sold',
      'Delivered Qty',
      'Pending / Transit Qty',
      'Cancelled / Returned Qty',
      'Net Revenue (INR)',
    ];
    const rows: any[] = [];
    for (const tc of filteredTelecallers.value) {
      for (const p of tc.products || []) {
        rows.push([
          tc.telecallerName,
          p.name,
          p.sku,
          p.unit,
          p.ordersCount,
          p.unitsSold,
          p.deliveredUnits,
          p.pendingUnits,
          p.cancelledOrReturnedUnits,
          p.totalRevenue,
        ]);
      }
    }
    exportToCsv(`Samads_Elements_Telecaller_Medicine_Sales_${activePreset.value}.csv`, headers, rows);
    return;
  }

  if (activeView.value === 'products') {
    const headers = [
      'Product Name',
      'SKU',
      'Unit',
      'Orders Count',
      'Total Qty Ordered',
      'Delivered Qty',
      'Pending / Transit Qty',
      'Cancelled / Returned Qty',
      'Net Revenue (INR)',
    ];
    const rows = filteredProducts.value.map((p) => [
      p.name,
      p.sku,
      p.unit,
      p.ordersCount,
      p.unitsSold,
      p.deliveredUnits,
      p.pendingUnits,
      p.cancelledOrReturnedUnits,
      p.totalRevenue,
    ]);
    exportToCsv(`Samads_Elements_Product_Wise_Orders_${activePreset.value}.csv`, headers, rows);
    return;
  }

  const headers = [
    'Order Number',
    'Date',
    'Customer Name',
    'Mobile',
    'Telecaller',
    'Items Summary',
    'Payment Method',
    'Status',
    'Order Amount (INR)',
  ];

  const exportRows = filteredOrders.value.map((o) => [
    o.orderNumber,
    o.date,
    o.customerName,
    o.mobile,
    o.telecallerName,
    o.itemsSummary,
    o.paymentMethod,
    o.status,
    o.totalAmount,
  ]);

  exportRows.push([
    'GROSS TOTAL SALES',
    '',
    '',
    '',
    '',
    '',
    '',
    `${totals.value.totalOrders} Orders`,
    totals.value.grossRevenue,
  ]);

  exportToCsv(`Samads_Elements_Product_Sales_${activePreset.value}.csv`, headers, exportRows);
}

const branches = ref<any[]>([]);
const selectedBranchId = ref<number | null>(null);

async function fetchBranches() {
  try {
    const res: any = await api.get('/branches');
    branches.value = res?.branches || res?.data || (Array.isArray(res) ? res : []);
  } catch {}
}

onMounted(async () => {
  await fetchBranches();
  selectPreset('this_month');
});
</script>

