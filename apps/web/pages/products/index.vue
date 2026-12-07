<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12">
    <!-- Top Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
          <span>{{ t('nav.products') }}</span>
          <span class="text-xs px-2.5 py-1 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold">
            {{ pagination.total }} Products
          </span>
        </h1>
      </div>

      <!-- Actions Toolbar -->
      <div class="flex items-center flex-wrap gap-2.5">
        <NuxtLink
          to="/products/categories"
          class="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-all flex items-center gap-1.5 shadow-2xs"
        >
          <UIcon name="i-heroicons-rectangle-stack" class="w-4 h-4 text-teal-600" />
          <span>Categories</span>
        </NuxtLink>

        <!-- Bulk Stock Update Modal Trigger -->
        <button
          v-if="canUpdateStock"
          type="button"
          @click="showBulkModal = true"
          :disabled="selectedProductIds.length === 0"
          :class="[
            'min-h-[40px] px-3.5 py-2 rounded-xl font-semibold text-xs transition-all flex items-center gap-1.5 border shadow-2xs',
            selectedProductIds.length > 0
              ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 hover:bg-amber-100'
              : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed opacity-70'
          ]"
        >
          <UIcon name="i-heroicons-arrows-right-left" class="w-4 h-4" />
          <span>Bulk Stock ({{ selectedProductIds.length }})</span>
        </button>

        <!-- Suppliers & Purchase Entry -->
        <NuxtLink
          v-if="authStore.hasPermission('supplier.view') || authStore.hasPermission('supplier.manage')"
          to="/products/suppliers"
          class="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-all flex items-center gap-1.5 shadow-2xs"
        >
          <span>Suppliers</span>
        </NuxtLink>
        <NuxtLink
          v-if="authStore.hasPermission('purchase.view') || authStore.hasPermission('purchase.create') || authStore.hasPermission('purchase.manage')"
          to="/products/purchases"
          class="min-h-[40px] px-3.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 text-teal-700 dark:text-teal-300 font-semibold text-xs transition-all flex items-center gap-1.5 shadow-2xs"
        >
          <span>Purchase Entry</span>
        </NuxtLink>

        <!-- Bulk Import Products (MD Only) -->
        <button
          v-if="isManagingDirector"
          type="button"
          @click="openImportModal"
          class="min-h-[40px] px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-semibold text-xs transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
        >
          <UIcon name="i-heroicons-arrow-up-tray" class="w-4 h-4" />
          <span>Bulk Import</span>
        </button>

        <!-- Add Product Button -->
        <NuxtLink
          v-if="canCreateProduct"
          to="/products/new"
          class="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-semibold text-xs transition-all shadow-md shadow-teal-500/20 flex items-center gap-1.5"
        >
          <span class="text-base leading-none">+</span>
          <span>Add Product</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Filters & Search Toolbar -->
    <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <!-- Search Input -->
        <div class="lg:col-span-2 relative">
          <input
            v-model="filters.search"
            type="text"
            placeholder="Search by name, SKU, or keyword..."
            class="w-full px-3.5 py-2 pl-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-900 dark:text-slate-100 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all placeholder:text-slate-400"
            @input="debounceSearch"
          />
          <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <!-- Category Dropdown -->
        <div>
          <select
            v-model="filters.categoryId"
            class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-900 dark:text-slate-100 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
            @change="pagination.page = 1; fetchProducts()"
          >
            <option :value="''">All Categories</option>
            <template v-for="cat in parentCategories" :key="cat.id">
              <option :value="cat.id" class="font-semibold text-slate-900 dark:text-slate-100">
                {{ cat.name }} (All)
              </option>
              <option
                v-for="sub in (cat.children || allCategories.filter((c: any) => c.parentId === cat.id))"
                :key="sub.id"
                :value="sub.id"
                class="text-slate-600 dark:text-slate-400 pl-3"
              >
                &nbsp;&nbsp;&nbsp;↳ {{ sub.name }}
              </option>
            </template>
          </select>
        </div>

        <!-- Stock Status Filter -->
        <div>
          <select
            v-model="filters.stockStatus"
            class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-900 dark:text-slate-100 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
            @change="pagination.page = 1; fetchProducts()"
          >
            <option value="">All Stock Statuses</option>
            <option value="in_stock">In Stock Only</option>
            <option value="out_of_stock">Out of Stock Only</option>
          </select>
        </div>

        <!-- Lifecycle Status Filter -->
        <div>
          <select
            v-model="filters.status"
            class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-900 dark:text-slate-100 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
            @change="pagination.page = 1; fetchProducts()"
          >
            <option value="">All Statuses (Active)</option>
            <option value="approved">Approved Only</option>
            <option value="draft">Drafts Only</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      <!-- Secondary Quick Filter Pills -->
      <div class="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex-wrap">
        <div class="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-semibold transition-all border',
              filters.prescriptionRequired === ''
                ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
            ]"
            @click="setRxFilter('')"
          >
            All Types
          </button>
          <button
            type="button"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-semibold transition-all border flex items-center gap-1',
              filters.prescriptionRequired === 'true'
                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
            ]"
            @click="setRxFilter('true')"
          >
            <UIcon name="i-heroicons-archive-box" class="w-4 h-4 text-slate-400 shrink-0" />
            <span>Rx Required</span>
          </button>
          <button
            type="button"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-semibold transition-all border flex items-center gap-1',
              filters.prescriptionRequired === 'false'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
            ]"
            @click="setRxFilter('false')"
          >
            <span>OTC</span>
          </button>
          <span class="text-slate-300 dark:text-slate-600">|</span>
          <button
            type="button"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-semibold transition-all border',
              filters.sellOnline === ''
                ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
            ]"
            @click="setOnlineFilter('')"
          >
            All Channels
          </button>
          <button
            type="button"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-semibold transition-all border',
              filters.sellOnline === 'true'
                ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
            ]"
            @click="setOnlineFilter('true')"
          >
            Online Store
          </button>
          <button
            type="button"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-semibold transition-all border',
              filters.sellOnline === 'false'
                ? 'bg-slate-100 dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
            ]"
            @click="setOnlineFilter('false')"
          >
            Clinic / Lead Only
          </button>
        </div>

        <div class="text-xs text-slate-400 font-normal">
          Showing {{ products.length }} of {{ pagination.total }} items
        </div>
      </div>
    </div>

    <!-- Products Table (Desktop) & Cards (Mobile) -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
      <!-- Loading State -->
      <div v-if="isLoading" class="p-12 text-center text-slate-500">
        <span class="inline-block animate-spin text-2xl mb-2 text-teal-600">⟳</span>
        <p class="text-xs font-semibold">Loading product catalog...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="products.length === 0" class="p-12 text-center text-slate-500 space-y-3">
        <UIcon name="i-heroicons-archive-box" class="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600" />
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">No products found</p>
        <p class="text-xs text-slate-400 max-w-sm mx-auto">
          No formulations match your selected filters. Try resetting the search or category filters.
        </p>
      </div>

      <!-- Data Table -->
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-slate-700 bg-slate-50/75 dark:bg-slate-850/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th class="py-3 px-4 w-10">
                <input
                  type="checkbox"
                  :checked="isAllSelected"
                  class="rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500"
                  @change="toggleSelectAll"
                />
              </th>
              <th class="py-3 px-4">Product &amp; SKU</th>
              <th class="py-3 px-4">Category</th>
              <th class="py-3 px-4">Price</th>
              <th class="py-3 px-4 text-center">Stock Status</th>
              <th class="py-3 px-4">Status</th>
              <th class="py-3 px-4">Pack / Usage</th>
              <th class="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
            <tr
              v-for="p in products"
              :key="p.id"
              class="hover:bg-slate-50/80 dark:hover:bg-slate-750/50 transition-colors"
            >
              <!-- Checkbox -->
              <td class="py-3 px-4">
                <input
                  type="checkbox"
                  :value="p.id"
                  v-model="selectedProductIds"
                  class="rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500"
                />
              </td>

              <!-- Product Info -->
              <td class="py-3 px-4">
                <NuxtLink :to="`/products/${p.id}`" class="group block">
                  <div class="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-teal-600 transition-colors flex items-center gap-1.5">
                    <span>{{ p.name }}</span>
                    <span
                      v-if="p.prescriptionRequired"
                      class="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200"
                      title="Doctor Prescription Required"
                    >
                      Rx
                    </span>
                  </div>
                  <div class="text-[11px] font-mono text-slate-400 group-hover:text-slate-500">
                    SKU: {{ p.sku }}
                  </div>
                </NuxtLink>
              </td>

              <!-- Category -->
              <td class="py-3 px-4 text-slate-600 dark:text-slate-300">
                <div class="flex flex-col gap-1 items-start">
                  <span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-[11px] font-normal">
                    {{ p.category?.parent ? `${p.category.parent.name} → ${p.category.name}` : (p.category?.name || 'Uncategorized') }}
                  </span>
                  <span
                    :class="p.sellOnline ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800' : 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'"
                    class="px-2 py-0.5 rounded-md border text-[10px] font-semibold"
                  >
                    {{ p.sellOnline ? 'Online Store' : 'Clinic / Lead Only' }}
                  </span>
                </div>
              </td>

              <!-- Price -->
              <td class="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                ₹{{ Number(p.price).toFixed(2) }}
              </td>

              <!-- Real-time Stock Toggle Button + Qty -->
              <td class="py-3 px-4 text-center">
                <div class="inline-flex flex-col items-center gap-1">
                  <button
                    type="button"
                    :disabled="isTogglingStock === p.id || !canUpdateStock"
                    @click="toggleStock(p)"
                    :class="[
                      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition-all border shadow-2xs',
                      p.stockStatus === 'in_stock'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/60 hover:bg-rose-100'
                    ]"
                    :title="canUpdateStock ? 'Click to toggle stock status' : 'Stock status'"
                  >
                    <span
                      :class="[
                        'w-2 h-2 rounded-full',
                        p.stockStatus === 'in_stock' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                      ]"
                    ></span>
                    <span>{{ p.stockStatus === 'in_stock' ? 'In Stock' : 'Out of Stock' }}</span>
                    <span v-if="isTogglingStock === p.id" class="animate-spin text-[10px]">⟳</span>
                  </button>
                  <span
                    class="text-[11px] font-mono font-semibold"
                    :class="(p.stockQuantity ?? 0) <= (p.lowStockThreshold ?? 10) ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'"
                  >
                    Qty: {{ p.stockQuantity ?? 0 }} {{ p.unit || 'pcs' }}
                  </span>
                </div>
              </td>

              <!-- Lifecycle Status -->
              <td class="py-3 px-4">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider',
                    p.status === 'approved'
                      ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                      : p.status === 'draft'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                  ]"
                >
                  {{ p.status }}
                </span>
              </td>

              <!-- Pack Size -->
              <td class="py-3 px-4 text-slate-500 dark:text-slate-400 text-[11px]">
                <div v-if="p.packSize">{{ p.packSize }}</div>
              </td>

              <!-- Actions -->
              <td class="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                <NuxtLink
                  :to="`/products/${p.id}`"
                  class="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors inline-block"
                  title="View Details"
                >
                  <UIcon name="i-heroicons-eye" class="w-4 h-4" />
                </NuxtLink>
                <NuxtLink
                  v-if="canEditProduct"
                  :to="`/products/edit/${p.id}`"
                  class="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors inline-block"
                  title="Edit Product"
                >
                  <UIcon name="i-heroicons-pencil-square" class="w-4 h-4" />
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
        <div>
          Page {{ pagination.page }} of {{ pagination.totalPages || 1 }}
        </div>
        <div class="flex items-center space-x-2">
          <button
            type="button"
            :disabled="pagination.page <= 1"
            @click="changePage(pagination.page - 1)"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Previous
          </button>
          <button
            type="button"
            :disabled="pagination.page >= pagination.totalPages"
            @click="changePage(pagination.page + 1)"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Bulk Stock Update Modal -->
    <div
      v-if="showBulkModal"
      class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UIcon name="i-heroicons-arrows-right-left" class="w-5 h-5 text-teal-600" />
            <span>Bulk Stock Update</span>
          </h3>
          <button
            type="button"
            class="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            @click="showBulkModal = false"
          >
            ✕
          </button>
        </div>

        <p class="text-xs text-slate-500 dark:text-slate-400">
          Updating stock status for <strong class="text-teal-600">{{ selectedProductIds.length }}</strong> selected products simultaneously.
        </p>

        <!-- Target Status -->
        <div class="space-y-2">
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Target Stock Status</label>
          <div class="grid grid-cols-2 gap-3">
            <label
              :class="[
                'p-3 rounded-xl border text-center text-xs font-semibold cursor-pointer transition-all',
                bulkTargetStatus === 'in_stock'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600'
              ]"
            >
              <input type="radio" value="in_stock" v-model="bulkTargetStatus" class="sr-only" />
              <span>✓ In Stock</span>
            </label>
            <label
              :class="[
                'p-3 rounded-xl border text-center text-xs font-semibold cursor-pointer transition-all',
                bulkTargetStatus === 'out_of_stock'
                  ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600'
              ]"
            >
              <input type="radio" value="out_of_stock" v-model="bulkTargetStatus" class="sr-only" />
              <span>✕ Out of Stock</span>
            </label>
          </div>
        </div>

        <!-- Note / Reason -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Adjustment Note / Reason</label>
          <input
            v-model="bulkNote"
            type="text"
            placeholder="e.g., Weekly warehouse inventory reconciliation"
            class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          />
        </div>

        <!-- Buttons -->
        <div class="flex items-center justify-end space-x-2 pt-2">
          <button
            type="button"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
            @click="showBulkModal = false"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="isSubmittingBulk"
            @click="submitBulkStock"
            class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-md shadow-teal-500/20 disabled:opacity-50 transition-all flex items-center gap-1.5"
          >
            <span v-if="isSubmittingBulk" class="animate-spin text-xs">⟳</span>
            <span>Apply to {{ selectedProductIds.length }} Items</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Add/Edit Product Drawer -->
    <div
      v-if="showProductDrawer"
      class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end"
    >
      <div class="bg-white dark:bg-slate-800 w-full max-w-xl h-full shadow-2xl border-l border-slate-200 dark:border-slate-700 flex flex-col animate-in slide-in-from-right duration-200">
        <!-- Drawer Header -->
        <div class="p-5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between bg-slate-50/50 dark:bg-slate-850/50">
          <div>
            <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">
              {{ editingProductId ? 'Edit Product' : 'Add New Product' }}
            </h3>
            <p class="text-xs text-slate-400 mt-0.5">
              {{ editingProductId ? 'Update pricing, dosage instructions, and catalog data' : 'Register a new proprietary or classical formulation' }}
            </p>
          </div>
          <button
            type="button"
            class="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700"
            @click="showProductDrawer = false"
          >
            ✕
          </button>
        </div>

        <!-- Form Body -->
        <div class="flex-1 overflow-y-auto p-6 space-y-4">
          <!-- SKU & Name -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">SKU Code *</label>
              <input
                v-model="productForm.sku"
                type="text"
                :disabled="!!editingProductId"
                placeholder="e.g., MED-OIL-01"
                class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal uppercase focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 disabled:opacity-60 disabled:bg-slate-100"
              />
              <span v-if="editingProductId" class="text-[10px] text-slate-400 mt-0.5 block">SKU cannot be changed once created</span>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Product Name *</label>
              <input
                v-model="productForm.name"
                type="text"
                placeholder="e.g., Ksheerabala Thailam 101"
                class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
          </div>

          <!-- Category, Subcategory & Price -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category *</label>
              <select
                v-model="selectedParentCategoryId"
                @change="onParentCategoryChange"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              >
                <option :value="null" disabled>Select category</option>
                <option v-for="cat in parentCategories" :key="cat.id" :value="cat.id">
                  {{ cat.name }}
                </option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subcategory
                <span v-if="availableSubcategories.length === 0" class="text-[10px] text-slate-400 font-normal">(None)</span>
              </label>
              <select
                v-model="selectedSubcategoryId"
                :disabled="!selectedParentCategoryId || availableSubcategories.length === 0"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 disabled:opacity-50 disabled:bg-slate-100 dark:disabled:bg-slate-800"
              >
                <option :value="null">None (Direct)</option>
                <option v-for="sub in availableSubcategories" :key="sub.id" :value="sub.id">
                  {{ sub.name }}
                </option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Price (₹) *</label>
              <input
                v-model.number="productForm.price"
                type="number"
                min="0"
                step="0.01"
                placeholder="450.00"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Stock Quantity</label>
              <input
                v-model.number="productForm.stockQuantity"
                type="number"
                min="0"
                placeholder="e.g. 50"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Low Stock Alert Threshold</label>
              <input
                v-model.number="productForm.lowStockThreshold"
                type="number"
                min="0"
                placeholder="10"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
          </div>

          <!-- Price Change Reason if Editing -->
          <div v-if="editingProductId && isPriceChanged" class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 space-y-1">
            <label class="block text-xs font-semibold text-amber-900 dark:text-amber-200">Price Change Reason (Logged to Audit)</label>
            <input
              v-model="productForm.priceChangeReason"
              type="text"
              placeholder="e.g., Raw herb market price revised"
              class="w-full px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <!-- GST & HSN Configuration -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">HSN Code</label>
              <input
                v-model="productForm.hsnCode"
                type="text"
                placeholder="e.g. 30049011"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-mono"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">GST Rate (%)</label>
              <select
                v-model.number="productForm.gstRate"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs"
              >
                <option :value="0">0% (Exempt)</option>
                <option :value="5">5% GST</option>
                <option :value="12">12% GST</option>
                <option :value="18">18% GST</option>
                <option :value="28">28% GST</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tax Mode</label>
              <select
                v-model="productForm.taxInclusive"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs"
              >
                <option :value="true">GST Inclusive (MRP)</option>
                <option :value="false">GST Exclusive (+Tax)</option>
              </select>
            </div>
          </div>

          <!-- Usage Description -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Clinical Usage Description *</label>
            <textarea
              v-model="productForm.usageDescription"
              rows="3"
              placeholder="Indications, key active botanicals, and primary health benefits..."
              class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            ></textarea>
          </div>

          <!-- Unit & Pack Size & Shelf Life -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Unit *</label>
              <select
                v-model="productForm.unit"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="pcs">pcs</option>
                <option value="ml">ml</option>
                <option value="strip">strip</option>
                <option value="tab">tab</option>
                <option value="bottle">bottle</option>
                <option value="pack">pack</option>
                <option value="box">box</option>
                <option value="g">g</option>
                <option value="kg">kg</option>
                <option value="sachet">sachet</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Pack Size</label>
              <input
                v-model="productForm.packSize"
                type="text"
                placeholder="e.g., 200ml / 60 caps"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Shelf Life (Months)</label>
              <input
                v-model.number="productForm.shelfLifeMonths"
                type="number"
                min="1"
                placeholder="24"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
          </div>

          <!-- How to Use & Contraindications -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">How to Use / Dosage</label>
              <textarea
                v-model="productForm.howToUse"
                rows="2"
                placeholder="e.g., 2 tablets twice daily after meals with warm water"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal"
              ></textarea>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Contraindications</label>
              <textarea
                v-model="productForm.contraindications"
                rows="2"
                placeholder="e.g., Not recommended during pregnancy or for infants"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal"
              ></textarea>
            </div>
          </div>

          <!-- Online Storefront Toggle & Website Details -->
          <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-xs font-bold text-slate-900 dark:text-white">Sell Online (Website Storefront)</p>
                <p class="text-[11px] text-slate-500">When off, this product is only available via Leads &amp; Clinic orders.</p>
              </div>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input v-model="productForm.sellOnline" type="checkbox" class="rounded text-teal-600 w-4 h-4" />
                <span class="text-xs font-semibold" :class="productForm.sellOnline ? 'text-teal-600' : 'text-slate-500'">
                  {{ productForm.sellOnline ? 'Online Enabled' : 'Clinic / Lead Only' }}
                </span>
              </label>
            </div>

            <div v-if="productForm.sellOnline" class="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Primary Product Image URL</label>
                  <input v-model="productForm.imageUrl" type="url" placeholder="https://..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Website URL Slug (auto if blank)</label>
                  <input v-model="productForm.webSlug" type="text" placeholder="e.g., kudampuli-lehyam" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-mono" />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Short Website Tagline (max 160 chars)</label>
                <input v-model="productForm.shortDescription" type="text" maxlength="160" placeholder="Brief summary shown on product cards..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs" />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Website Description</label>
                <textarea v-model="productForm.webDescription" rows="3" placeholder="Detailed storefront description, story, and benefits for customers..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs"></textarea>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Key Ingredients</label>
                  <textarea v-model="productForm.ingredients" rows="2" placeholder="Active botanicals & composition..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs"></textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Key Highlights (one per line)</label>
                  <textarea v-model="productForm.webHighlightsText" rows="2" placeholder="100% Classical Formula&#10;Doctor Formulated" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs"></textarea>
                </div>
              </div>

              <!-- Gallery Images -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <label class="text-xs font-semibold text-slate-700 dark:text-slate-300">Gallery Images</label>
                  <button type="button" @click="productForm.galleryImages.push('')" class="text-[11px] font-semibold text-teal-600 hover:underline">+ Add Image URL</button>
                </div>
                <div v-for="(img, idx) in productForm.galleryImages" :key="idx" class="flex items-center gap-2">
                  <input v-model="productForm.galleryImages[idx]" type="url" placeholder="https://.../gallery-image.jpg" class="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs" />
                  <button type="button" @click="productForm.galleryImages.splice(idx, 1)" class="text-rose-500 text-xs font-bold px-2">×</button>
                </div>
              </div>

              <!-- Testimonial Videos -->
              <div class="space-y-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                <div class="flex items-center justify-between">
                  <label class="inline-flex items-center gap-2 cursor-pointer">
                    <input v-model="productForm.showTestimonials" type="checkbox" class="rounded text-teal-600" />
                    <span class="text-xs font-semibold text-slate-700 dark:text-slate-300">Showcase Testimonial Videos on Website</span>
                  </label>
                  <button v-if="productForm.showTestimonials" type="button" @click="productForm.testimonialVideos.push({ title: '', url: '' })" class="text-[11px] font-semibold text-teal-600 hover:underline">+ Add Video</button>
                </div>
                <div v-if="productForm.showTestimonials" class="space-y-1.5">
                  <div v-for="(vid, idx) in productForm.testimonialVideos" :key="idx" class="grid grid-cols-12 gap-2 items-center">
                    <input v-model="vid.title" type="text" placeholder="Video title" class="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs" />
                    <input v-model="vid.url" type="url" placeholder="YouTube / Vimeo / MP4 URL" class="col-span-6 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs" />
                    <button type="button" @click="productForm.testimonialVideos.splice(idx, 1)" class="col-span-1 text-rose-500 text-xs font-bold">×</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Drawer Footer -->
        <div class="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end space-x-2 bg-slate-50/50 dark:bg-slate-850/50">
          <button
            type="button"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            @click="showProductDrawer = false"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="isSavingProduct"
            @click="saveProduct"
            class="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-semibold text-xs transition-all shadow-md shadow-teal-500/20 disabled:opacity-50 flex items-center gap-1.5"
          >
            <span v-if="isSavingProduct" class="animate-spin text-xs">⟳</span>
            <span>{{ editingProductId ? 'Save Changes' : 'Create Product' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Bulk Import Products Modal (MD Only) -->
    <div
      v-if="showImportModal && isManagingDirector"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
    >
      <div class="w-full max-w-3xl bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div class="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Bulk Import Pharmacy Products (Excel / CSV)</h3>
            <p class="text-xs text-slate-500">Upload an .xlsx / .csv file or paste CSV rows to preview and import products &amp; batches.</p>
          </div>
          <button type="button" @click="showImportModal = false" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
        </div>

        <div class="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <input
              type="file"
              accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              @change="onImportFileSelected"
              class="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />
            <button
              type="button"
              @click="downloadSampleProductCsv"
              class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              Download Sample CSV
            </button>
          </div>

          <textarea
            v-model="importCsvText"
            rows="6"
            placeholder="sku,name,price,category_name,pack_size,unit,stock_quantity,low_stock_threshold,hsn_code,gst_rate,tax_inclusive,short_description,usage_description"
            class="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs"
          ></textarea>

          <div v-if="importError" class="p-3 rounded-xl bg-rose-50 text-rose-700 font-semibold">
            {{ importError }}
          </div>

          <div v-if="importPreview" class="space-y-2">
            <div class="flex items-center gap-4 font-semibold">
              <span class="text-emerald-600">Valid: {{ importPreview.validCount || 0 }}</span>
              <span class="text-rose-600">Errors: {{ importPreview.errorCount || 0 }}</span>
              <span class="text-slate-500">Total: {{ importPreview.totalRows || 0 }}</span>
            </div>
            <div v-if="(importPreview.errors || []).length > 0" class="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-[11px] space-y-1 max-h-28 overflow-y-auto">
              <div v-for="(err, idx) in importPreview.errors" :key="idx">
                Row {{ err.row }} ({{ err.sku || err.field }}): {{ err.message }}
              </div>
            </div>
            <div class="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl">
              <table class="w-full text-left text-[11px]">
                <thead class="bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
                  <tr>
                    <th class="px-3 py-2">Row</th>
                    <th class="px-3 py-2">SKU</th>
                    <th class="px-3 py-2">Name / Company</th>
                    <th class="px-3 py-2">Supplier</th>
                    <th class="px-3 py-2">Batch / Expiry</th>
                    <th class="px-3 py-2">Price</th>
                    <th class="px-3 py-2">Stock</th>
                    <th class="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
                  <tr v-for="r in (importPreview.previewRows || []).slice(0, 100)" :key="r.row">
                    <td class="px-3 py-1.5">{{ r.row }}</td>
                    <td class="px-3 py-1.5 font-mono">{{ r.sku || 'Auto' }}</td>
                    <td class="px-3 py-1.5">
                      <div class="font-semibold">{{ r.name }}</div>
                      <div v-if="r.medicineCompany" class="text-[10px] text-slate-400">{{ r.medicineCompany }}</div>
                    </td>
                    <td class="px-3 py-1.5 text-slate-600 dark:text-slate-300">{{ r.supplierName || '—' }}</td>
                    <td class="px-3 py-1.5 font-mono text-[10px]">
                      <div>{{ r.batchNo || '—' }}</div>
                      <div v-if="r.expiryDate" class="text-slate-400">Exp: {{ r.expiryDate }}</div>
                    </td>
                    <td class="px-3 py-1.5">₹{{ r.price }}</td>
                    <td class="px-3 py-1.5 font-mono">{{ r.stockQuantity ?? 0 }} {{ r.unit || 'pcs' }}</td>
                    <td class="px-3 py-1.5">
                      <span class="text-emerald-600 font-semibold uppercase">{{ r.action }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="px-6 py-4 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-2">
          <button
            type="button"
            @click="showImportModal = false"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="isImporting || (!importCsvText.trim() && importParsedRows.length === 0)"
            @click="previewBulkImport"
            class="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {{ isImporting ? 'Checking...' : 'Preview Import' }}
          </button>
          <button
            v-if="importPreview && (importPreview.validCount || 0) > 0"
            type="button"
            :disabled="isImporting"
            @click="commitBulkImport"
            class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {{ isImporting ? 'Importing...' : `Import ${importPreview.validCount} Products` }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '../../stores/auth';
import { parseXlsxFile } from '../../utils/xlsxParser';

const { t } = useI18n();
const authStore = useAuthStore();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase || 'http://localhost:4000/api/v1';

// Permissions
const canCreateProduct = computed(() => authStore.hasPermission('product.create'));
const canEditProduct = computed(() => authStore.hasPermission('product.edit'));
const canUpdateStock = computed(() => authStore.hasPermission('product.stock_update'));
const canApprove = computed(() => authStore.hasPermission('product.approve'));
const isManagingDirector = computed(() => {
  const u = authStore.user as any;
  const code = String((typeof u?.role === 'object' && u?.role?.code) ? u.role.code : (u?.roleCode || u?.role || '')).toLowerCase();
  return ['owner', 'admin', 'super_admin', 'managing_director'].includes(code);
});

const showImportModal = ref(false);
const importCsvText = ref('');
const importParsedRows = ref<any[]>([]);
const importPreview = ref<any>(null);
const importError = ref('');
const isImporting = ref(false);

function openImportModal() {
  importCsvText.value = '';
  importParsedRows.value = [];
  importPreview.value = null;
  importError.value = '';
  showImportModal.value = true;
}

async function onImportFileSelected(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  importPreview.value = null;
  importError.value = '';
  if (file.name.toLowerCase().endsWith('.xlsx')) {
    try {
      const rows = await parseXlsxFile(file);
      importParsedRows.value = rows;
      importCsvText.value = `Loaded Excel file: ${file.name} (${rows.length} rows)`;
    } catch (err: any) {
      importError.value = err?.message || 'Failed to parse .xlsx file';
      importParsedRows.value = [];
    }
    return;
  }
  importParsedRows.value = [];
  const reader = new FileReader();
  reader.onload = () => {
    importCsvText.value = String(reader.result || '');
  };
  reader.readAsText(file);
}

function downloadSampleProductCsv() {
  const sample = [
    'sku,name,Supplier,Medicine Company,price,category_name,pack_size,unit,stock_quantity,low_stock_threshold,Manufacture Date,Expiry Date,Batch No,hsn_code,gst_rate,tax_inclusive,short_description,usage_description,how_to_use,ingredients,precautions,prescription_required',
    ',ALERT CAPSULES,SAFE DISTRIBUTERS,VASU,84,CAPSULE,1,STRP,30,10,01/10/2025,01/09/2028,AL 2504,30049011,5,true,Ayurvedic capsule,,,,false',
  ].join('\n');
  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pharmacy_products_template.csv';
  a.click();
  URL.revokeObjectURL(url);
}

async function previewBulkImport() {
  importError.value = '';
  isImporting.value = true;
  try {
    const res = await fetch(`${config.public.apiBase}/products/import/preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify(
        importParsedRows.value.length > 0
          ? { rows: importParsedRows.value }
          : { csv: importCsvText.value }
      ),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      importError.value = data?.error?.message || 'Failed to preview CSV';
      return;
    }
    importPreview.value = data;
  } finally {
    isImporting.value = false;
  }
}

async function commitBulkImport() {
  if (!importPreview.value?.previewRows?.length) return;
  importError.value = '';
  isImporting.value = true;
  try {
    const res = await fetch(`${config.public.apiBase}/products/import/commit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify({ rows: importPreview.value.previewRows }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      importError.value = data?.error?.message || 'Failed to import products';
      return;
    }
    showImportModal.value = false;
    fetchProducts();
    alert(`Imported ${data.createdCount || 0} new, updated ${data.updatedCount || 0} products, and created ${data.batchesCreatedCount || 0} stock batches.`);
  } finally {
    isImporting.value = false;
  }
}

// State
const products = ref<any[]>([]);
const categories = ref<any[]>([]);
const allCategories = ref<any[]>([]);
const categoryTree = ref<any[]>([]);
const selectedParentCategoryId = ref<number | null>(null);
const selectedSubcategoryId = ref<number | null>(null);

const parentCategories = computed(() => {
  return categoryTree.value.length > 0
    ? categoryTree.value
    : allCategories.value.filter((c: any) => !c.parentId);
});

const selectedParentCategory = computed(() => {
  return parentCategories.value.find((c: any) => c.id === selectedParentCategoryId.value) || null;
});

const availableSubcategories = computed(() => {
  if (!selectedParentCategoryId.value) return [];
  const parentInTree = categoryTree.value.find((c: any) => c.id === selectedParentCategoryId.value);
  if (parentInTree && parentInTree.children && parentInTree.children.length > 0) {
    return parentInTree.children;
  }
  return allCategories.value.filter((c: any) => c.parentId === selectedParentCategoryId.value);
});

const onParentCategoryChange = () => {
  selectedSubcategoryId.value = null;
};

const isLoading = ref(false);
const isTogglingStock = ref<number | null>(null);
const selectedProductIds = ref<number[]>([]);

const pagination = ref({
  total: 0,
  page: 1,
  pageSize: 20,
  totalPages: 1,
});

const filters = ref({
  search: '',
  categoryId: '',
  stockStatus: '',
  status: '',
  prescriptionRequired: '',
  sellOnline: '',
});

// Bulk Stock Modal
const showBulkModal = ref(false);
const bulkTargetStatus = ref('in_stock');
const bulkNote = ref('');
const isSubmittingBulk = ref(false);

// Add / Edit Product Drawer
const showProductDrawer = ref(false);
const editingProductId = ref<number | null>(null);
const originalPrice = ref<number | null>(null);
const isSavingProduct = ref(false);

const productForm = ref({
  sku: '',
  name: '',
  categoryId: null as number | null,
  price: 0,
  stockQuantity: 0,
  lowStockThreshold: 10,
  hsnCode: '',
  gstRate: 0,
  taxInclusive: true,
  usageDescription: '',
  unit: 'pcs',
  packSize: '',
  shelfLifeMonths: 24,
  howToUse: '',
  contraindications: '',
  priceChangeReason: '',
  sellOnline: false,
  imageUrl: '',
  webSlug: '',
  shortDescription: '',
  webDescription: '',
  ingredients: '',
  webHighlightsText: '',
  galleryImages: [] as string[],
  showTestimonials: false,
  testimonialVideos: [] as Array<{ title: string; url: string }>,
});

const isPriceChanged = computed(() => {
  return originalPrice.value !== null && originalPrice.value !== productForm.value.price;
});

const isAllSelected = computed(() => {
  return products.value.length > 0 && selectedProductIds.value.length === products.value.length;
});

const toggleSelectAll = (e: any) => {
  if (e.target.checked) {
    selectedProductIds.value = products.value.map((p) => p.id);
  } else {
    selectedProductIds.value = [];
  }
};

let searchTimer: any = null;
const debounceSearch = () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    pagination.value.page = 1;
    fetchProducts();
  }, 300);
};

const setRxFilter = (val: string) => {
  filters.value.prescriptionRequired = val;
  pagination.value.page = 1;
  fetchProducts();
};

const setOnlineFilter = (val: string) => {
  filters.value.sellOnline = val;
  pagination.value.page = 1;
  fetchProducts();
};

const fetchCategories = async () => {
  try {
    const token = authStore.token || authStore.accessToken || (typeof window !== 'undefined' ? localStorage.getItem('hospital_crm_token') : null);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${apiBase}/product-categories`, {
      headers,
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      allCategories.value = Array.isArray(data)
        ? data
        : (data.categories || data.data || []);
      categoryTree.value = data.tree || allCategories.value.filter((c: any) => !c.parentId);
      categories.value = allCategories.value;
    }
  } catch (err) {
    console.error('Failed to load categories', err);
  }
};

const fetchProducts = async () => {
  isLoading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('page', String(pagination.value.page));
    params.set('pageSize', String(pagination.value.pageSize));

    if (filters.value.search) params.set('search', filters.value.search);
    if (filters.value.categoryId) params.set('categoryId', String(filters.value.categoryId));
    if (filters.value.stockStatus) params.set('stockStatus', filters.value.stockStatus);
    if (filters.value.status) params.set('status', filters.value.status);
    if (filters.value.sellOnline !== '') params.set('sellOnline', filters.value.sellOnline);
    if (filters.value.prescriptionRequired !== '') {
      params.set('prescriptionRequired', filters.value.prescriptionRequired);
    }

    const res = await fetch(`${apiBase}/products?${params.toString()}`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
    });

    if (res.ok) {
      const data = await res.json();
      products.value = data.products || [];
      pagination.value = data.pagination || pagination.value;
      selectedProductIds.value = [];
    }
  } catch (err) {
    console.error('Failed to load products', err);
  } finally {
    isLoading.value = false;
  }
};

const changePage = (page: number) => {
  pagination.value.page = page;
  fetchProducts();
};

const toggleStock = async (product: any) => {
  isTogglingStock.value = product.id;
  const newStatus = product.stockStatus === 'in_stock' ? 'out_of_stock' : 'in_stock';
  try {
    const res = await fetch(`${apiBase}/products/${product.id}/stock`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify({
        stockStatus: newStatus,
        note: `Quick toggle via catalog view`,
      }),
    });
    if (res.ok) {
      product.stockStatus = newStatus;
    }
  } catch (err) {
    console.error('Failed to toggle stock', err);
  } finally {
    isTogglingStock.value = null;
  }
};

const submitBulkStock = async () => {
  if (selectedProductIds.value.length === 0) return;
  isSubmittingBulk.value = true;
  try {
    const res = await fetch(`${apiBase}/products/bulk-stock`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify({
        productIds: selectedProductIds.value,
        stockStatus: bulkTargetStatus.value,
        note: bulkNote.value || undefined,
      }),
    });
    if (res.ok) {
      showBulkModal.value = false;
      bulkNote.value = '';
      fetchProducts();
    }
  } catch (err) {
    console.error('Failed bulk stock update', err);
  } finally {
    isSubmittingBulk.value = false;
  }
};

const openAddDrawer = () => {
  editingProductId.value = null;
  originalPrice.value = null;
  selectedParentCategoryId.value = parentCategories.value[0]?.id || null;
  selectedSubcategoryId.value = null;
  productForm.value = {
    sku: '',
    name: '',
    categoryId: selectedParentCategoryId.value,
    price: 0,
    stockQuantity: 0,
    lowStockThreshold: 10,
    hsnCode: '',
    gstRate: 0,
    taxInclusive: true,
    usageDescription: '',
    unit: 'pcs',
    packSize: '',
    shelfLifeMonths: 24,
    howToUse: '',
    contraindications: '',
    priceChangeReason: '',
    sellOnline: false,
    imageUrl: '',
    webSlug: '',
    shortDescription: '',
    webDescription: '',
    ingredients: '',
    webHighlightsText: '',
    galleryImages: [],
    showTestimonials: false,
    testimonialVideos: [],
  };
  showProductDrawer.value = true;
};

const openEditDrawer = (product: any) => {
  editingProductId.value = product.id;
  originalPrice.value = Number(product.price);

  const currentCat = allCategories.value.find((c: any) => c.id === product.categoryId);
  if (currentCat && currentCat.parentId) {
    selectedParentCategoryId.value = currentCat.parentId;
    selectedSubcategoryId.value = currentCat.id;
  } else {
    selectedParentCategoryId.value = product.categoryId;
    selectedSubcategoryId.value = null;
  }

  productForm.value = {
    sku: product.sku,
    name: product.name,
    categoryId: product.categoryId,
    price: Number(product.price),
    stockQuantity: Number(product.stockQuantity ?? 0),
    lowStockThreshold: Number(product.lowStockThreshold ?? 10),
    hsnCode: product.hsnCode || '',
    gstRate: Number(product.gstRate || 0),
    taxInclusive: product.taxInclusive !== false,
    usageDescription: product.usageDescription || '',
    unit: product.unit || 'pcs',
    packSize: product.packSize || '',
    shelfLifeMonths: product.shelfLifeMonths || 24,
    howToUse: product.howToUse || '',
    contraindications: product.precautions || product.contraindications || '',
    priceChangeReason: '',
    sellOnline: Boolean(product.sellOnline),
    imageUrl: product.imageUrl || '',
    webSlug: product.webSlug || '',
    shortDescription: product.shortDescription || '',
    webDescription: product.webDescription || '',
    ingredients: product.ingredients || '',
    webHighlightsText: Array.isArray(product.webHighlights) ? product.webHighlights.join('\n') : '',
    galleryImages: Array.isArray(product.galleryImages) ? [...product.galleryImages] : [],
    showTestimonials: Boolean(product.showTestimonials),
    testimonialVideos: Array.isArray(product.testimonialVideos)
      ? product.testimonialVideos.map((v: any) => ({ title: v.title || '', url: v.url || '' }))
      : [],
  };
  showProductDrawer.value = true;
};

const saveProduct = async () => {
  const effectiveCategoryId = selectedSubcategoryId.value || selectedParentCategoryId.value;
  if (!effectiveCategoryId) {
    alert('Please select a category');
    return;
  }

  if (!productForm.value.sku?.trim()) {
    alert('Please enter an SKU code');
    return;
  }
  if (!productForm.value.name?.trim()) {
    alert('Please enter a product name');
    return;
  }

  isSavingProduct.value = true;
  try {
    const url = editingProductId.value
      ? `${apiBase}/products/${editingProductId.value}`
      : `${apiBase}/products`;
    const method = editingProductId.value ? 'PATCH' : 'POST';

    const payload: any = {
      sku: productForm.value.sku.trim().toUpperCase(),
      name: productForm.value.name.trim(),
      categoryId: effectiveCategoryId,
      price: Number(productForm.value.price) >= 0 ? Number(productForm.value.price) : 0,
      stockQuantity: Number(productForm.value.stockQuantity) >= 0 ? Math.floor(Number(productForm.value.stockQuantity)) : 0,
      lowStockThreshold: Number(productForm.value.lowStockThreshold) >= 0 ? Math.floor(Number(productForm.value.lowStockThreshold)) : 10,
      hsnCode: productForm.value.hsnCode?.trim() || null,
      gstRate: Number(productForm.value.gstRate) || 0,
      taxInclusive: productForm.value.taxInclusive !== false,
      usageDescription: productForm.value.usageDescription?.trim() || productForm.value.name.trim(),
      unit: productForm.value.unit || 'pcs',
      packSize: productForm.value.packSize?.trim() || null,
      howToUse: productForm.value.howToUse?.trim() || null,
      precautions: productForm.value.contraindications?.trim() || null,
      prescriptionRequired: false,
      approvalConfirmed: true,
      status: 'approved',
      sellOnline: Boolean(productForm.value.sellOnline),
      imageUrl: productForm.value.imageUrl?.trim() || null,
      webSlug: productForm.value.webSlug?.trim() || null,
      shortDescription: productForm.value.shortDescription?.trim() || null,
      webDescription: productForm.value.webDescription?.trim() || null,
      ingredients: productForm.value.ingredients?.trim() || null,
      webHighlights: productForm.value.webHighlightsText
        ? productForm.value.webHighlightsText.split('\n').map((s) => s.trim()).filter(Boolean)
        : [],
      galleryImages: productForm.value.galleryImages.map((s) => s.trim()).filter(Boolean),
      showTestimonials: Boolean(productForm.value.showTestimonials),
      testimonialVideos: productForm.value.testimonialVideos
        .filter((v) => v.url?.trim())
        .map((v) => ({ title: v.title?.trim() || undefined, url: v.url.trim() })),
    };

    if (editingProductId.value && productForm.value.priceChangeReason) {
      payload.priceChangeReason = productForm.value.priceChangeReason;
    }

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      showProductDrawer.value = false;
      fetchProducts();
    } else {
      const err = await res.json().catch(() => ({}));
      let errorMsg = err.error?.message || err.message || (typeof err.error === 'string' ? err.error : 'Failed to save product');
      if (err.error?.details) {
        const details = err.error.details;
        const messages: string[] = [];
        for (const [k, v] of Object.entries(details)) {
          if (k !== '_errors' && typeof v === 'object' && v && (v as any)._errors?.length) {
            messages.push(`${k}: ${(v as any)._errors.join(', ')}`);
          }
        }
        if (messages.length > 0) {
          errorMsg = `${errorMsg}\n\n• ${messages.join('\n• ')}`;
        }
      }
      alert(errorMsg);
    }
  } catch (err) {
    console.error('Save product error', err);
  } finally {
    isSavingProduct.value = false;
  }
};

onMounted(() => {
  fetchCategories();
  fetchProducts();
});
</script>
