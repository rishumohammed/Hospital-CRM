<template>
  <div class="space-y-6 max-w-6xl mx-auto pb-16">
    <!-- Top Header & Back Link -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/products"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors"
        >
          <span>←</span>
          <span>Back to Products</span>
        </NuxtLink>
        <div>
          <h1 class="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {{ isEditMode ? 'Edit Product' : 'Add New Product' }}
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            {{ isEditMode ? 'Update formulation details, pricing, images, and testimonial videos.' : 'Register a new proprietary or classical formulation with media and clinical details.' }}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <NuxtLink
          to="/products"
          class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
        >
          Cancel
        </NuxtLink>
        <UButton
          type="button"
          @click="submitForm"
          :loading="submitting"
          color="teal"
          class="min-h-[42px] px-5"
        >
          {{ isEditMode ? 'Save Changes' : 'Create Product' }}
        </UButton>
      </div>
    </div>

    <!-- Loading state in Edit Mode -->
    <div v-if="loadingInitial" class="py-16 flex justify-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700">
      <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 text-teal-600 animate-spin" />
    </div>

    <form v-else @submit.prevent="submitForm" class="space-y-6">
      <div v-if="formError" class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
        {{ formError }}
      </div>

      <!-- 1. Core Identity, Category & Pricing -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-5">
        <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-700 pb-3">
          1. Core Details, Pricing &amp; Inventory
        </h2>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">SKU Code *</label>
            <input
              v-model="form.sku"
              type="text"
              required
              :disabled="isEditMode"
              placeholder="e.g. MED-OIL-01"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono uppercase disabled:opacity-60 min-h-[42px]"
            />
            <span v-if="isEditMode" class="text-[11px] text-slate-400 mt-0.5 block">SKU cannot be changed once created</span>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Product Name *</label>
            <input
              v-model="form.name"
              type="text"
              required
              placeholder="e.g. Ksheerabala Thailam 101"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Category *</label>
            <select
              v-model="selectedParentCatId"
              @change="onParentCatChange"
              required
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            >
              <option value="" disabled>Select category</option>
              <option v-for="cat in rootCategories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Subcategory</label>
            <select
              v-model="selectedSubCatId"
              :disabled="!subCategories.length"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px] disabled:opacity-60"
            >
              <option value="">None (Direct)</option>
              <option v-for="sub in subCategories" :key="sub.id" :value="sub.id">{{ sub.name }}</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Price (₹) *</label>
            <input
              v-model.number="form.price"
              type="number"
              step="0.01"
              min="0"
              required
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono min-h-[42px]"
            />
          </div>
        </div>

        <div v-if="isEditMode && isPriceChanged" class="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-1.5">
          <label class="block text-xs font-semibold text-amber-800 dark:text-amber-300">Price Change Reason (optional audit note)</label>
          <input
            v-model="form.priceChangeReason"
            type="text"
            placeholder="e.g. Updated MRP per new batch..."
            class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-700 text-xs"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Stock Quantity</label>
            <input
              v-model.number="form.stockQuantity"
              type="number"
              min="0"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono min-h-[42px]"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Low Stock Alert</label>
            <input
              v-model.number="form.lowStockThreshold"
              type="number"
              min="0"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono min-h-[42px]"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">HSN Code</label>
            <input
              v-model="form.hsnCode"
              type="text"
              placeholder="e.g. 30049011"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono min-h-[42px]"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">GST Rate (%)</label>
            <select
              v-model.number="form.gstRate"
              class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            >
              <option :value="0">0% (Exempt)</option>
              <option :value="5">5%</option>
              <option :value="12">12%</option>
              <option :value="18">18%</option>
              <option :value="28">28%</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Tax Mode</label>
            <select
              v-model="form.taxInclusive"
              class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            >
              <option :value="true">GST Inclusive (MRP)</option>
              <option :value="false">GST Exclusive</option>
            </select>
          </div>
        </div>
      </div>

      <!-- 2. Clinical & Formulation Details -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-5">
        <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-700 pb-3">
          2. Clinical &amp; Formulation Details
        </h2>

        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Unit *</label>
            <select
              v-model="form.unit"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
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
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Pack Size</label>
            <input
              v-model="form.packSize"
              type="text"
              placeholder="e.g. 200 ml Bottle / 60 Tablets"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm min-h-[42px]"
            />
          </div>
          <div class="flex items-end pb-2">
            <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input v-model="form.prescriptionRequired" type="checkbox" class="w-4 h-4 rounded text-teal-600" />
              <span>Prescription Required</span>
            </label>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Short Summary (max 160 chars)</label>
          <input
            v-model="form.shortDescription"
            type="text"
            maxlength="160"
            placeholder="One-line summary for product cards..."
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Clinical Usage Description *</label>
          <textarea
            v-model="form.usageDescription"
            rows="3"
            required
            placeholder="Indications, key active botanicals, and primary health benefits..."
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
          ></textarea>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">How to Use / Dosage</label>
            <textarea
              v-model="form.howToUse"
              rows="2"
              placeholder="Application or dosage instructions..."
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Key Ingredients</label>
            <textarea
              v-model="form.ingredients"
              rows="2"
              placeholder="Active herbs / botanical composition..."
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Precautions / Contraindications</label>
            <textarea
              v-model="form.precautions"
              rows="2"
              placeholder="Warnings or contraindications..."
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Internal Staff Note</label>
            <textarea
              v-model="form.internalNote"
              rows="2"
              placeholder="Internal notes for telecallers / doctors..."
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            ></textarea>
          </div>
        </div>
      </div>

      <!-- 3. Online Storefront Settings & Product Images -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm space-y-5">
        <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">
            3. Online Storefront Settings
          </h2>
          <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input v-model="form.sellOnline" type="checkbox" class="w-4 h-4 rounded text-teal-600" />
            <span>Sell Online (Storefront)</span>
          </label>
        </div>

        <div v-if="form.sellOnline" class="space-y-6">
          <div class="space-y-4">
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Web URL Slug</label>
              <input
                v-model="form.webSlug"
                type="text"
                placeholder="e.g. ksheerabala-thailam-101"
                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-500 mb-1">Storefront Description</label>
              <textarea
                v-model="form.webDescription"
                rows="3"
                placeholder="Customer-facing product description..."
                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              ></textarea>
            </div>
          </div>

          <!-- Product Images -->
          <div class="pt-4 border-t border-slate-100 dark:border-slate-700 space-y-5">
            <div>
              <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100">Product Images</h3>
              <p class="text-xs text-slate-500">Upload images directly or paste image URLs.</p>
            </div>

            <!-- Primary Image -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              <div class="lg:col-span-2 space-y-3">
                <label class="block text-xs font-semibold uppercase text-slate-500">Primary Product Image</label>
                <div class="flex flex-wrap items-center gap-2">
                  <label class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-semibold cursor-pointer transition-colors">
                    <UIcon name="i-heroicons-arrow-up-tray" class="w-4 h-4" />
                    <span>{{ uploadingPrimary ? 'Uploading...' : 'Upload Primary Image' }}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      class="hidden"
                      :disabled="uploadingPrimary"
                      @change="handlePrimaryImageUpload"
                    />
                  </label>

                  <button
                    v-if="form.imageUrl"
                    type="button"
                    @click="form.imageUrl = ''"
                    class="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    Remove
                  </button>
                </div>

                <input
                  v-model="form.imageUrl"
                  type="text"
                  placeholder="Or paste image URL (https://... or /api/v1/products/images/...)"
                  class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
              </div>

              <!-- Primary Image Preview Box -->
              <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center min-h-[160px]">
                <img
                  v-if="form.imageUrl"
                  :src="resolveMediaUrl(form.imageUrl)"
                  alt="Primary product preview"
                  class="max-h-40 rounded-xl object-contain"
                />
                <div v-else class="text-center text-xs text-slate-400 space-y-1">
                  <UIcon name="i-heroicons-photo" class="w-8 h-8 mx-auto opacity-50" />
                  <p>Primary image preview</p>
                </div>
              </div>
            </div>

            <!-- Gallery Images -->
            <div class="pt-4 border-t border-slate-100 dark:border-slate-700 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label class="block text-xs font-semibold uppercase text-slate-500">Gallery Images ({{ form.galleryImages.length }})</label>
                <label class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer">
                  <UIcon name="i-heroicons-plus" class="w-4 h-4" />
                  <span>{{ uploadingGallery ? 'Uploading...' : 'Upload Gallery Images' }}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    class="hidden"
                    :disabled="uploadingGallery"
                    @change="handleGalleryUpload"
                  />
                </label>
              </div>

              <div class="flex gap-2">
                <input
                  v-model="newGalleryUrl"
                  type="text"
                  placeholder="Or paste gallery image URL and click Add..."
                  class="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
                <UButton type="button" @click="addGalleryUrl" color="gray" variant="soft" size="sm">Add URL</UButton>
              </div>

              <div v-if="form.galleryImages.length > 0" class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 pt-2">
                <div
                  v-for="(img, idx) in form.galleryImages"
                  :key="idx"
                  class="relative group rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 flex flex-col items-center gap-1.5"
                >
                  <img :src="resolveMediaUrl(img)" alt="Gallery preview" class="h-24 w-full object-cover rounded-xl" />
                  <div class="flex items-center justify-between w-full text-[11px]">
                    <button
                      type="button"
                      @click="form.imageUrl = img"
                      class="text-teal-600 hover:underline font-semibold"
                    >
                      Set Primary
                    </button>
                    <button
                      type="button"
                      @click="form.galleryImages.splice(idx, 1)"
                      class="text-rose-600 hover:underline font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Testimonial Videos -->
          <div class="pt-4 border-t border-slate-100 dark:border-slate-700 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100">Testimonial Videos</h3>
                <p class="text-xs text-slate-500">Add YouTube video links and preview the embedded player immediately.</p>
              </div>
              <UButton type="button" @click="addTestimonialVideo" color="teal" variant="soft" size="sm" icon="i-heroicons-plus">
                Add YouTube Video
              </UButton>
            </div>

            <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input v-model="form.showTestimonials" type="checkbox" class="w-4 h-4 rounded text-teal-600" />
              <span>Show testimonial videos on storefront / product view</span>
            </label>

            <div v-if="form.testimonialVideos.length === 0" class="text-xs text-slate-400 italic">
              No testimonial videos added yet. Click "Add YouTube Video" to attach one.
            </div>

            <div v-else class="space-y-4">
              <div
                v-for="(vid, idx) in form.testimonialVideos"
                :key="idx"
                class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start"
              >
                <div class="space-y-3">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">Video #{{ idx + 1 }}</span>
                    <button
                      type="button"
                      @click="form.testimonialVideos.splice(idx, 1)"
                      class="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold uppercase text-slate-500 mb-1">Video Title</label>
                    <input
                      v-model="vid.title"
                      type="text"
                      maxlength="150"
                      placeholder="e.g. Patient Recovery Story - Knee Pain"
                      class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold uppercase text-slate-500 mb-1">YouTube Link *</label>
                    <input
                      v-model="vid.url"
                      type="url"
                      placeholder="https://www.youtube.com/watch?v=..."
                      class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                    />
                  </div>
                </div>

                <!-- Live YouTube Embed Preview -->
                <div class="rounded-xl overflow-hidden bg-slate-900 aspect-video flex items-center justify-center border border-slate-200 dark:border-slate-700">
                  <iframe
                    v-if="extractYoutubeId(vid.url)"
                    :src="`https://www.youtube.com/embed/${extractYoutubeId(vid.url)}`"
                    class="w-full h-full"
                    frameborder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen
                  ></iframe>
                  <div v-else class="text-xs text-slate-400 p-4 text-center">
                    Paste a valid YouTube link (`youtube.com/watch?v=...`, `youtu.be/...`, or `youtube.com/shorts/...`) to preview video.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sticky Bottom Bar -->
      <div class="flex justify-end gap-3 pt-2">
        <NuxtLink
          to="/products"
          class="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          Cancel
        </NuxtLink>
        <UButton type="submit" :loading="submitting" color="teal" class="min-h-[44px] px-6">
          {{ isEditMode ? 'Save Changes' : 'Create Product' }}
        </UButton>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '~/stores/auth';

