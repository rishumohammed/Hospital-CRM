<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-16">
    <!-- Top Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/labs"
          class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1"
        >
          <span>←</span>
          <span>Labs</span>
        </NuxtLink>
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
            <span>Lab Stock &amp; Reagents</span>
            <span class="text-xs px-2.5 py-1 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold font-mono">
              {{ summary.totalItems }} Items
            </span>
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Track lab reagents, diagnostic kits, tubes, batch expiry dates, and daily consumption.
          </p>
        </div>
      </div>

      <div class="flex items-center flex-wrap gap-2.5">
        <button
          type="button"
          @click="exportCsv"
          :disabled="loading || items.length === 0"
          class="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 shadow-2xs disabled:opacity-50 cursor-pointer"
        >
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 text-teal-600" />
          <span>Export CSV</span>
        </button>

        <button
          v-if="canManageLab"
          type="button"
          @click="openCreateModal"
          class="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-semibold text-xs shadow-md shadow-teal-500/20 flex items-center gap-1.5 cursor-pointer"
        >
          <span class="text-base leading-none font-bold">+</span>
          <span>Add Stock Item</span>
        </button>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div
        @click="resetAlertFilters"
        :class="[
          'p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          !lowStockOnly && !expiringSoon
            ? 'bg-teal-50/70 dark:bg-teal-950/40 border-teal-500 ring-2 ring-teal-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
        ]"
      >
        <div class="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Items</div>
        <div class="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{{ summary.totalItems }}</div>
        <div class="text-[10px] text-slate-400 mt-0.5">Active catalog items</div>
      </div>

      <div
        @click="toggleLowStockFilter"
        :class="[
          'p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          lowStockOnly
            ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-500 ring-2 ring-rose-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
        ]"
      >
        <div class="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Low Stock Alerts</div>
        <div class="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">{{ summary.lowStockCount }}</div>
        <div class="text-[10px] text-slate-400 mt-0.5">At or below min level</div>
      </div>

      <div
        @click="toggleExpiringSoonFilter"
        :class="[
          'p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs',
          expiringSoon
            ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
        ]"
      >
        <div class="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Expiring (≤30 Days)</div>
        <div class="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{{ summary.expiringSoonCount }}</div>
        <div class="text-[10px] text-slate-400 mt-0.5">Batches needing attention</div>
      </div>

      <div class="p-4 rounded-2xl border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-2xs">
        <div class="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Stock Value</div>
        <div class="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 font-mono">
          ₹{{ Number(summary.totalValue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
        </div>
        <div class="text-[10px] text-slate-400 mt-0.5">Estimated on-hand value</div>
      </div>
    </div>

    <!-- Filters -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex flex-wrap items-center gap-3">
      <div class="flex-1 min-w-[200px]">
        <input
          v-model="searchQuery"
          @input="debouncedFetch"
          type="text"
          placeholder="Search item name, SKU, or supplier..."
          class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
        />
      </div>

      <select
        v-if="branches.length > 1"
        v-model="selectedBranchId"
        @change="fetchStock"
        class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
      >
        <option value="">All Branches</option>
        <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
      </select>

      <select
        v-model="selectedCategory"
        @change="fetchStock"
        class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
      >
        <option value="all">All Categories</option>
        <option value="reagent">Reagent</option>
        <option value="kit">Diagnostic Kit</option>
        <option value="tube">Vacutainer / Tube</option>
        <option value="consumable">Consumable</option>
        <option value="glassware">Glassware</option>
        <option value="other">Other</option>
      </select>

      <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
        <input v-model="lowStockOnly" @change="fetchStock" type="checkbox" class="rounded text-rose-600" />
        <span>Low Stock Only</span>
      </label>

      <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
        <input v-model="expiringSoon" @change="fetchStock" type="checkbox" class="rounded text-amber-600" />
        <span>Expiring Soon</span>
      </label>
    </div>

    <!-- Table -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <th class="px-4 py-3">Item</th>
            <th class="px-4 py-3">Category</th>
            <th class="px-4 py-3">Branch / Location</th>
            <th class="px-4 py-3 text-right">On Hand</th>
            <th class="px-4 py-3">Nearest Expiry</th>
            <th class="px-4 py-3 text-right">Unit Cost</th>
            <th class="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
          <tr v-if="loading">
            <td colspan="7" class="px-4 py-8 text-center text-slate-400">Loading lab stock...</td>
          </tr>
          <tr v-else-if="items.length === 0">
            <td colspan="7" class="px-4 py-8 text-center text-slate-400">No lab stock items found.</td>
          </tr>
          <tr v-for="item in items" :key="item.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-700/30">
            <td class="px-4 py-3">
              <div class="font-semibold text-slate-900 dark:text-white">{{ item.name }}</div>
              <div class="text-[11px] text-slate-400">
                <span v-if="item.sku">SKU: {{ item.sku }}</span>
                <span v-if="item.sku && item.supplierName"> • </span>
                <span v-if="item.supplierName">{{ item.supplierName }}</span>
              </div>
            </td>
            <td class="px-4 py-3 capitalize text-slate-600 dark:text-slate-300">{{ item.category }}</td>
            <td class="px-4 py-3 text-slate-600 dark:text-slate-300">
              <div>{{ item.branch?.name || 'Branch' }}</div>
              <div v-if="item.storageLocation" class="text-[11px] text-slate-400">{{ item.storageLocation }}</div>
            </td>
            <td class="px-4 py-3 text-right">
              <div class="font-bold font-mono text-slate-900 dark:text-white">
                {{ item.currentQty }} {{ item.unit }}
              </div>
              <div class="mt-0.5 flex items-center justify-end gap-1">
                <span class="text-[10px] text-slate-400">Min: {{ item.minStockLevel }}</span>
                <span
                  v-if="item.currentQty <= 0"
                  class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                >
                  Out of Stock
                </span>
                <span
                  v-else-if="item.isLowStock"
                  class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                >
                  Low
                </span>
              </div>
            </td>
            <td class="px-4 py-3">
              <template v-if="item.nearestExpiryDate">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                    item.isExpired
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      : item.isExpiringSoon
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                  ]"
                >
                  {{ formatDate(item.nearestExpiryDate) }}
                </span>
              </template>
              <span v-else class="text-slate-400">—</span>
            </td>
            <td class="px-4 py-3 text-right font-mono text-slate-700 dark:text-slate-300">
              ₹{{ Number(item.unitCost || 0).toFixed(2) }}
            </td>
            <td class="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
              <button
                v-if="canManageLab"
                type="button"
                @click="openTxModal(item, 'stock_in')"
                class="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold cursor-pointer"
              >
                + In
              </button>
              <button
                v-if="canManageLab"
                type="button"
                @click="openTxModal(item, 'consume')"
                class="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 font-semibold cursor-pointer"
              >
                - Out
              </button>
              <button
                type="button"
                @click="openHistoryModal(item)"
                class="px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold cursor-pointer"
              >
                History
              </button>
              <button
                v-if="canManageLab"
                type="button"
                @click="openEditModal(item)"
                class="px-2 py-1 rounded-lg text-teal-600 hover:underline font-semibold cursor-pointer"
              >
                Edit
              </button>
              <button
                v-if="canManageLab"
                type="button"
                @click="deleteItem(item)"
                class="px-2 py-1 rounded-lg text-rose-500 hover:underline font-semibold cursor-pointer"
              >
                Delete
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Add / Edit Stock Item Modal -->
    <div
      v-if="showItemModal"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="showItemModal = false"
    >
      <div class="w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">
            {{ editingItemId ? 'Edit Lab Stock Item' : 'Add Lab Stock Item' }}
          </h3>
          <button @click="showItemModal = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div class="sm:col-span-2">
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Item Name *</label>
            <input v-model="itemForm.name" type="text" placeholder="e.g. EDTA Vacutainer Tube (2ml)" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Category</label>
            <select v-model="itemForm.category" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="reagent">Reagent</option>
              <option value="kit">Diagnostic Kit</option>
              <option value="tube">Vacutainer / Tube</option>
              <option value="consumable">Consumable</option>
              <option value="glassware">Glassware</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Unit</label>
            <select v-model="itemForm.unit" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="pcs">pcs</option>
              <option value="ml">ml</option>
              <option value="box">box</option>
              <option value="pack">pack</option>
              <option value="kit">kit</option>
              <option value="bottle">bottle</option>
            </select>
          </div>
          <div v-if="!editingItemId && branches.length > 1">
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Branch</label>
            <select v-model="itemForm.branchId" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">SKU / Code</label>
            <input v-model="itemForm.sku" type="text" placeholder="Optional" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Min Stock Alert Level</label>
            <input v-model.number="itemForm.minStockLevel" type="number" min="0" step="0.01" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Unit Cost (₹)</label>
            <input v-model.number="itemForm.unitCost" type="number" min="0" step="0.01" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Supplier</label>
            <select v-model="itemForm.supplierName" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="">-- Select Supplier (Optional) --</option>
              <option v-for="s in suppliers" :key="s.id" :value="s.name">{{ s.name }}</option>
            </select>
          </div>

          <template v-if="!editingItemId">
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Opening Quantity</label>
              <input v-model.number="itemForm.openingQty" type="number" min="0" step="0.01" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Initial Batch #</label>
              <input v-model="itemForm.batchNumber" type="text" placeholder="e.g. B-2026-01" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Expiry Date</label>
              <input v-model="itemForm.expiryDate" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </template>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button @click="showItemModal = false" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">Cancel</button>
          <button @click="saveItem" :disabled="savingItem" class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">
            {{ savingItem ? 'Saving...' : 'Save Item' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Stock Movement Modal -->
    <div
      v-if="txTargetItem"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="txTargetItem = null"
    >
      <div class="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">
              {{ txForm.type === 'stock_in' ? 'Stock In' : 'Record Stock Usage / Out' }} — {{ txTargetItem.name }}
            </h3>
            <p class="text-[11px] text-slate-500">Current Balance: {{ txTargetItem.currentQty }} {{ txTargetItem.unit }}</p>
          </div>
          <button @click="txTargetItem = null" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Movement Type</label>
            <select v-model="txForm.type" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="stock_in">Stock In (Restock / Purchase)</option>
              <option value="consume">Consume (Lab Usage)</option>
              <option value="wastage">Wastage / Damaged</option>
              <option value="expired">Expired Disposal</option>
              <option value="adjust">Manual Adjustment (+/-)</option>
            </select>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Quantity ({{ txTargetItem.unit }}) *
            </label>
            <input v-model.number="txForm.quantity" type="number" step="0.01" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
          </div>

          <template v-if="txForm.type === 'stock_in'">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Batch Number</label>
                <input v-model="txForm.batchNumber" type="text" placeholder="e.g. LOT-204" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Expiry Date</label>
                <input v-model="txForm.expiryDate" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
            </div>
            <div>
              <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Unit Cost (₹)</label>
              <input v-model.number="txForm.unitCost" type="number" min="0" step="0.01" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
            </div>
          </template>

          <div v-else-if="txTargetItem.batches?.length">
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Batch (Optional — defaults to earliest expiry)</label>
            <select v-model="txForm.batchId" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option :value="null">Auto (Earliest Expiry First)</option>
              <option v-for="b in txTargetItem.batches" :key="b.id" :value="b.id">
                {{ b.batchNumber }} — {{ b.qtyRemaining }} {{ txTargetItem.unit }} {{ b.expiryDate ? `(Exp: ${formatDate(b.expiryDate)})` : '' }}
              </option>
            </select>
          </div>

          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Note / Reason</label>
            <input v-model="txForm.note" type="text" placeholder="Optional note..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button @click="txTargetItem = null" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">Cancel</button>
          <button @click="submitTx" :disabled="savingTx" class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">
            {{ savingTx ? 'Saving...' : 'Confirm' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Purchase Entry Modal -->
    <div
      v-if="showPurchaseModal"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="showPurchaseModal = false"
    >
      <div class="w-full max-w-3xl bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">Lab Stock Purchase Entry</h3>
            <p class="text-[11px] text-slate-500">Record received lab supplies/reagents from a supplier invoice and update stock batches.</p>
          </div>
          <button @click="showPurchaseModal = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Supplier</label>
            <select v-model="purchaseForm.supplierName" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="">-- Select Supplier --</option>
              <option v-for="s in suppliers" :key="s.id" :value="s.name">{{ s.name }}</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Invoice / Bill #</label>
            <input v-model="purchaseForm.invoiceNumber" type="text" placeholder="e.g. INV-2026-042" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Purchase Date</label>
            <input v-model="purchaseForm.purchaseDate" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-700 dark:text-slate-300">Purchased Items</span>
            <button type="button" @click="addPurchaseRow" class="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer">+ Add Item Row</button>
          </div>
          <div class="space-y-2">
            <div
              v-for="(row, idx) in purchaseForm.items"
              :key="idx"
              class="grid grid-cols-12 gap-2 items-center text-xs"
            >
              <div class="col-span-4">
                <select v-model="row.stockItemId" @change="onPurchaseItemPicked(row)" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                  <option :value="null">-- Select Stock Item --</option>
                  <option v-for="it in items" :key="it.id" :value="it.id">{{ it.name }} ({{ it.unit }})</option>
                </select>
              </div>
              <div class="col-span-2">
                <input v-model.number="row.quantity" type="number" min="0.01" step="0.01" placeholder="Qty" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
              </div>
              <div class="col-span-2">
                <input v-model="row.batchNumber" type="text" placeholder="Batch #" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
              <div class="col-span-2">
                <input v-model="row.expiryDate" type="date" class="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
              </div>
              <div class="col-span-1">
                <input v-model.number="row.unitCost" type="number" min="0" step="0.01" placeholder="₹" class="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono" />
              </div>
              <div class="col-span-1 text-right">
                <button v-if="purchaseForm.items.length > 1" type="button" @click="purchaseForm.items.splice(idx, 1)" class="text-rose-500 font-bold text-sm cursor-pointer">×</button>
              </div>
            </div>
          </div>
        </div>

        <div class="text-xs">
          <label class="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Notes</label>
          <input v-model="purchaseForm.note" type="text" placeholder="Optional remarks..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button @click="showPurchaseModal = false" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">Cancel</button>
          <button @click="submitPurchase" :disabled="savingPurchase" class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer">
            {{ savingPurchase ? 'Saving...' : 'Save Purchase Entry' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Batch & Transaction History Modal -->
    <div
      v-if="historyItem"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="historyItem = null"
    >
      <div class="w-full max-w-2xl bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">Stock History — {{ historyItem.name }}</h3>
            <p class="text-[11px] text-slate-500">Current Balance: {{ historyItem.currentQty }} {{ historyItem.unit }}</p>
          </div>
          <button @click="historyItem = null" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div v-if="historyData.batches.length > 0" class="space-y-1.5">
          <div class="text-xs font-semibold text-slate-700 dark:text-slate-300">Active Batches</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div
              v-for="b in historyData.batches"
              :key="b.id"
              class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs flex items-center justify-between"
            >
              <div>
                <div class="font-semibold text-slate-800 dark:text-slate-200">{{ b.batchNumber }}</div>
                <div class="text-[10px] text-slate-400">{{ b.expiryDate ? `Exp: ${formatDate(b.expiryDate)}` : 'No expiry' }}</div>
              </div>
              <div class="font-mono font-bold text-teal-700 dark:text-teal-300">{{ b.qtyRemaining }} {{ historyItem.unit }}</div>
            </div>
          </div>
        </div>

        <div class="max-h-72 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[10px] uppercase text-slate-500">
                <th class="px-3 py-2">Date</th>
                <th class="px-3 py-2">Type</th>
                <th class="px-3 py-2 text-right">Qty</th>
                <th class="px-3 py-2 text-right">Balance</th>
                <th class="px-3 py-2">By / Note</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
              <tr v-if="historyData.transactions.length === 0">
                <td colspan="5" class="px-3 py-6 text-center text-slate-400">No transactions yet.</td>
              </tr>
              <tr v-for="tx in historyData.transactions" :key="tx.id">
                <td class="px-3 py-2 text-slate-500">{{ formatDateTime(tx.createdAt) }}</td>
                <td class="px-3 py-2 capitalize font-semibold">{{ String(tx.type).replace('_', ' ') }}</td>
                <td class="px-3 py-2 text-right font-mono font-bold" :class="Number(tx.quantity) >= 0 ? 'text-emerald-600' : 'text-rose-600'">
                  {{ Number(tx.quantity) >= 0 ? '+' : '' }}{{ Number(tx.quantity) }}
                </td>
                <td class="px-3 py-2 text-right font-mono">{{ Number(tx.balanceAfter) }}</td>
                <td class="px-3 py-2 text-slate-500">
                  <div>{{ tx.createdBy?.name || 'System' }}</div>
                  <div v-if="tx.note || tx.batch?.batchNumber" class="text-[10px] text-slate-400">
                    {{ [tx.batch?.batchNumber ? `Batch: ${tx.batch.batchNumber}` : '', tx.note].filter(Boolean).join(' • ') }}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '~/stores/auth';

const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const canManageLab = computed(() => authStore.hasPermission('lab.manage') || authStore.hasPermission('case.edit'));

const loading = ref(false);
const items = ref<any[]>([]);
const branches = ref<any[]>([]);
const suppliers = ref<any[]>([]);
const summary = ref({ totalItems: 0, lowStockCount: 0, expiringSoonCount: 0, totalValue: 0 });

const searchQuery = ref('');
const selectedBranchId = ref<string | number>('');
const selectedCategory = ref('all');
const lowStockOnly = ref(false);
const expiringSoon = ref(false);

let searchTimer: any = null;
function debouncedFetch() {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(fetchStock, 250);
}

function authHeaders(): Record<string, string> {
  return authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {};
}

async function fetchBranches() {
  try {
    const res: any = await $fetch(`${apiBase}/branches`, { headers: authHeaders(), credentials: 'include' });
    branches.value = res?.branches || res?.data || (Array.isArray(res) ? res : []);
  } catch {
    branches.value = [];
  }
}

async function fetchSuppliers() {
  try {
    const res: any = await $fetch(`${apiBase}/suppliers?type=lab`, { headers: authHeaders(), credentials: 'include' });
    suppliers.value = Array.isArray(res) ? res : (res?.suppliers || res?.data || []);
  } catch {
    suppliers.value = [];
  }
}

async function fetchStock() {
  loading.value = true;
  try {
    const res: any = await $fetch(`${apiBase}/lab-stock`, {
      params: {
        branchId: selectedBranchId.value || undefined,
        category: selectedCategory.value !== 'all' ? selectedCategory.value : undefined,
        search: searchQuery.value.trim() || undefined,
        lowStockOnly: lowStockOnly.value ? 'true' : undefined,
        expiringSoon: expiringSoon.value ? 'true' : undefined,
      },
      headers: authHeaders(),
      credentials: 'include',
    });
    items.value = res?.data || [];
    summary.value = res?.summary || { totalItems: 0, lowStockCount: 0, expiringSoonCount: 0, totalValue: 0 };
  } catch (err) {
    console.error('Failed to load lab stock:', err);
  } finally {
    loading.value = false;
  }
}

function resetAlertFilters() {
  lowStockOnly.value = false;
  expiringSoon.value = false;
  fetchStock();
}

function toggleLowStockFilter() {
  lowStockOnly.value = !lowStockOnly.value;
  if (lowStockOnly.value) expiringSoon.value = false;
  fetchStock();
}

function toggleExpiringSoonFilter() {
  expiringSoon.value = !expiringSoon.value;
  if (expiringSoon.value) lowStockOnly.value = false;
  fetchStock();
}

const showItemModal = ref(false);
const editingItemId = ref<number | null>(null);
const savingItem = ref(false);
const itemForm = ref({
  branchId: undefined as number | undefined,
  name: '',
  sku: '',
  category: 'reagent',
  unit: 'pcs',
  minStockLevel: 0,
  unitCost: 0,
  supplierName: '',
  storageLocation: '',
  openingQty: 0,
  batchNumber: '',
  expiryDate: '',
});

function openCreateModal() {
  editingItemId.value = null;
  itemForm.value = {
    branchId: branches.value[0]?.id,
    name: '',
    sku: '',
    category: 'reagent',
    unit: 'pcs',
    minStockLevel: 5,
    unitCost: 0,
    supplierName: '',
    storageLocation: '',
    openingQty: 0,
    batchNumber: '',
    expiryDate: '',
  };
  showItemModal.value = true;
}

function openEditModal(item: any) {
  editingItemId.value = item.id;
  itemForm.value = {
    branchId: item.branchId,
    name: item.name || '',
    sku: item.sku || '',
    category: item.category || 'reagent',
    unit: item.unit || 'pcs',
    minStockLevel: Number(item.minStockLevel || 0),
    unitCost: Number(item.unitCost || 0),
    supplierName: item.supplierName || '',
    storageLocation: item.storageLocation || '',
    openingQty: 0,
    batchNumber: '',
    expiryDate: '',
  };
  showItemModal.value = true;
}

async function saveItem() {
  if (!itemForm.value.name.trim()) {
    alert('Item name is required.');
    return;
  }
  savingItem.value = true;
  try {
    const url = editingItemId.value ? `${apiBase}/lab-stock/${editingItemId.value}` : `${apiBase}/lab-stock`;
    const method = editingItemId.value ? 'PATCH' : 'POST';
    await $fetch(url, {
      method,
      headers: authHeaders(),
      credentials: 'include',
      body: itemForm.value,
    });
    showItemModal.value = false;
    await fetchStock();
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to save stock item');
  } finally {
    savingItem.value = false;
  }
}

async function deleteItem(item: any) {
  if (!confirm(`Delete "${item.name}" from lab stock?`)) return;
  try {
    await $fetch(`${apiBase}/lab-stock/${item.id}`, {
      method: 'DELETE',
      headers: authHeaders(),
      credentials: 'include',
    });
    await fetchStock();
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to delete item');
  }
}

const txTargetItem = ref<any | null>(null);
const savingTx = ref(false);
const txForm = ref({
  type: 'stock_in' as 'stock_in' | 'consume' | 'wastage' | 'expired' | 'adjust',
  quantity: 1,
  batchId: null as number | null,
  batchNumber: '',
  expiryDate: '',
  unitCost: 0,
  note: '',
});

function openTxModal(item: any, type: 'stock_in' | 'consume') {
  txTargetItem.value = item;
  txForm.value = {
    type,
    quantity: 1,
    batchId: null,
    batchNumber: '',
    expiryDate: '',
    unitCost: Number(item.unitCost || 0),
    note: '',
  };
}

async function submitTx() {
  if (!txTargetItem.value) return;
  savingTx.value = true;
  try {
    await $fetch(`${apiBase}/lab-stock/${txTargetItem.value.id}/transactions`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: txForm.value,
    });
    txTargetItem.value = null;
    await fetchStock();
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to record stock movement');
  } finally {
    savingTx.value = false;
  }
}

const historyItem = ref<any | null>(null);
const historyData = ref<{ batches: any[]; transactions: any[] }>({ batches: [], transactions: [] });

async function openHistoryModal(item: any) {
  historyItem.value = item;
  historyData.value = { batches: [], transactions: [] };
  try {
    const res: any = await $fetch(`${apiBase}/lab-stock/${item.id}/transactions`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    historyData.value = {
      batches: res?.batches || [],
      transactions: res?.transactions || [],
    };
  } catch (err) {
    console.error('Failed to load stock history:', err);
  }
}

function formatDate(d: string | Date) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateTime(d: string | Date) {
  return new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function exportCsv() {
  const headers = ['Name', 'SKU', 'Category', 'Branch', 'Location', 'Qty', 'Unit', 'Min Level', 'Nearest Expiry', 'Unit Cost'];
  const rows = items.value.map((i) => [
    `"${String(i.name || '').replace(/"/g, '""')}"`,
    `"${String(i.sku || '').replace(/"/g, '""')}"`,
    i.category,
    `"${String(i.branch?.name || '').replace(/"/g, '""')}"`,
    `"${String(i.storageLocation || '').replace(/"/g, '""')}"`,
    i.currentQty,
    i.unit,
    i.minStockLevel,
    i.nearestExpiryDate ? formatDate(i.nearestExpiryDate) : '',
    i.unitCost,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lab-stock-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const showPurchaseModal = ref(false);
const savingPurchase = ref(false);
const purchaseForm = ref({
  supplierName: '',
  invoiceNumber: '',
  purchaseDate: new Date().toISOString().slice(0, 10),
  note: '',
  items: [{ stockItemId: null as number | null, quantity: 1, batchNumber: '', expiryDate: '', unitCost: 0 }],
});

function openPurchaseModal() {
  purchaseForm.value = {
    supplierName: '',
    invoiceNumber: '',
    purchaseDate: new Date().toISOString().slice(0, 10),
    note: '',
    items: [{ stockItemId: null, quantity: 1, batchNumber: '', expiryDate: '', unitCost: 0 }],
  };
  showPurchaseModal.value = true;
}

function addPurchaseRow() {
  purchaseForm.value.items.push({ stockItemId: null, quantity: 1, batchNumber: '', expiryDate: '', unitCost: 0 });
}

function onPurchaseItemPicked(row: any) {
  const found = items.value.find((i) => i.id === row.stockItemId);
  if (found && (!row.unitCost || row.unitCost === 0)) {
    row.unitCost = Number(found.unitCost || 0);
  }
}

async function submitPurchase() {
  const validItems = purchaseForm.value.items.filter((r) => r.stockItemId && Number(r.quantity) > 0);
  if (validItems.length === 0) {
    alert('Please select at least one stock item with quantity > 0.');
    return;
  }
  savingPurchase.value = true;
  try {
    await $fetch(`${apiBase}/lab-stock/purchases`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: {
        supplierName: purchaseForm.value.supplierName || undefined,
        invoiceNumber: purchaseForm.value.invoiceNumber.trim() || undefined,
        purchaseDate: purchaseForm.value.purchaseDate || undefined,
        note: purchaseForm.value.note.trim() || undefined,
        items: validItems.map((r) => ({
          stockItemId: Number(r.stockItemId),
          quantity: Number(r.quantity),
          batchNumber: r.batchNumber.trim() || undefined,
          expiryDate: r.expiryDate || undefined,
          unitCost: Number(r.unitCost || 0),
        })),
      },
    });
    showPurchaseModal.value = false;
    await fetchStock();
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to save purchase entry');
  } finally {
    savingPurchase.value = false;
  }
}

onMounted(async () => {
  await Promise.all([fetchBranches(), fetchSuppliers(), fetchStock()]);
});
</script>

