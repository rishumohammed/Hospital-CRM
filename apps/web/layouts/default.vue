<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex font-sans antialiased">
    <!-- Mobile Drawer Backdrop -->
    <div
      v-if="isMobileMenuOpen"
      class="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden transition-opacity"
      @click="isMobileMenuOpen = false"
    />

    <!-- Side Navigation Sidebar -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-50 flex flex-col bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transition-all duration-300 ease-in-out shadow-lg lg:shadow-none print:hidden',
        // Desktop sizing
        isCollapsed ? 'lg:w-20' : 'lg:w-56',
        // Mobile visibility
        isMobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
      ]"
    >
      <!-- Sidebar Brand / Header -->
      <div class="h-16 flex items-center justify-between px-3.5 border-b border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
        <NuxtLink to="/" class="flex items-center overflow-hidden focus:outline-none py-1" @click="isMobileMenuOpen = false">
          <img
            src="/logo.webp"
            alt="Samad's Elements"
            :class="[
              'object-contain transition-all duration-200',
              isCollapsed && !isMobileMenuOpen ? 'h-8 max-w-[44px]' : 'h-9 max-w-[140px]'
            ]"
          />
        </NuxtLink>

        <!-- Mobile Close Button -->
        <button
          type="button"
          class="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          @click="isMobileMenuOpen = false"
        >
          <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
        </button>

        <!-- Desktop Collapse Toggle -->
        <button
          type="button"
          class="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          :title="isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
          @click="isCollapsed = !isCollapsed"
        >
          <UIcon :name="isCollapsed ? 'i-heroicons-chevron-double-right' : 'i-heroicons-chevron-double-left'" class="w-4 h-4" />
        </button>
      </div>

      <!-- Navigation Links Groups -->
      <nav class="flex-1 overflow-y-auto px-2.5 py-3 space-y-5 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700">
        <!-- Standalone Dashboard Link -->
        <div>
          <NuxtLink
            to="/"
            :title="isCollapsed && !isMobileMenuOpen ? t('nav.my_work') : undefined"
            :class="[
              'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all group',
              isActive('/')
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60'
            ]"
            @click="isMobileMenuOpen = false"
          >
            <UIcon
              name="i-heroicons-squares-2x2"
              :class="[
                'w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110',
                isActive('/') ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400'
              ]"
            />
            <span v-show="!isCollapsed || isMobileMenuOpen" class="truncate">{{ t('nav.my_work') }}</span>
          </NuxtLink>
        </div>

        <!-- Group 1: CRM -->
        <div v-if="coreNavItems.length > 0">
          <div
            v-if="!isCollapsed || isMobileMenuOpen"
            class="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
          >
            CRM
          </div>
          <div class="space-y-1">
            <NuxtLink
              v-for="item in coreNavItems"
              :key="item.to"
              :to="item.to"
              :title="isCollapsed && !isMobileMenuOpen ? item.label : undefined"
              :class="[
                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all group',
                isActive(item.to)
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60'
              ]"
              @click="isMobileMenuOpen = false"
            >
              <UIcon
                :name="item.icon"
                :class="[
                  'w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110',
                  isActive(item.to) ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400'
                ]"
              />
              <span v-show="!isCollapsed || isMobileMenuOpen" class="truncate">{{ item.label }}</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Group 2: Specialized Desks -->
        <div v-if="deskNavItems.length > 0">
          <div
            v-if="!isCollapsed || isMobileMenuOpen"
            class="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
          >
            Clinical
          </div>
          <div class="space-y-1">
            <NuxtLink
              v-for="item in deskNavItems"
              :key="item.to"
              :to="item.to"
              :title="isCollapsed && !isMobileMenuOpen ? item.label : undefined"
              :class="[
                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all group',
                isActive(item.to)
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60'
              ]"
              @click="isMobileMenuOpen = false"
            >
              <UIcon
                :name="item.icon"
                :class="[
                  'w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110',
                  isActive(item.to) ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400'
                ]"
              />
              <span v-show="!isCollapsed || isMobileMenuOpen" class="truncate">{{ item.label }}</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Group 3: Lab & Pharmacy (Separate Section) -->
        <div v-if="labPharmacyNavItems.length > 0">
          <div
            v-if="!isCollapsed || isMobileMenuOpen"
            class="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
          >
            Lab, Pharmacy &amp; Therapy
          </div>
          <div class="space-y-1">
            <NuxtLink
              v-for="item in labPharmacyNavItems"
              :key="item.to"
              :to="item.to"
              :title="isCollapsed && !isMobileMenuOpen ? item.label : undefined"
              :class="[
                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all group',
                isActive(item.to)
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60'
              ]"
              @click="isMobileMenuOpen = false"
            >
              <UIcon
                :name="item.icon"
                :class="[
                  'w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110',
                  isActive(item.to) ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400'
                ]"
              />
              <span v-show="!isCollapsed || isMobileMenuOpen" class="truncate">{{ item.label }}</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Group 4: Product Fulfillment -->
        <div v-if="fulfillmentNavItems.length > 0">
          <div
            v-if="!isCollapsed || isMobileMenuOpen"
            class="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
          >
            Product Fulfillment
          </div>
          <div class="space-y-1">
            <NuxtLink
              v-for="item in fulfillmentNavItems"
              :key="item.to"
              :to="item.to"
              :title="isCollapsed && !isMobileMenuOpen ? item.label : undefined"
              :class="[
                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all group',
                isActive(item.to)
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60'
              ]"
              @click="isMobileMenuOpen = false"
            >
              <UIcon
                :name="item.icon"
                :class="[
                  'w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110',
                  isActive(item.to) ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400'
                ]"
              />
              <span v-show="!isCollapsed || isMobileMenuOpen" class="truncate">{{ item.label }}</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Group 5: Products & Catalog -->
        <div v-if="productNavItems.length > 0">
          <div
            v-if="!isCollapsed || isMobileMenuOpen"
            class="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
          >
            Products &amp; Catalog
          </div>
          <div class="space-y-1">
            <NuxtLink
              v-for="item in productNavItems"
              :key="item.to"
              :to="item.to"
              :title="isCollapsed && !isMobileMenuOpen ? item.label : undefined"
              :class="[
                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all group',
                isActive(item.to)
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60'
              ]"
              @click="isMobileMenuOpen = false"
            >
              <UIcon
                :name="item.icon"
                :class="[
                  'w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110',
                  isActive(item.to) ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400'
                ]"
              />
              <span v-show="!isCollapsed || isMobileMenuOpen" class="truncate">{{ item.label }}</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Group: Accounts & Purchase -->
        <div v-if="financeNavItems.length > 0">
          <div
            v-if="!isCollapsed || isMobileMenuOpen"
            class="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
          >
            Accounts &amp; Purchase
          </div>
          <div class="space-y-1">
            <NuxtLink
              v-for="item in financeNavItems"
              :key="item.to"
              :to="item.to"
              :title="isCollapsed && !isMobileMenuOpen ? item.label : undefined"
              :class="[
                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all group',
                isActive(item.to)
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60'
              ]"
              @click="isMobileMenuOpen = false"
            >
              <UIcon
                :name="item.icon"
                :class="[
                  'w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110',
                  isActive(item.to) ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400'
                ]"
              />
              <span v-show="!isCollapsed || isMobileMenuOpen" class="truncate">{{ item.label }}</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Group 4: Analytics & Content -->
        <div v-if="managementNavItems.length > 0">
          <div
            v-if="!isCollapsed || isMobileMenuOpen"
            class="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
          >
            Management
          </div>
          <div class="space-y-1">
            <NuxtLink
              v-for="item in managementNavItems"
              :key="item.to"
              :to="item.to"
              :title="isCollapsed && !isMobileMenuOpen ? item.label : undefined"
              :class="[
                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all group',
                isActive(item.to)
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700/60'
              ]"
              @click="isMobileMenuOpen = false"
            >
              <UIcon
                :name="item.icon"
                :class="[
                  'w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110',
                  isActive(item.to) ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400'
                ]"
              />
              <span v-show="!isCollapsed || isMobileMenuOpen" class="truncate">{{ item.label }}</span>
            </NuxtLink>
          </div>
        </div>
      </nav>

      <!-- Sidebar Footer (Compact collapse indicator) -->
      <div class="p-3 border-t border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between">
        <span v-show="!isCollapsed || isMobileMenuOpen" class="text-[11px] font-medium text-slate-400 dark:text-slate-500 truncate">
          v1.0 • CRM
        </span>
        <button
          type="button"
          class="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors ml-auto"
          :title="isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
          @click="isCollapsed = !isCollapsed"
        >
          <UIcon :name="isCollapsed ? 'i-heroicons-chevron-double-right' : 'i-heroicons-chevron-double-left'" class="w-4 h-4" />
        </button>
      </div>
    </aside>

    <!-- Main App Column -->
    <div
      :class="[
        'flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out print:pl-0',
        isCollapsed ? 'lg:pl-20' : 'lg:pl-56'
      ]"
    >
      <!-- Top Action Bar -->
      <header class="sticky top-0 z-30 h-16 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-4 sm:px-6 lg:px-8 print:hidden">
        <!-- Left: Mobile Menu Toggle -->
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            @click="isMobileMenuOpen = true"
          >
            <UIcon name="i-heroicons-bars-3" class="w-6 h-6" />
          </button>
        </div>

        <!-- Right: Notifications, User Profile & Admin & Logout Dropdown -->
        <div class="flex items-center gap-2 sm:gap-3 ml-auto">

          <!-- Notification Bell & Dropdown Popover -->
          <div v-if="authStore.user" class="relative">
            <button
              type="button"
              class="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
              @click="isNotifOpen = !isNotifOpen; isProfileMenuOpen = false"
            >
              <UIcon name="i-heroicons-bell" class="w-5 h-5" />
              <span
                v-if="unreadNotifCount > 0"
                class="absolute top-1 right-1 px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-rose-600 text-white shadow-sm animate-pulse"
              >
                {{ unreadNotifCount > 9 ? '9+' : unreadNotifCount }}
              </span>
            </button>

            <!-- Popover Menu -->
            <div
              v-if="isNotifOpen"
              class="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            >
              <div class="p-3 border-b border-slate-100 dark:border-slate-700/60 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
                <span class="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Notifications ({{ unreadNotifCount }} unread)
                </span>
                <button
                  v-if="unreadNotifCount > 0"
                  type="button"
                  class="text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                  @click="markAllRead"
                >
                  Mark all read
                </button>
              </div>

              <div class="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/40">
                <div v-if="notifications.length === 0" class="p-6 text-center text-xs text-slate-400">
                  No notifications
                </div>
                <div
                  v-for="notif in notifications"
                  :key="notif.id"
                  :class="[
                    'p-3 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/40',
                    !notif.readAt ? 'bg-teal-50/30 dark:bg-teal-950/20' : ''
                  ]"
                >
                  <div class="flex items-start justify-between gap-2">
                    <NuxtLink
                      :to="notif.link || '#'"
                      class="font-semibold text-slate-900 dark:text-slate-100 hover:text-teal-600"
                      @click="isNotifOpen = false; markRead(notif.id)"
                    >
                      {{ notif.title }}
                    </NuxtLink>
                    <button
                      v-if="!notif.readAt"
                      type="button"
                      class="text-[10px] text-teal-600 font-semibold"
                      @click="markRead(notif.id)"
                    >
                      ✓
                    </button>
                  </div>
                  <p class="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                    {{ notif.body }}
                  </p>
                  <p class="text-[9px] text-slate-400 mt-1">
                    {{ new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- User Profile & Admin & Logout Dropdown -->
          <div v-if="authStore.user" class="relative">
            <button
              type="button"
              class="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/80 transition-all text-left focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              @click="isProfileMenuOpen = !isProfileMenuOpen; isNotifOpen = false"
            >
              <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-teal-700 to-emerald-600 text-white flex items-center justify-center font-semibold text-xs shadow-xs flex-shrink-0">
                {{ userInitials }}
              </div>
              <div class="hidden sm:flex flex-col min-w-0 pr-1">
                <span class="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate leading-tight">
                  {{ authStore.user.name }}
                </span>
                <span class="text-[10px] text-teal-600 dark:text-teal-400 font-semibold truncate uppercase leading-none">
                  {{ userRoleName }}
                </span>
              </div>
              <UIcon name="i-heroicons-chevron-down" class="w-3.5 h-3.5 text-slate-400" />
            </button>

            <!-- Profile Floating Dropdown Menu -->
            <div
              v-if="isProfileMenuOpen"
              class="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 z-50 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700/60 animate-in fade-in zoom-in-95 duration-150"
            >
              <!-- User Info Card -->
              <div class="p-3.5 bg-slate-50/70 dark:bg-slate-900/50">
                <p class="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {{ authStore.user.name }}
                </p>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {{ authStore.user.email }}
                </p>
                <div class="mt-2 flex items-center gap-1.5 flex-wrap">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                    {{ userRoleName }}
                  </span>
                  <span v-if="authStore.user.center" class="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 truncate">
                    {{ authStore.user.center.name || authStore.user.center.code }}
                  </span>
                </div>
              </div>

              <!-- Menu Link: Settings -->
              <div v-if="canAccessAdmin" class="p-1.5 space-y-0.5">
                <NuxtLink
                  to="/admin"
                  class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/80 transition-colors group"
                  @click="isProfileMenuOpen = false"
                >
                  <UIcon name="i-heroicons-cog-6-tooth" class="w-4 h-4 text-slate-400 group-hover:text-teal-600 transition-colors" />
                  <span>Settings</span>
                </NuxtLink>
              </div>

              <!-- Menu Action: Logout -->
              <div class="p-1.5">
                <button
                  type="button"
                  class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  @click="isProfileMenuOpen = false; authStore.logout()"
                >
                  <UIcon name="i-heroicons-arrow-right-on-rectangle" class="w-4 h-4" />
                  <span>{{ t('nav.logout') }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Login Link if not logged in -->
          <NuxtLink
            v-else
            to="/login"
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300 hover:bg-teal-100 transition-colors"
          >
            <UIcon name="i-heroicons-arrow-right-on-rectangle" class="w-4 h-4" />
            <span>{{ t('nav.login') }}</span>
          </NuxtLink>
        </div>
      </header>

      <!-- Main Content Page Body -->
      <main class="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        <slot />
      </main>
    </div>

    <CheckInCelebrationOverlay
      :items="celebrationItems"
      @dismiss="dismissCelebrations"
      @open-item="openCelebrationItem"
    />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import CheckInCelebrationOverlay, { type CelebrationItem } from '../components/CheckInCelebrationOverlay.vue';
import { useAuthStore } from '../stores/auth';

const { t } = useI18n();
const authStore = useAuthStore();
const route = useRoute();
const config = useRuntimeConfig();
const apiBase = config.public.apiBase || 'http://localhost:4000/api/v1';

// Sidebar & Menus State
const isCollapsed = ref(false);
const isMobileMenuOpen = ref(false);
const isProfileMenuOpen = ref(false);

// Close open menus on route change
watch(
  () => route.path,
  () => {
    isMobileMenuOpen.value = false;
    isProfileMenuOpen.value = false;
    isNotifOpen.value = false;
  }
);

// User Role Code Helper
const userRoleCode = computed(() => {
  if (!authStore.user) return '';
  if (typeof authStore.user.role === 'object' && authStore.user.role?.code) {
    return authStore.user.role.code;
  }
  return (authStore.user as any).roleCode || String(authStore.user.role || '');
});

// Navigation Groups Filtered Strictly by Permissions & Teams
const coreNavItems = computed(() => {
  const items: { to: string; label: string; icon: string }[] = [];

  if (authStore.hasPermission('lead.view') || authStore.hasPermission('product_lead.view')) {
    items.push({ to: '/leads', label: t('nav.leads'), icon: 'i-heroicons-user-group' });
  }

  if (authStore.hasPermission('task.view')) {
    items.push({ to: '/follow-ups', label: t('nav.dues_followup') || 'Follow-up', icon: 'i-heroicons-clock' });
  }

  if (authStore.hasPermission('camp.view') || authStore.hasPermission('camp.manage') || authStore.hasPermission('lead.view') || authStore.hasPermission('task.view')) {
    items.push({ to: '/camps', label: 'Camp', icon: 'i-heroicons-megaphone' });
  }

  if (authStore.hasPermission('visit.view') || authStore.hasPermission('visit.mark')) {
    const label = t('nav.reception');
    items.push({ to: '/reception', label: label === 'nav.reception' ? 'Reception' : label, icon: 'i-heroicons-clipboard-document-check' });
  }

  if (authStore.hasPermission('patient.view') || authStore.hasPermission('case.view') || authStore.hasPermission('lead.view') || authStore.hasPermission('visit.view')) {
    items.push({ to: '/patients', label: t('nav.patients') || 'Patients', icon: 'i-heroicons-user-circle' });
  }

  return items;
});

const deskNavItems = computed(() => {
  const items: { to: string; label: string; icon: string }[] = [];
  const teams = authStore.user?.teamCodes || [];

  if (authStore.hasPermission('case.view') || authStore.hasPermission('opd.view')) {
    const label = t('nav.consultation');
    items.push({ to: '/consultation', label: label === 'nav.consultation' ? 'Consultation' : label, icon: 'i-heroicons-heart' });
  }

  if (authStore.hasPermission('online_consult_orders.view')) {
    items.push({ to: '/online-orders', label: 'Online Consultation', icon: 'i-heroicons-video-camera' });
  }

  if (authStore.hasPermission('case.view')) {
    items.push({ to: '/cases', label: t('nav.cases') || 'Cases', icon: 'i-heroicons-briefcase' });
  }

  if (authStore.hasPermission('ipd.view') || (authStore.hasPermission('case.view') && teams.includes('admission'))) {
    items.push({ to: '/admission', label: t('nav.admission_desk'), icon: 'i-heroicons-building-office-2' });
  }

  if (
    authStore.hasPermission('pathway.opd_therapy.view') ||
    authStore.hasPermission('opd.view') ||
    (authStore.hasPermission('case.view') && teams.includes('treatment_followup'))
  ) {
    const label = t('nav.periodic_treatment');
    items.push({ to: '/periodic-treatment', label: label === 'nav.periodic_treatment' ? 'Periodic Treatment' : label, icon: 'i-heroicons-calendar-days' });
  }

  if (authStore.hasPermission('aftercare.view') || (authStore.hasPermission('case.view') && teams.includes('aftercare'))) {
    items.push({ to: '/aftercare', label: t('nav.aftercare_desk'), icon: 'i-heroicons-heart' });
  }

  return items;
});

const labPharmacyNavItems = computed(() => {
  const items: { to: string; label: string; icon: string }[] = [];
  const teams = authStore.user?.teamCodes || [];

  if (authStore.hasPermission('lab.view') || authStore.hasPermission('lab.manage') || teams.includes('labs')) {
    items.push({ to: '/labs', label: t('nav.labs'), icon: 'i-heroicons-beaker' });
  }

  if (authStore.hasPermission('pharmacy.view') || authStore.hasPermission('pharmacy.dispense') || teams.includes('pharmacy')) {
    items.push({ to: '/pharmacy', label: t('nav.pharmacy'), icon: 'i-heroicons-building-storefront' });
  }

  if (authStore.hasPermission('therapy.view') || authStore.hasPermission('therapy.manage')) {
    items.push({ to: '/therapy', label: 'Therapy', icon: 'i-heroicons-sparkles' });
  }
  if (authStore.hasPermission('physio.view') || authStore.hasPermission('physio.manage') || authStore.hasPermission('therapy.view') || authStore.hasPermission('therapy.manage')) {
    items.push({ to: '/physiotherapy', label: 'Physiotherapy', icon: 'i-heroicons-bolt' });
  }

  return items;
});

const fulfillmentNavItems = computed(() => {
  const items: { to: string; label: string; icon: string }[] = [];
  const teams = authStore.user?.teamCodes || [];

  if (
    authStore.hasPermission('order.view') ||
    authStore.hasPermission('order.create') ||
    authStore.hasPermission('order.fulfill') ||
    teams.includes('product_fulfillment')
  ) {
    items.push({ to: '/orders', label: t('nav.orders'), icon: 'i-heroicons-shopping-bag' });
  }

  return items;
});

const productNavItems = computed(() => {
  const items: { to: string; label: string; icon: string }[] = [];

  if (authStore.hasPermission('product.view')) {
    items.push({ to: '/products', label: t('nav.products'), icon: 'i-heroicons-archive-box' });
  }
  if (authStore.hasPermission('customer.view')) {
    items.push({ to: '/customers', label: t('nav.customers'), icon: 'i-heroicons-user-group' });
  }

  return items;
});

const financeNavItems = computed(() => {
  const items: { to: string; label: string; icon: string }[] = [];

  if (authStore.hasPermission('accounts.view') || authStore.hasPermission('accounts.manage')) {
    items.push({ to: '/accounts', label: 'Accounts', icon: 'i-heroicons-banknotes' });
  }
  if (authStore.hasPermission('expense.view') || authStore.hasPermission('expense.manage') || authStore.hasPermission('accounts.view') || authStore.hasPermission('accounts.manage')) {
    items.push({ to: '/expenses', label: 'Expenses', icon: 'i-heroicons-receipt-percent' });
    items.push({ to: '/vendors', label: 'Vendors', icon: 'i-heroicons-building-storefront' });
  }
  if (authStore.hasPermission('invoice.view') || authStore.hasPermission('invoice.create')) {
    items.push({ to: '/invoices', label: 'Invoices', icon: 'i-heroicons-document-text' });
  }
  if (
    authStore.hasPermission('supplier.view') ||
    authStore.hasPermission('supplier.manage') ||
    authStore.hasPermission('lab_supplier.view') ||
    authStore.hasPermission('lab_supplier.manage')
  ) {
    items.push({ to: '/suppliers', label: 'Suppliers', icon: 'i-heroicons-truck' });
  }
  if (
    authStore.hasPermission('purchase.view') ||
    authStore.hasPermission('purchase.create') ||
    authStore.hasPermission('purchase.manage') ||
    authStore.hasPermission('lab_purchase.view') ||
    authStore.hasPermission('lab_purchase.create') ||
    authStore.hasPermission('lab_purchase.manage')
  ) {
    items.push({ to: '/purchases', label: 'Purchases', icon: 'i-heroicons-shopping-bag' });
  }

  return items;
});

const canAccessAdmin = computed(() => {
  return (
    authStore.hasPermission('settings.manage') ||
    authStore.hasPermission('user.manage') ||
    authStore.hasPermission('role.manage') ||
    authStore.hasPermission('therapist.manage') ||
    authStore.hasPermission('doctor.manage') ||
    authStore.hasPermission('branch.manage') ||
    authStore.hasPermission('room.manage') ||
    authStore.hasPermission('pipeline.manage') ||
    authStore.hasPermission('picklist.manage') ||
    authStore.hasPermission('therapy_catalog.manage') ||
    authStore.hasPermission('package.manage') ||
    authStore.hasPermission('lab_catalog.manage') ||
    authStore.hasPermission('courier.manage') ||
    authStore.hasPermission('expense_header.manage') ||
    authStore.hasPermission('backup.view') ||
    authStore.hasPermission('backup.manage') ||
    authStore.hasPermission('audit.view')
  );
});

const managementNavItems = computed(() => {
  const items: { to: string; label: string; icon: string }[] = [];

  if (
    authStore.hasPermission('report.view') ||
    authStore.hasPermission('finance_report.view') ||
    authStore.hasPermission('product_report.view') ||
    authStore.hasPermission('followup.report') ||
    authStore.hasPermission('order.view')
  ) {
    items.push({ to: '/reports', label: t('nav.reports'), icon: 'i-heroicons-chart-bar' });
  }

  if (canAccessAdmin.value) {
    items.push({ to: '/admin', label: t('nav.settings') || 'Settings', icon: 'i-heroicons-cog-6-tooth' });
  }
  return items;
});

// Active route helper
const isActive = (path: string) => {
  if (path === '/') return route.path === '/';
  if (path === '/admin') return route.path === '/admin';
  if (path === '/products' && (route.path.startsWith('/products/purchases') || route.path.startsWith('/products/suppliers'))) {
    return false;
  }
  if (path === '/labs' && route.path.startsWith('/labs/purchases')) {
    return false;
  }
  if ((route.path.startsWith('/cases/') || route.path.startsWith('/leads/')) && typeof route.query.from === 'string') {
    const fromMap: Record<string, string> = {
      reception: '/reception',
      consultation: '/consultation',
      admission: '/admission',
      'periodic-treatment': '/periodic-treatment',
      aftercare: '/aftercare',
      doctor: '/doctor',
      labs: '/labs',
      patients: '/patients',
    };
    const sourceNav = fromMap[route.query.from];
    if (sourceNav) {
      return path === sourceNav;
    }
  }
  return route.path === path || route.path.startsWith(`${path}/`);
};

// User Initials
const userInitials = computed(() => {
  const name = authStore.user?.name || '';
  if (!name) return 'U';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
});

// User Role Display Name
const userRoleName = computed(() => {
  if (!authStore.user) return 'Staff';
  const u = authStore.user;
  const role: any = u.role;
  if (typeof role === 'object' && role) return role.name || role.code || 'Staff';
  if (typeof role === 'string' && role) return role;
  if (u.roleName) return u.roleName;
  if (u.roleCode) {
    const code = u.roleCode;
    const roleMap: Record<string, string> = {
      owner: 'Managing Director',
      admin: 'IT Administrator',
      center_head: 'Branch Manager',
      doctor: 'Treating Doctor',
      online_consultation_doctor: 'Online Consultation Doctor',
      telecaller: 'Telecaller',
      telecaller_manager: 'Patient Experience Lead',
      support_telecaller: 'Support Telecaller',
      admission_specialist: 'Admission Specialist',
      aftercare_executive: 'After Care Executive',
      treatment_followup_executive: 'Treatment Follow-up Executive',
      product_manager: 'Product Manager',
      product_sales_executive: 'Product Sales Executive',
      front_office: 'Front Office / Reception',
      pharmacy_store: 'Pharmacy Store',
      product_fulfillment: 'Product Fulfillment',
      report_viewer: 'Dashboard & Reports Only',
      auditor: 'Managing Director (Read-Only)',
    };
    return roleMap[code] || code.replace(/_/g, ' ');
  }
  return 'Staff';
});

// Notifications & Check-In Celebrations
const router = useRouter();
const isNotifOpen = ref(false);
const notifications = ref<any[]>([]);
const unreadNotifCount = ref(0);
const celebrationItems = ref<CelebrationItem[]>([]);
const seenCelebrationIds = new Set<number>();
let notifPollTimer: any = null;

const fetchNotifications = async () => {
  if (!authStore.token) return;
  try {
    const res = await fetch(`${apiBase}/notifications`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
    });
    if (res.ok) {
      const data = await res.json();
      const list = data.data || [];
      notifications.value = list;
      unreadNotifCount.value = data.unreadCount || 0;

      const newCelebrations = list.filter(
        (n: any) => !n.readAt && n.type === 'checkin_celebration' && !seenCelebrationIds.has(n.id)
      );
      if (newCelebrations.length > 0) {
        for (const c of newCelebrations) {
          seenCelebrationIds.add(c.id);
        }
        celebrationItems.value = [
          ...celebrationItems.value,
          ...newCelebrations.map((c: any) => ({
            id: c.id,
            title: c.title,
            body: c.body,
            link: c.link,
          })),
        ];
      }
    }
  } catch (err) {
    // Silent catch on poll
  }
};

const dismissCelebrations = async () => {
  const toMark = [...celebrationItems.value];
  celebrationItems.value = [];
  if (!authStore.token || toMark.length === 0) return;
  try {
    await Promise.all(
      toMark.map((item) =>
        fetch(`${apiBase}/notifications/${item.id}/read`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authStore.token}` },
        })
      )
    );
    fetchNotifications();
  } catch (err) {
    console.error(err);
  }
};

const openCelebrationItem = async (item: CelebrationItem) => {
  await dismissCelebrations();
  if (item.link) {
    router.push(item.link);
  }
};

const markRead = async (id: number) => {
  try {
    await fetch(`${apiBase}/notifications/${id}/read`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authStore.token}` },
    });
    fetchNotifications();
  } catch (err) {
    console.error(err);
  }
};

const markAllRead = async () => {
  try {
    await fetch(`${apiBase}/notifications/read-all`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authStore.token}` },
    });
    fetchNotifications();
  } catch (err) {
    console.error(err);
  }
};

watch(
  () => authStore.token,
  (token) => {
    if (token) {
      fetchNotifications();
    } else {
      celebrationItems.value = [];
      seenCelebrationIds.clear();
    }
  }
);

onMounted(() => {
  authStore.fetchMe();
  fetchNotifications();
  notifPollTimer = setInterval(fetchNotifications, 15000);
});

onUnmounted(() => {
  if (notifPollTimer) clearInterval(notifPollTimer);
});
</script>