const props = defineProps<{
  productId?: number | null;
}>();

const router = useRouter();
const authStore = useAuthStore();
const config = useRuntimeConfig();

const isEditMode = computed(() => Boolean(props.productId));
const loadingInitial = ref(false);
const submitting = ref(false);
const formError = ref('');

const uploadingPrimary = ref(false);
const uploadingGallery = ref(false);
const newGalleryUrl = ref('');

const categories = ref<any[]>([]);
const selectedParentCatId = ref<number | ''>('');
const selectedSubCatId = ref<number | ''>('');
const originalPrice = ref<number | null>(null);

const form = ref({
  sku: '',
  name: '',
  price: 0,
  priceChangeReason: '',
  stockQuantity: 0,
  lowStockThreshold: 10,
  hsnCode: '',
  gstRate: 0,
  taxInclusive: true,
  usageDescription: '',
  shortDescription: '',
  unit: 'pcs',
  packSize: '',
  howToUse: '',
  ingredients: '',
  precautions: '',
  prescriptionRequired: false,
  internalNote: '',
  imageUrl: '',
  galleryImages: [] as string[],
  testimonialVideos: [] as Array<{ title: string; url: string }>,
  showTestimonials: false,
  sellOnline: false,
  webSlug: '',
  webDescription: '',
});

