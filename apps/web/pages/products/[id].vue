<template>
  <div class="space-y-6 max-w-7xl mx-auto pb-12">
    <!-- Breadcrumb & Back button -->
    <div class="flex items-center justify-between">
      <NuxtLink
        to="/products"
        class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-850 shadow-2xs"
      >
        <span class="text-sm font-semibold">←</span>
        <span>Back to Product Catalog</span>
      </NuxtLink>

      <div v-if="product" class="flex items-center gap-2">
        <span
          :class="[
            'px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider',
            product.status === 'approved'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
              : product.status === 'draft'
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
          ]"
        >
          ● {{ product.status }}
        </span>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="p-16 text-center text-slate-500 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
      <span class="inline-block animate-spin text-3xl mb-3 text-teal-600">⟳</span>
      <p class="text-sm font-semibold">Loading product formulation details...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="loadError" class="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-rose-200 dark:border-rose-800 shadow-sm space-y-3">
      <p class="text-sm font-semibold text-rose-600 dark:text-rose-400">{{ loadError }}</p>
      <button
        type="button"
        @click="fetchProduct"
        class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
      >
        Retry
      </button>
    </div>

    <!-- Main Content when Product is Loaded -->
    <div v-else-if="product" class="space-y-6">
      <!-- 1. Hero Product Card -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs space-y-5">
        <!-- Row 1: Identity on Left, Price & Edit Action on Right -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="flex items-start gap-4">
            <div class="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <UIcon name="i-heroicons-beaker" class="w-7 h-7" />
            </div>
            <div class="space-y-1.5">
              <div class="flex items-center gap-2 flex-wrap">
                <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {{ product.name }}
                </h1>
                <span
                  v-if="product.prescriptionRequired"
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800"
                >
                  <UIcon name="i-heroicons-clipboard-document-check" class="w-3.5 h-3.5" />
                  <span>Prescription Required</span>
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                >
                  <UIcon name="i-heroicons-shield-check" class="w-3.5 h-3.5" />
                  <span>Over-the-Counter (OTC)</span>
                </span>
                <span
                  :class="product.sellOnline ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600'"
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-lg border"
                >
                  <UIcon :name="product.sellOnline ? 'i-heroicons-globe-alt' : 'i-heroicons-building-office-2'" class="w-3.5 h-3.5" />
                  <span>{{ product.sellOnline ? 'Online Store' : 'Clinic / Lead Only' }}</span>
                </span>
              </div>

              <div class="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                <span class="font-mono font-semibold text-slate-700 dark:text-slate-300">SKU: {{ product.sku }}</span>
                <span class="text-slate-300 dark:text-slate-600">•</span>
                <span class="inline-flex items-center gap-1">
                  <UIcon name="i-heroicons-folder" class="w-3.5 h-3.5 text-slate-400" />
                  <span>{{ product.category?.parent ? `${product.category.parent.name} → ${product.category.name}` : (product.category?.name || 'Uncategorized') }}</span>
                </span>
                <template v-if="product.packSize">
                  <span class="text-slate-300 dark:text-slate-600">•</span>
                  <span class="inline-flex items-center gap-1">
                    <UIcon name="i-heroicons-cube" class="w-3.5 h-3.5 text-slate-400" />
                    <span>{{ product.packSize }}</span>
                  </span>
                </template>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-5 flex-wrap shrink-0">
            <div class="text-left lg:text-right">
              <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Listed Retail Price</div>
              <div class="flex items-baseline gap-1 mt-0.5">
                <span class="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                  ₹{{ Number(product.price).toFixed(2) }}
                </span>
                <span class="text-xs text-slate-500">/ {{ product.unit || 'pcs' }}</span>
              </div>
            </div>

            <NuxtLink
              v-if="canEditProduct"
              :to="`/products/edit/${product.id}`"
              class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs shadow-2xs transition inline-flex items-center gap-1.5"
            >
              <UIcon name="i-heroicons-pencil-square" class="w-4 h-4 text-teal-600" />
              <span>Edit Product</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Row 2: Description & Clinical Guidelines on Left, Availability & Stock Controls on Right -->
        <div class="pt-4 border-t border-slate-100 dark:border-slate-700/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs flex-1">
            <div class="space-y-1">
              <span class="font-semibold text-slate-700 dark:text-slate-300">Usage &amp; Indications:</span>
              <p class="text-slate-600 dark:text-slate-400 font-normal leading-relaxed">
                {{ product.usageDescription }}
              </p>
            </div>
            <div v-if="product.howToUse || product.contraindications" class="space-y-2">
              <div v-if="product.howToUse">
                <span class="font-semibold text-slate-700 dark:text-slate-300">Dosage &amp; Timing:</span>
                <p class="text-slate-600 dark:text-slate-400 font-normal">
                  {{ product.howToUse }}
                </p>
              </div>
              <div v-if="product.contraindications">
                <span class="font-semibold text-rose-700 dark:text-rose-400">Contraindications:</span>
                <p class="text-slate-600 dark:text-slate-400 font-normal">
                  {{ product.contraindications }}
                </p>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-3 flex-wrap shrink-0">
            <button
              type="button"
              :disabled="isTogglingStock || !canUpdateStock"
              @click="toggleStock"
              :class="[
                'px-3.5 py-2 rounded-xl font-semibold text-xs transition-colors border inline-flex items-center gap-2 cursor-pointer',
                product.stockStatus === 'in_stock'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800 hover:bg-rose-100'
              ]"
            >
              <span
                :class="[
                  'w-2 h-2 rounded-full',
                  product.stockStatus === 'in_stock' ? 'bg-emerald-500' : 'bg-rose-500'
                ]"
              ></span>
              <span>{{ product.stockStatus === 'in_stock' ? 'In Stock' : 'Out of Stock' }}</span>
              <UIcon v-if="isTogglingStock" name="i-heroicons-arrow-path" class="w-3.5 h-3.5 animate-spin" />
            </button>

            <div class="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900/60 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <span class="text-[11px] font-semibold text-slate-500">Qty:</span>
              <input
                v-model.number="stockQuantityInput"
                type="number"
                min="0"
                :disabled="!canUpdateStock"
                class="w-16 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 text-center"
              />
              <span class="text-xs font-medium text-slate-500">{{ product.unit || 'pcs' }}</span>
              <button
                v-if="canUpdateStock"
                type="button"
                @click="saveStockQuantity"
                :disabled="isSavingStockQty"
                class="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-semibold disabled:opacity-50 cursor-pointer transition-colors"
              >
                {{ isSavingStockQty ? '...' : 'Update' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Curated Relations & Cross-Sell Suggestions Editor -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <div>
            <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <UIcon name="i-heroicons-sparkles" class="w-5 h-5 text-teal-600" />
              <span>Curated Product Relations &amp; Cross-Sell</span>
            </h3>
            <p class="text-xs text-slate-400 mt-0.5">
              These relations feed the 4-tier recommendation engine during telecaller product calls.
            </p>
          </div>

          <button
            v-if="canManageRelations"
            type="button"
            @click="openAddRelationModal"
            class="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs transition-all shadow-2xs flex items-center gap-1.5"
          >
            <span>+</span>
            <span>Add Related Product</span>
          </button>
        </div>

        <!-- Relations List Grouped -->
        <div v-if="relations.length === 0" class="py-8 text-center text-slate-400 text-xs">
          No curated relations configured yet for this product. Click "Add Related Product" to connect cross-sells, upsells, or substitutes.
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            v-for="rel in relations"
            :key="rel.id"
            class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-850/50 flex items-start justify-between gap-3"
          >
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider',
                    rel.relationType === 'cross_sell'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                      : rel.relationType === 'upsell'
                      ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                      : rel.relationType === 'substitute'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  ]"
                >
                  {{ formatRelationType(rel.relationType) }}
                </span>
                <span class="font-semibold text-xs text-slate-900 dark:text-white">
                  {{ rel.relatedProduct?.name || rel.toProduct?.name }}
                </span>
              </div>

              <div class="text-[11px] text-slate-500 font-mono">
                SKU: {{ (rel.relatedProduct || rel.toProduct)?.sku }} • ₹{{ Number((rel.relatedProduct || rel.toProduct)?.price || 0).toFixed(2) }}
              </div>

              <p v-if="rel.talkingPoint || rel.talkingPoints" class="text-xs text-slate-600 dark:text-slate-400 italic mt-1 bg-white dark:bg-slate-800 p-2 rounded-xl border border-slate-100 dark:border-slate-700">
                💬 Pitch: "{{ rel.talkingPoint || rel.talkingPoints }}"
              </p>
            </div>

            <button
              v-if="canManageRelations"
              type="button"
              @click="deleteRelation(rel.id)"
              class="text-slate-400 hover:text-rose-600 p-1 rounded-lg transition-colors"
              title="Remove Relation"
            >
              <UIcon name="i-heroicons-trash" class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <!-- 2b. Stock Batches & Suppliers -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <UIcon name="i-heroicons-squares-2x2" class="w-4 h-4 text-teal-600" />
              <span>Stock Batches &amp; Suppliers</span>
              <span v-if="product.medicineCompany" class="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                Company: {{ product.medicineCompany }}
              </span>
            </h3>
            <p class="text-[11px] text-slate-400 mt-0.5">FEFO (earliest expiry first) batch inventory. Total stock is synced from active batches.</p>
          </div>
          <button
            type="button"
            @click="openBatchModal"
            class="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-2xs cursor-pointer"
          >
            + Add Stock Batch
          </button>
        </div>

        <div v-if="batches.length === 0" class="text-xs text-slate-400 py-4 text-center">
          No stock batches recorded yet. Add a batch above or record a Purchase Entry.
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-100 dark:border-slate-700 text-[10px] text-slate-400 uppercase">
                <th class="py-2 pr-3">Supplier</th>
                <th class="py-2 pr-3">Batch No</th>
                <th class="py-2 pr-3">Mfg Date</th>
                <th class="py-2 pr-3">Expiry Date</th>
                <th class="py-2 pr-3 text-right">Price</th>
                <th class="py-2 text-right">Qty</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-700/40">
              <tr v-for="b in batches" :key="b.id">
                <td class="py-2 pr-3">
                  <div class="font-semibold text-slate-800 dark:text-slate-200">{{ b.supplier?.name || '—' }}</div>
                  <div v-if="b.supplier?.phone" class="text-[10px] text-slate-400">{{ b.supplier.phone }}</div>
                </td>
                <td class="py-2 pr-3 font-mono text-slate-700 dark:text-slate-300">{{ b.batchNo || '—' }}</td>
                <td class="py-2 pr-3 text-slate-500">{{ b.manufactureDate ? formatDate(b.manufactureDate) : '—' }}</td>
                <td class="py-2 pr-3">
                  <span v-if="b.expiryDate" :class="isExpired(b.expiryDate) ? 'text-rose-600 font-semibold' : 'text-slate-600 dark:text-slate-300'">
                    {{ formatDate(b.expiryDate) }}
                  </span>
                  <span v-else class="text-slate-400">—</span>
                </td>
                <td class="py-2 pr-3 text-right font-semibold">₹{{ Number(b.price).toFixed(2) }}</td>
                <td class="py-2 text-right font-semibold text-teal-700 dark:text-teal-300">{{ b.stockQuantity }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 3. Price History & Stock History Tabs -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Price History -->
        <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs space-y-3">
          <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UIcon name="i-heroicons-currency-rupee" class="w-4 h-4 text-teal-600" />
            <span>Price Audit History</span>
          </h3>

          <div v-if="priceHistory.length === 0" class="text-xs text-slate-400 py-4 text-center">
            No price revisions recorded since product creation.
          </div>

          <div v-else class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-slate-100 dark:border-slate-700 text-[10px] text-slate-400 uppercase">
                  <th class="py-2">Old Price</th>
                  <th class="py-2">New Price</th>
                  <th class="py-2">Reason</th>
                  <th class="py-2">Updated By</th>
                  <th class="py-2">Date</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-700/40">
                <tr v-for="ph in priceHistory" :key="ph.id">
                  <td class="py-2 text-slate-500">₹{{ Number(ph.oldPrice).toFixed(2) }}</td>
                  <td class="py-2 font-semibold text-slate-900 dark:text-white">₹{{ Number(ph.newPrice).toFixed(2) }}</td>
                  <td class="py-2 text-slate-600 dark:text-slate-400">{{ ph.reason || 'Routine revision' }}</td>
                  <td class="py-2 text-slate-500 text-[11px]">{{ ph.changedBy?.name || 'Staff' }}</td>
                  <td class="py-2 text-[11px] text-slate-400">{{ formatDate(ph.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Stock History -->
        <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs space-y-3">
          <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UIcon name="i-heroicons-archive-box" class="w-4 h-4 text-teal-600" />
            <span>Stock Status History</span>
          </h3>

          <div v-if="stockHistory.length === 0" class="text-xs text-slate-400 py-4 text-center">
            No stock status changes logged yet.
          </div>

          <div v-else class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-slate-100 dark:border-slate-700 text-[10px] text-slate-400 uppercase">
                  <th class="py-2">Status</th>
                  <th class="py-2">Note</th>
                  <th class="py-2">Updated By</th>
                  <th class="py-2">Date</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-700/40">
                <tr v-for="sh in stockHistory" :key="sh.id">
                  <td class="py-2">
                    <span
                      :class="[
                        'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                        sh.status === 'in_stock'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      ]"
                    >
                      {{ sh.status === 'in_stock' ? 'In Stock' : 'Out of Stock' }}
                    </span>
                  </td>
                  <td class="py-2 text-slate-600 dark:text-slate-400">{{ sh.note || '-' }}</td>
                  <td class="py-2 text-slate-500 text-[11px]">{{ sh.changedBy?.name || 'Staff' }}</td>
                  <td class="py-2 text-[11px] text-slate-400">{{ formatDate(sh.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Relation Modal -->
    <div
      v-if="showRelationModal"
      class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
          <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">
            Add Related Product
          </h3>
          <button
            type="button"
            class="text-slate-400 hover:text-slate-600 p-1"
            @click="showRelationModal = false"
          >
            ✕
          </button>
        </div>

        <!-- Target Product Select -->
        <div class="space-y-1">
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Target Product *</label>
          <select
            v-model="relationForm.toProductId"
            class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            <option :value="null" disabled>Select target formulation</option>
            <option v-for="p in availableTargetProducts" :key="p.id" :value="p.id">
              {{ p.name }} (SKU: {{ p.sku }}) - ₹{{ Number(p.price).toFixed(2) }}
            </option>
          </select>
        </div>

        <!-- Relation Type -->
        <div class="space-y-1">
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Relation Type *</label>
          <select
            v-model="relationForm.relationType"
            class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            <option value="cross_sell">Cross-Sell (Complementary remedy)</option>
            <option value="upsell">Upsell (Premium or higher-concentration formulation)</option>
            <option value="frequently_together">Frequently Together (Standard bundle)</option>
            <option value="substitute">Substitute (Alternative when out of stock)</option>
          </select>
        </div>

        <!-- Talking Points / Pitch Script -->
        <div class="space-y-1">
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Caller Pitch / Talking Points</label>
          <textarea
            v-model="relationForm.talkingPoints"
            rows="2"
            placeholder="e.g., 'Pairs with this oil to reduce joint stiffness 40% faster'"
            class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-xs font-normal"
          ></textarea>
        </div>

        <!-- Mirror Checkbox -->
        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div class="space-y-0.5">
            <span class="text-xs font-semibold text-slate-800 dark:text-slate-200 block">Bidirectional Mirroring</span>
            <span class="text-[11px] text-slate-500 block">Automatically create reverse relation on the target product</span>
          </div>
          <input
            v-model="relationForm.mirror"
            type="checkbox"
            class="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 border-slate-300"
          />
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center justify-end space-x-2 pt-2">
          <button
            type="button"
            class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            @click="showRelationModal = false"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="!relationForm.toProductId || isSubmittingRelation"
            @click="submitRelation"
            class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-md shadow-teal-500/20 disabled:opacity-50 transition-all flex items-center gap-1.5"
          >
            <span v-if="isSubmittingRelation" class="animate-spin text-xs">⟳</span>
            <span>Add Relation</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Edit Product Modal -->
    <div
      v-if="showEditModal"
      class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <h3 class="font-semibold text-slate-900 dark:text-white text-base">Edit Product Details &amp; Price</h3>
          <button type="button" @click="showEditModal = false" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Product Name *</label>
            <input v-model="editForm.name" type="text" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">SKU *</label>
            <input v-model="editForm.sku" type="text" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-mono uppercase" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Price (₹) *</label>
            <input v-model.number="editForm.price" type="number" step="0.01" min="0" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Price Change Reason (optional)</label>
            <input v-model="editForm.priceChangeReason" type="text" placeholder="e.g. MRP revision" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Stock Quantity</label>
            <input v-model.number="editForm.stockQuantity" type="number" min="0" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Low Stock Threshold</label>
            <input v-model.number="editForm.lowStockThreshold" type="number" min="0" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">HSN Code</label>
            <input v-model="editForm.hsnCode" type="text" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">GST Rate (%)</label>
            <select v-model.number="editForm.gstRate" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              <option :value="0">0% (Exempt)</option>
              <option :value="5">5%</option>
              <option :value="12">12%</option>
              <option :value="18">18%</option>
              <option :value="28">28%</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Medicine Company</label>
            <input v-model="editForm.medicineCompany" type="text" placeholder="e.g. AVN, SKM, HIMALAYA" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Pack Size</label>
            <input v-model="editForm.packSize" type="text" placeholder="e.g. 200ml / 60 caps" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200" />
          </div>
        </div>

        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Usage &amp; Indications *</label>
            <textarea v-model="editForm.usageDescription" rows="2" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"></textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">How to Use / Dosage</label>
              <textarea v-model="editForm.howToUse" rows="2" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"></textarea>
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Contraindications</label>
              <textarea v-model="editForm.contraindications" rows="2" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"></textarea>
            </div>
          </div>
          <label class="inline-flex items-center gap-2 cursor-pointer">
            <input v-model="editForm.prescriptionRequired" type="checkbox" class="rounded text-teal-600" />
            <span class="font-semibold text-slate-700 dark:text-slate-300">Prescription Required (Rx)</span>
          </label>

          <!-- Online Storefront Section -->
          <div class="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 space-y-3">
            <div class="flex items-center justify-between">
              <span class="font-bold text-slate-800 dark:text-slate-200">Sell Online (Website Storefront)</span>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input v-model="editForm.sellOnline" type="checkbox" class="rounded text-teal-600" />
                <span class="font-semibold" :class="editForm.sellOnline ? 'text-teal-600' : 'text-slate-500'">
                  {{ editForm.sellOnline ? 'Online Enabled' : 'Clinic / Lead Only' }}
                </span>
              </label>
            </div>

            <div v-if="editForm.sellOnline" class="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Primary Image URL</label>
                  <input v-model="editForm.imageUrl" type="url" placeholder="https://..." class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Website URL Slug</label>
                  <input v-model="editForm.webSlug" type="text" placeholder="auto-generated-slug" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono" />
                </div>
              </div>
              <div>
                <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Short Website Tagline</label>
                <input v-model="editForm.shortDescription" type="text" maxlength="160" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
              </div>
              <div>
                <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Website Description</label>
                <textarea v-model="editForm.webDescription" rows="3" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"></textarea>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Key Ingredients</label>
                  <textarea v-model="editForm.ingredients" rows="2" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"></textarea>
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Key Highlights (one per line)</label>
                  <textarea v-model="editForm.webHighlightsText" rows="2" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"></textarea>
                </div>
              </div>
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <label class="font-semibold text-slate-700 dark:text-slate-300">Gallery Images</label>
                  <button type="button" @click="editForm.galleryImages.push('')" class="text-teal-600 font-semibold hover:underline">+ Add Image</button>
                </div>
                <div v-for="(img, idx) in editForm.galleryImages" :key="idx" class="flex gap-2">
                  <input v-model="editForm.galleryImages[idx]" type="url" placeholder="https://..." class="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
                  <button type="button" @click="editForm.galleryImages.splice(idx, 1)" class="text-rose-500 font-bold px-2">×</button>
                </div>
              </div>
              <div class="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                <div class="flex items-center justify-between">
                  <label class="inline-flex items-center gap-2 cursor-pointer">
                    <input v-model="editForm.showTestimonials" type="checkbox" class="rounded text-teal-600" />
                    <span class="font-semibold text-slate-700 dark:text-slate-300">Showcase Testimonial Videos</span>
                  </label>
                  <button v-if="editForm.showTestimonials" type="button" @click="editForm.testimonialVideos.push({ title: '', url: '' })" class="text-teal-600 font-semibold hover:underline">+ Add Video</button>
                </div>
                <div v-if="editForm.showTestimonials" class="space-y-1.5">
                  <div v-for="(vid, idx) in editForm.testimonialVideos" :key="idx" class="grid grid-cols-12 gap-2">
                    <input v-model="vid.title" type="text" placeholder="Title" class="col-span-5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
                    <input v-model="vid.url" type="url" placeholder="Video URL" class="col-span-6 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
                    <button type="button" @click="editForm.testimonialVideos.splice(idx, 1)" class="col-span-1 text-rose-500 font-bold">×</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <p v-if="editError" class="text-xs font-semibold text-rose-600">{{ editError }}</p>

        <div class="flex justify-end gap-3 pt-2">
          <button type="button" @click="showEditModal = false" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700">
            Cancel
          </button>
          <button
            type="button"
            :disabled="isSavingEdit"
            @click="submitEditProduct"
            class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-md shadow-teal-500/20 disabled:opacity-50 transition-all"
          >
            {{ isSavingEdit ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Add Stock Batch Modal -->
    <div v-if="showBatchModal" class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4 text-xs">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">Add Stock Batch</h3>
          <button type="button" @click="showBatchModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
        </div>

        <form @submit.prevent="submitAddBatch" class="space-y-3">
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Supplier</label>
            <select v-model="batchForm.supplierId" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <option value="">Select existing supplier (or type new below)</option>
              <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
            <input
              v-if="!batchForm.supplierId"
              v-model="batchForm.supplierName"
              placeholder="Or type new supplier name..."
              class="mt-1.5 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Batch No</label>
              <input v-model="batchForm.batchNo" placeholder="e.g. AS-101" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Quantity *</label>
              <input v-model.number="batchForm.stockQuantity" type="number" min="1" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Manufacture Date</label>
              <input v-model="batchForm.manufactureDate" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Expiry Date</label>
              <input v-model="batchForm.expiryDate" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Selling Price (₹)</label>
            <input v-model.number="batchForm.price" type="number" min="0" step="0.01" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
          </div>
          <p v-if="batchError" class="text-rose-600 font-semibold">{{ batchError }}</p>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" @click="showBatchModal = false" class="px-4 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer">Cancel</button>
            <button type="submit" :disabled="savingBatch" class="px-4 py-2 rounded-xl bg-teal-600 text-white font-semibold cursor-pointer disabled:opacity-50">
              {{ savingBatch ? 'Saving...' : 'Add Batch' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '../../stores/auth';

const route = useRoute();
const authStore = useAuthStore();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase || 'http://localhost:4000/api/v1';

const productId = computed(() => Number(route.params.id));

const canUpdateStock = computed(() => authStore.hasPermission('product.stock_update'));
const canManageRelations = computed(() => authStore.hasPermission('product_relation.manage'));
const canEditProduct = computed(() => authStore.hasPermission('product.edit'));

const product = ref<any>(null);
const relations = ref<any[]>([]);
const priceHistory = ref<any[]>([]);
const stockHistory = ref<any[]>([]);
const batches = ref<any[]>([]);
const suppliers = ref<any[]>([]);
const showBatchModal = ref(false);
const savingBatch = ref(false);
const batchError = ref('');
const batchForm = ref({
  supplierId: '' as any,
  supplierName: '',
  batchNo: '',
  manufactureDate: '',
  expiryDate: '',
  price: 0,
  stockQuantity: 0,
  notes: '',
});
const allProducts = ref<any[]>([]);
const isLoading = ref(true);
const loadError = ref<string | null>(null);
const isTogglingStock = ref(false);
const stockQuantityInput = ref<number>(0);
const isSavingStockQty = ref(false);

const showEditModal = ref(false);
const isSavingEdit = ref(false);
const editError = ref('');
const editForm = ref({
  name: '',
  sku: '',
  medicineCompany: '',
  price: 0,
  priceChangeReason: '',
  stockQuantity: 0,
  lowStockThreshold: 10,
  hsnCode: '',
  gstRate: 0,
  packSize: '',
  usageDescription: '',
  howToUse: '',
  contraindications: '',
  prescriptionRequired: false,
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

// Modal state
const showRelationModal = ref(false);
const isSubmittingRelation = ref(false);
const relationForm = ref({
  toProductId: null as number | null,
  relationType: 'cross_sell',
  talkingPoints: '',
  mirror: true,
});

const availableTargetProducts = computed(() => {
  return allProducts.value.filter((p) => p.id !== productId.value);
});

const formatRelationType = (type: string) => {
  switch (type) {
    case 'cross_sell': return 'Cross-Sell';
    case 'upsell': return 'Upsell';
    case 'substitute': return 'Substitute';
    case 'frequently_together': return 'Frequently Together';
    default: return type;
  }
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const fetchProduct = async () => {
  isLoading.value = true;
  loadError.value = null;
  try {
    const token = authStore.token || authStore.accessToken;
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(`${apiBase}/products/${productId.value}`, {
      headers,
      credentials: 'include',
    });
    if (res.ok) {
      product.value = await res.json();
      stockQuantityInput.value = Number(product.value.stockQuantity ?? 0);
      relations.value = product.value.relationsFrom || [];
      priceHistory.value = product.value.priceHistory || [];
      stockHistory.value = product.value.stockHistory || [];
      batches.value = product.value.batches || [];
    } else {
      const errBody = await res.json().catch(() => ({}));
      loadError.value = errBody?.error?.message || `Failed to load product (${res.status})`;
    }
  } catch (err: any) {
    console.error('Failed to load product details', err);
    loadError.value = err?.message || 'Failed to load product details';
  } finally {
    isLoading.value = false;
  }
};

const fetchAllProducts = async () => {
  try {
    const res = await fetch(`${apiBase}/products?pageSize=1000`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
    });
    if (res.ok) {
      const data = await res.json();
      allProducts.value = data.products || [];
    }
  } catch (err) {
    console.error('Failed to load products list', err);
  }
};

const toggleStock = async () => {
  if (!product.value) return;
  isTogglingStock.value = true;
  const newStatus = product.value.stockStatus === 'in_stock' ? 'out_of_stock' : 'in_stock';
  try {
    const res = await fetch(`${apiBase}/products/${product.value.id}/stock`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify({
        stockStatus: newStatus,
        note: `Manual stock toggle on detail page`,
      }),
    });
    if (res.ok) {
      product.value.stockStatus = newStatus;
      // Refresh stock history
      fetchProduct();
    }
  } catch (err) {
    console.error('Failed stock toggle', err);
  } finally {
    isTogglingStock.value = false;
  }
};

const saveStockQuantity = async () => {
  if (!product.value) return;
  isSavingStockQty.value = true;
  try {
    const token = authStore.token || authStore.accessToken;
    const res = await fetch(`${apiBase}/products/${product.value.id}/stock`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: 'include',
      body: JSON.stringify({
        stockQuantity: Math.max(0, Math.floor(Number(stockQuantityInput.value) || 0)),
        note: 'Manual stock quantity update',
      }),
    });
    if (res.ok) {
      await fetchProduct();
    }
  } catch (err) {
    console.error('Failed to update stock quantity', err);
  } finally {
    isSavingStockQty.value = false;
  }
};

const openAddRelationModal = () => {
  relationForm.value = {
    toProductId: null,
    relationType: 'cross_sell',
    talkingPoints: '',
    mirror: true,
  };
  showRelationModal.value = true;
};

const submitRelation = async () => {
  if (!relationForm.value.toProductId) return;
  isSubmittingRelation.value = true;
  try {
    const payload = {
      relatedProductId: relationForm.value.toProductId,
      toProductId: relationForm.value.toProductId,
      relationType: relationForm.value.relationType,
      talkingPoint: relationForm.value.talkingPoints?.trim() || undefined,
      talkingPoints: relationForm.value.talkingPoints?.trim() || undefined,
      mirror: relationForm.value.mirror,
    };

    const res = await fetch(`${apiBase}/products/${productId.value}/relations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      showRelationModal.value = false;
      fetchProduct();
    } else {
      const err = await res.json();
      let errorMsg = err.error?.message || 'Failed to add relation';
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
    console.error('Relation error', err);
  } finally {
    isSubmittingRelation.value = false;
  }
};

const deleteRelation = async (relationId: number) => {
  if (!confirm('Are you sure you want to remove this relation?')) return;
  try {
    const res = await fetch(`${apiBase}/product-relations/${relationId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authStore.token}` },
    });
    if (res.ok) {
      fetchProduct();
    }
  } catch (err) {
    console.error('Delete relation error', err);
  }
};

const openEditModal = () => {
  if (!product.value) return;
  editError.value = '';
  editForm.value = {
    name: product.value.name || '',
    sku: product.value.sku || '',
    medicineCompany: product.value.medicineCompany || '',
    price: Number(product.value.price || 0),
    priceChangeReason: '',
    stockQuantity: Number(product.value.stockQuantity ?? 0),
    lowStockThreshold: Number(product.value.lowStockThreshold ?? 10),
    hsnCode: product.value.hsnCode || '',
    gstRate: Number(product.value.gstRate || 0),
    packSize: product.value.packSize || '',
    usageDescription: product.value.usageDescription || '',
    howToUse: product.value.howToUse || '',
    contraindications: product.value.precautions || product.value.contraindications || '',
    prescriptionRequired: Boolean(product.value.prescriptionRequired),
    sellOnline: Boolean(product.value.sellOnline),
    imageUrl: product.value.imageUrl || '',
    webSlug: product.value.webSlug || '',
    shortDescription: product.value.shortDescription || '',
    webDescription: product.value.webDescription || '',
    ingredients: product.value.ingredients || '',
    webHighlightsText: Array.isArray(product.value.webHighlights) ? product.value.webHighlights.join('\n') : '',
    galleryImages: Array.isArray(product.value.galleryImages) ? [...product.value.galleryImages] : [],
    showTestimonials: Boolean(product.value.showTestimonials),
    testimonialVideos: Array.isArray(product.value.testimonialVideos)
      ? product.value.testimonialVideos.map((v: any) => ({ title: v.title || '', url: v.url || '' }))
      : [],
  };
  showEditModal.value = true;
};

const isExpired = (d: string) => new Date(d).getTime() < Date.now();

const openBatchModal = async () => {
  batchError.value = '';
  batchForm.value = {
    supplierId: '',
    supplierName: '',
    batchNo: '',
    manufactureDate: '',
    expiryDate: '',
    price: Number(product.value?.price || 0),
    stockQuantity: 10,
    notes: '',
  };
  if (suppliers.value.length === 0) {
    const token = authStore.token || authStore.accessToken;
    const res = await fetch(`${apiBase}/suppliers`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (res.ok) suppliers.value = await res.json();
  }
  showBatchModal.value = true;
};

const submitAddBatch = async () => {
  savingBatch.value = true;
  batchError.value = '';
  try {
    const token = authStore.token || authStore.accessToken;
    const res = await fetch(`${apiBase}/products/${productId.value}/batches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: 'include',
      body: JSON.stringify({
        ...batchForm.value,
        supplierId: batchForm.value.supplierId || null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      batchError.value = data?.error?.message || data?.message || 'Failed to add stock batch';
      return;
    }
    showBatchModal.value = false;
    await fetchProduct();
  } finally {
    savingBatch.value = false;
  }
};

const submitEditProduct = async () => {
  editError.value = '';
  if (!editForm.value.name.trim() || !editForm.value.sku.trim()) {
    editError.value = 'Name and SKU are required';
    return;
  }
  isSavingEdit.value = true;
  try {
    const token = authStore.token || authStore.accessToken;
    const res = await fetch(`${apiBase}/products/${productId.value}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: 'include',
      body: JSON.stringify({
        ...editForm.value,
        precautions: editForm.value.contraindications?.trim() || null,
        imageUrl: editForm.value.imageUrl?.trim() || null,
        webSlug: editForm.value.webSlug?.trim() || null,
        shortDescription: editForm.value.shortDescription?.trim() || null,
        webDescription: editForm.value.webDescription?.trim() || null,
        ingredients: editForm.value.ingredients?.trim() || null,
        webHighlights: editForm.value.webHighlightsText
          ? editForm.value.webHighlightsText.split('\n').map((s) => s.trim()).filter(Boolean)
          : [],
        galleryImages: editForm.value.galleryImages.map((s) => s.trim()).filter(Boolean),
        testimonialVideos: editForm.value.testimonialVideos
          .filter((v) => v.url?.trim())
          .map((v) => ({ title: v.title?.trim() || undefined, url: v.url.trim() })),
        priceChangeReason: editForm.value.priceChangeReason?.trim() || undefined,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      editError.value = err?.error?.message || 'Failed to update product';
      return;
    }
    showEditModal.value = false;
    await fetchProduct();
  } catch (err: any) {
    editError.value = err?.message || 'Failed to update product';
  } finally {
    isSavingEdit.value = false;
  }
};

onMounted(() => {
  fetchProduct();
  fetchAllProducts();
});
</script>