const isPriceChanged = computed(() =>
  originalPrice.value !== null && Number(form.value.price) !== Number(originalPrice.value)
);

const rootCategories = computed(() =>
  categories.value.filter((c) => !c.parentId)
);

const subCategories = computed(() => {
  if (!selectedParentCatId.value) return [];
  return categories.value.filter((c) => c.parentId === Number(selectedParentCatId.value));
});

function onParentCatChange() {
  selectedSubCatId.value = '';
}

function resolveMediaUrl(url: string): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  // Relative API path like /api/v1/products/images/xxx.jpg
  try {
    const apiUrl = new URL(config.public.apiBase);
    return `${apiUrl.origin}${url.startsWith('/') ? '' : '/'}${url}`;
  } catch {
    return url;
  }
}

function extractYoutubeId(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m && m[1]) return m[1];
  }
  return null;
}

async function uploadImageFile(file: File): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await $fetch<{ url: string }>(`${config.public.apiBase}/products/upload-image`, {
    method: 'POST',
    headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
    credentials: 'include',
    body: fd,
  });
  return res.url;
}

async function handlePrimaryImageUpload(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploadingPrimary.value = true;
  formError.value = '';
  try {
    form.value.imageUrl = await uploadImageFile(file);
  } catch (err: any) {
    formError.value = err?.data?.error?.message || 'Failed to upload primary image';
  } finally {
    uploadingPrimary.value = false;
    input.value = '';
  }
}

async function handleGalleryUpload(e: Event) {
  const input = e.target as HTMLInputElement;
  const files = input.files ? Array.from(input.files) : [];
  if (!files.length) return;
  uploadingGallery.value = true;
  formError.value = '';
  try {
    for (const f of files) {
      const url = await uploadImageFile(f);
      form.value.galleryImages.push(url);
    }
  } catch (err: any) {
    formError.value = err?.data?.error?.message || 'Failed to upload gallery image';
  } finally {
    uploadingGallery.value = false;
    input.value = '';
  }
}

function addGalleryUrl() {
  const u = newGalleryUrl.value.trim();
  if (!u) return;
  form.value.galleryImages.push(u);
  newGalleryUrl.value = '';
}

function addTestimonialVideo() {
  form.value.testimonialVideos.push({ title: '', url: '' });
}

async function loadCategories() {
  const res = await $fetch<any>(`${config.public.apiBase}/product-categories`, {
    headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
    credentials: 'include',
  });
  categories.value = Array.isArray(res) ? res : res.categories || res.data || [];
}

async function loadProduct(id: number) {
  const p = await $fetch<any>(`${config.public.apiBase}/products/${id}`, {
    headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
    credentials: 'include',
  });

  originalPrice.value = Number(p.price);
  form.value = {
    sku: p.sku || '',
    name: p.name || '',
    price: Number(p.price || 0),
    priceChangeReason: '',
    stockQuantity: Number(p.stockQuantity ?? 0),
    lowStockThreshold: Number(p.lowStockThreshold ?? 10),
    hsnCode: p.hsnCode || '',
    gstRate: Number(p.gstRate ?? 0),
    taxInclusive: p.taxInclusive ?? true,
    usageDescription: p.usageDescription || '',
    shortDescription: p.shortDescription || '',
    unit: p.unit || 'pcs',
    packSize: p.packSize || '',
    howToUse: p.howToUse || '',
    ingredients: p.ingredients || '',
    precautions: p.precautions || '',
    prescriptionRequired: Boolean(p.prescriptionRequired),
    internalNote: p.internalNote || '',
    imageUrl: p.imageUrl || '',
    galleryImages: Array.isArray(p.galleryImages) ? [...p.galleryImages] : [],
    testimonialVideos: Array.isArray(p.testimonialVideos)
      ? p.testimonialVideos.map((v: any) => ({ title: v.title || '', url: v.url || '' }))
      : [],
    showTestimonials: Boolean(p.showTestimonials),
    sellOnline: Boolean(p.sellOnline),
    webSlug: p.webSlug || '',
    webDescription: p.webDescription || '',
  };

  if (p.category?.parentId) {
    selectedParentCatId.value = p.category.parentId;
    selectedSubCatId.value = p.categoryId;
  } else if (p.categoryId) {
    selectedParentCatId.value = p.categoryId;
    selectedSubCatId.value = '';
  }
}

async function submitForm() {
  const finalCategoryId = selectedSubCatId.value || selectedParentCatId.value;
  if (!finalCategoryId) {
    formError.value = 'Please select a category.';
    return;
  }

  submitting.value = true;
  formError.value = '';
  try {
    const cleanVideos = form.value.testimonialVideos
      .filter((v) => v.url && v.url.trim())
      .map((v) => ({ title: v.title?.trim() || undefined, url: v.url.trim() }));

    const payload: any = {
      sku: form.value.sku.trim(),
      name: form.value.name.trim(),
      categoryId: Number(finalCategoryId),
      price: Number(form.value.price),
      stockQuantity: Number(form.value.stockQuantity || 0),
      lowStockThreshold: Number(form.value.lowStockThreshold || 0),
      hsnCode: form.value.hsnCode.trim() || null,
      gstRate: Number(form.value.gstRate || 0),
      taxInclusive: form.value.taxInclusive,
      usageDescription: form.value.usageDescription.trim(),
      shortDescription: form.value.shortDescription.trim() || null,
      unit: form.value.unit || 'pcs',
      packSize: form.value.packSize.trim() || null,
      howToUse: form.value.howToUse.trim() || null,
      ingredients: form.value.ingredients.trim() || null,
      precautions: form.value.precautions.trim() || null,
      prescriptionRequired: form.value.prescriptionRequired,
      internalNote: form.value.internalNote.trim() || null,
      imageUrl: form.value.imageUrl.trim() || null,
      galleryImages: form.value.galleryImages,
      testimonialVideos: cleanVideos,
      showTestimonials: form.value.showTestimonials,
      sellOnline: form.value.sellOnline,
      webSlug: form.value.webSlug.trim() || null,
      webDescription: form.value.webDescription.trim() || null,
    };

    if (isEditMode.value && form.value.priceChangeReason.trim()) {
      payload.priceChangeReason = form.value.priceChangeReason.trim();
    }

    if (isEditMode.value && props.productId) {
      await $fetch(`${config.public.apiBase}/products/${props.productId}`, {
        method: 'PATCH',
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
        body: payload,
      });
    } else {
      await $fetch(`${config.public.apiBase}/products`, {
        method: 'POST',
        headers: authStore.token ? { authorization: `Bearer ${authStore.token}` } : {},
        credentials: 'include',
        body: payload,
      });
    }

    await router.push('/products');
  } catch (err: any) {
    formError.value = err?.data?.error?.message || 'Failed to save product';
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  loadingInitial.value = isEditMode.value;
  try {
    await loadCategories();
    if (isEditMode.value && props.productId) {
      await loadProduct(props.productId);
    }
  } catch (err: any) {
    formError.value = err?.data?.error?.message || 'Failed to load product data';
  } finally {
    loadingInitial.value = false;
  }
});
</script>

