<template>
  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
    <!-- Backdrop -->
    <div
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity"
      @click="close"
    />

    <div class="relative w-full max-w-2xl max-h-[90vh] bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
      <!-- Header -->
      <div class="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-600 dark:text-teal-400">
            <UIcon :name="form.leadType === 'product' ? 'i-heroicons-cube' : 'i-heroicons-bolt'" class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-white">
              {{ form.leadType === 'product' ? 'Quick Create Product Lead' : 'Quick Create Treatment Lead' }}
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Register a new customer inquiry
            </p>
          </div>
        </div>
        <button
          type="button"
          class="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          @click="close"
        >
          <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
        </button>
      </div>

      <!-- Form Body -->
      <form @submit.prevent="submitLead" class="flex-1 overflow-y-auto p-6 space-y-4">
          <!-- Lead Type Toggle: Only shown for Management/Admins who oversee both departments -->
          <div
            v-if="canToggleLeadType"
            class="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700"
          >
            <button
              type="button"
              :class="[
                'py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5',
                form.leadType === 'treatment'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              ]"
              @click="form.leadType = 'treatment'"
            >
              <span>🏥</span>
              <span>Treatment</span>
            </button>
            <button
              type="button"
              :class="[
                'py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5',
                form.leadType === 'product'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              ]"
              @click="form.leadType = 'product'"
            >
              <span>📦</span>
              <span>Product Lead</span>
            </button>
          </div>

          <!-- Registered Patient(s) Found (Household / Returning Patient) -->
          <div
            v-if="existingPatients.length > 0"
            class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2.5 transition-all animate-fadeIn"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                <span>👤</span>
                <span>Registered Patient Found ({{ existingPatients.length }})</span>
              </div>
              <span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-200/60 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300 font-mono font-semibold">
                Permanent Record
              </span>
            </div>

            <!-- Selected Patient Confirmation Pill -->
            <div
              v-if="selectedExistingPatient"
              class="p-2.5 rounded-lg bg-emerald-100/80 dark:bg-emerald-900/50 border border-emerald-300 dark:border-emerald-700 flex items-center justify-between"
            >
              <div class="text-xs text-emerald-900 dark:text-emerald-200">
                <span class="font-bold">✓ Booking for: {{ selectedExistingPatient.name }}</span>
                <span class="font-mono text-[11px] ml-1.5 opacity-80">({{ selectedExistingPatient.patientCode }})</span>
              </div>
              <button
                type="button"
                @click="cancelReturningSelection"
                class="text-[11px] text-emerald-700 dark:text-emerald-300 hover:underline font-semibold cursor-pointer"
              >
                Change
              </button>
            </div>

            <!-- Patient Cards list if not yet chosen -->
            <div v-else class="space-y-2">
              <div
                v-for="p in existingPatients"
                :key="p.id"
                class="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-between gap-3 shadow-xs"
              >
                <div class="min-w-0">
                  <p class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {{ p.name }}
                    <span class="font-mono font-normal text-[11px] text-slate-500 ml-1">({{ p.patientCode }})</span>
                  </p>
                  <p v-if="p.lastCase" class="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Last visit: {{ p.lastCase.doctorName }} &bull; {{ p.lastCase.departmentName }}
                  </p>
                  <p v-else class="text-[11px] text-slate-400">
                    Registered patient &bull; {{ p.branchName || 'Main' }}
                  </p>
                </div>
                <button
                  type="button"
                  @click="selectReturningPatient(p)"
                  class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold whitespace-nowrap shadow-xs transition-colors cursor-pointer"
                >
                  Select Patient
                </button>
              </div>

              <!-- Family Member Option Button -->
              <div class="pt-1 flex items-center justify-between border-t border-emerald-200 dark:border-emerald-800/60">
                <span class="text-[11px] text-emerald-800 dark:text-emerald-300">
                  Calling for a family member?
                </span>
                <button
                  type="button"
                  @click="chooseNewFamilyMember"
                  :class="[
                    'px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer',
                    isFamilyMember
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50'
                  ]"
                >
                  👨‍👩‍👧 + Register Family Member
                </button>
              </div>
            </div>
          </div>

          <!-- Family Member Relation Selector (Standalone for both existing patients & duplicate leads) -->
          <div
            v-if="isFamilyMember"
            class="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 space-y-2.5 animate-fadeIn"
          >
            <div class="flex items-center justify-between text-xs text-teal-800 dark:text-teal-300 font-semibold">
              <span class="flex items-center gap-1.5">
                <span>👨‍👩‍👧</span>
                <span>Family Member Registration (Shared Mobile: {{ form.mobile }})</span>
              </span>
              <button
                type="button"
                @click="cancelReturningSelection"
                class="text-[11px] text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <p class="text-[11px] text-teal-700 dark:text-teal-400 leading-relaxed">
              Registering <strong class="font-semibold text-teal-900 dark:text-teal-200">{{ form.name || 'this patient' }}</strong> as a family member sharing phone with <strong class="font-semibold">{{ duplicateLead?.name || selectedExistingPatient?.name || 'existing contact' }}</strong>.
            </p>
            <div class="flex items-center gap-2 pt-1 flex-wrap">
              <span class="text-[11px] font-semibold text-slate-500">Relationship:</span>
              <button
                v-for="rel in ['Spouse', 'Child', 'Parent', 'Sibling', 'Other']"
                :key="rel"
                type="button"
                @click="familyRelation = rel"
                :class="[
                  'px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer',
                  familyRelation === rel
                    ? 'bg-teal-600 text-white font-semibold shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                ]"
              >
                {{ rel }}
              </button>
            </div>
          </div>

          <!-- Live Duplicate Alert Banner (Only if unconverted in-progress lead exists) -->
          <div
            v-if="duplicateLead && !selectedExistingPatient && !isFamilyMember"
            class="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-3 animate-fadeIn"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center space-x-2 font-semibold text-sm">
                <span>⚠️</span>
                <span>Active Lead In-Progress!</span>
              </div>
              <span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-semibold uppercase">
                Duplicate Phone
              </span>
            </div>
            <p class="text-xs leading-relaxed">
              Mobile number is already registered for <strong class="font-semibold">{{ duplicateLead.name }}</strong> (Status: <span class="uppercase font-semibold">{{ duplicateLead.status }}</span> &bull; Telecaller: {{ duplicateLead.ownerName || 'Unassigned' }}).
            </p>

            <!-- Family Member Quick Option -->
            <div class="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3">
              <div class="text-xs">
                <p class="font-semibold text-slate-800 dark:text-slate-100">Calling for a family member?</p>
                <p class="text-[11px] text-slate-500">Register as a family member under this shared number.</p>
              </div>
              <button
                type="button"
                @click="chooseNewFamilyMember"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-2xs transition-colors shrink-0 cursor-pointer"
              >
                <span>👨‍👩‍👧</span>
                <span>Family Member</span>
              </button>
            </div>

            <!-- Override Option -->
            <div class="pt-2 border-t border-amber-200 dark:border-amber-800/60">
              <label class="flex items-start space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  v-model="form.overrideDuplicate"
                  class="mt-1 rounded text-teal-600 focus:ring-teal-500 h-4 w-4"
                />
                <span class="text-xs font-semibold">
                  Same patient / Override duplicate check
                </span>
              </label>
              <div v-if="form.overrideDuplicate" class="mt-2">
                <input
                  v-model="form.overrideReason"
                  type="text"
                  required
                  placeholder="Reason for duplicate override..."
                  class="w-full text-xs px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          </div>

          <!-- Error Alert -->
          <div
            v-if="errorMessage"
            class="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs"
          >
            {{ errorMessage }}
          </div>

          <!-- 1. Patient / Customer Name -->
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {{ form.leadType === 'product' ? 'Customer Name *' : 'Patient Name *' }}
              </label>
              <span v-if="selectedExistingPatient" class="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                Permanent File: {{ selectedExistingPatient.patientCode }}
              </span>
              <span v-else-if="isFamilyMember" class="text-[10px] text-teal-600 dark:text-teal-400 font-semibold">
                New Family Patient
              </span>
            </div>
            <input
              v-model="form.name"
              type="text"
              required
              class="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-normal focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              :placeholder="isFamilyMember ? 'e.g. Sita Kumar (Family Member)' : 'e.g. Fathima Rahman'"
            />
          </div>

          <!-- 2. Mobile Phone -->
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mobile Phone *
              </label>
              <span v-if="existingPatients.length > 0" class="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                {{ existingPatients.length }} patient(s) on file
              </span>
            </div>
            <div class="relative">
              <input
                v-model="form.mobile"
                type="tel"
                required
                class="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-normal focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                placeholder="10-digit mobile number"
                @input="handlePhoneInput"
              />
              <span v-if="isCheckingDuplicate" class="absolute right-3 top-2.5 text-xs text-slate-400 animate-spin">
                ⟳
              </span>
            </div>
          </div>

          <!-- 3. Age & Location -->
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Age</label>
              <input
                v-model.number="form.age"
                type="number"
                min="0"
                max="120"
                class="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-normal focus:ring-2 focus:ring-teal-500"
                placeholder="e.g. 35"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Location / Place</label>
              <input
                v-model="form.location"
                type="text"
                maxlength="150"
                class="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-normal focus:ring-2 focus:ring-teal-500"
                placeholder="e.g. Kozhikode"
              />
            </div>
          </div>

          <!-- 4. Source & Department / Assign Lead To -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div :class="form.leadType === 'product' && !canAssignLead ? 'sm:col-span-2' : ''">
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Source *</label>
              <select
                v-model.number="form.sourceId"
                required
                class="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-normal focus:ring-2 focus:ring-teal-500"
              >
                <option v-for="s in sources" :key="s.id" :value="s.id">
                  {{ s.labelEn }}
                </option>
              </select>
            </div>

            <div v-if="form.leadType !== 'product'">
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Department *</label>
              <select
                v-model.number="form.departmentId"
                required
                class="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-normal focus:ring-2 focus:ring-teal-500"
              >
                <option v-for="d in departments" :key="d.id" :value="d.id">
                  {{ d.labelEn }}
                </option>
              </select>
            </div>

            <!-- Assign Lead To inline with Source for Product Leads -->
            <div v-if="form.leadType === 'product' && canAssignLead">
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assign Lead To
              </label>
              <select
                v-model="form.ownerId"
                class="w-full h-10 px-3.5 rounded-xl border border-teal-200 dark:border-teal-700/70 bg-teal-50/40 dark:bg-teal-950/20 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-teal-500"
              >
                <option :value="null">Automatic Round-Robin (Default)</option>
                <option :value="authStore.user?.id">Assign to Myself</option>
                <optgroup v-if="telecallers.length > 0" label="Support Telecallers">
                  <option v-for="s in telecallers" :key="s.id" :value="s.id">
                    {{ s.name }} (Support Telecaller)
                  </option>
                </optgroup>
                <optgroup v-if="otherStaff.length > 0" label="Other Staff & Managers">
                  <option v-for="s in otherStaff" :key="s.id" :value="s.id">
                    {{ s.name }} ({{ s.role?.name || s.role?.code || 'Staff' }})
                  </option>
                </optgroup>
              </select>
            </div>
          </div>

          <!-- 5. Assign Lead To (Treatment Leads) -->
          <div v-if="form.leadType !== 'product' && canAssignLead" class="space-y-1">
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Assign Lead To
            </label>
            <select
              v-model="form.ownerId"
              class="w-full h-10 px-3.5 rounded-xl border border-teal-200 dark:border-teal-700/70 bg-teal-50/40 dark:bg-teal-950/20 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-teal-500"
            >
              <option :value="null">Automatic Round-Robin (Default)</option>
              <option :value="authStore.user?.id">Assign to Myself</option>
              <optgroup v-if="telecallers.length > 0" label="Support Telecallers">
                <option v-for="s in telecallers" :key="s.id" :value="s.id">
                  {{ s.name }} (Support Telecaller)
                </option>
              </optgroup>
              <optgroup v-if="otherStaff.length > 0" label="Other Staff & Managers">
                <option v-for="s in otherStaff" :key="s.id" :value="s.id">
                  {{ s.name }} ({{ s.role?.name || s.role?.code || 'Staff' }})
                </option>
              </optgroup>
            </select>
            <p class="text-[11px] text-slate-400">
              Leave on Automatic Round-Robin to distribute evenly among on-duty telecallers.
            </p>
          </div>

          <!-- Product Fields when leadType is 'product' -->
          <div v-if="form.leadType === 'product'" class="space-y-4 p-3.5 rounded-2xl bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/60">
            <div class="space-y-3">
              <label class="block text-xs font-semibold text-teal-900 dark:text-teal-200">Products Inquired</label>

              <!-- Multi-Select Dropdown -->
              <div ref="productDropdownRef" class="relative">
                <button
                  type="button"
                  @click="productDropdownOpen = !productDropdownOpen"
                  class="w-full h-10 px-3 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-850 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-between cursor-pointer"
                >
                  <span class="truncate">
                    {{ selectedProductEntries.length === 0 ? 'Select products inquired...' : `${selectedProductEntries.length} product(s) selected` }}
                  </span>
                  <UIcon
                    :name="productDropdownOpen ? 'i-heroicons-chevron-up' : 'i-heroicons-chevron-down'"
                    class="w-4 h-4 text-slate-400 shrink-0"
                  />
                </button>

                <div
                  v-if="productDropdownOpen"
                  class="mt-1.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 shadow-lg overflow-hidden z-20"
                >
                  <div class="p-2 border-b border-slate-100 dark:border-slate-800">
                    <input
                      v-model="productSearchQuery"
                      type="text"
                      placeholder="Search product by name or SKU..."
                      class="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div class="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    <div
                      v-if="filteredProducts.length === 0"
                      class="p-3 text-center text-xs text-slate-400"
                    >
                      No matching products found.
                    </div>
                    <div
                      v-for="p in filteredProducts"
                      :key="p.id"
                      @click="toggleProductSelection(p)"
                      class="px-3 py-2 flex items-center justify-between gap-2 text-xs hover:bg-teal-50/50 dark:hover:bg-slate-800 cursor-pointer select-none"
                    >
                      <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5">
                          <span class="font-semibold text-slate-800 dark:text-slate-100 truncate">{{ p.name }}</span>
                          <span class="text-[10px] text-slate-400 font-mono shrink-0">({{ p.sku }})</span>
                        </div>
                        <div class="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span class="font-mono font-semibold text-teal-700 dark:text-teal-400">
                            ₹{{ Number(p.price || 0).toLocaleString('en-IN') }} / {{ p.unit || 'pcs' }}
                          </span>
                          <span
                            :class="p.stockStatus === 'in_stock' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
                            class="font-medium"
                          >
                            {{ p.stockStatus === 'in_stock' ? 'In Stock' : 'Out of Stock' }}
                          </span>
                        </div>
                      </div>
                      <div class="flex items-center gap-2 shrink-0" @click.stop>
                        <div class="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
                          <button
                            type="button"
                            @click="adjustDropdownProductQuantity(p, -1)"
                            class="w-6 h-6 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold cursor-pointer"
                            title="Decrease quantity"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="0"
                            :value="getProductQuantity(p.id)"
                            @input="setDropdownProductQuantity(p, Number(($event.target as HTMLInputElement).value))"
                            class="w-9 h-6 text-center text-[11px] font-semibold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-x border-slate-200 dark:border-slate-700 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <button
                            type="button"
                            @click="adjustDropdownProductQuantity(p, 1)"
                            class="w-6 h-6 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold cursor-pointer"
                            title="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <input
                          type="checkbox"
                          :checked="isProductSelected(p.id)"
                          @change="toggleProductSelection(p)"
                          class="rounded text-teal-600 focus:ring-teal-500 border-slate-300 shrink-0 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Selected Products with Quantity & Details -->
              <div v-if="selectedProductEntries.length > 0" class="space-y-2">
                <div
                  v-for="entry in selectedProductEntries"
                  :key="entry.productId"
                  class="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-teal-200/80 dark:border-teal-800/80 space-y-2"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-xs font-bold text-slate-800 dark:text-slate-100">{{ entry.product.name }}</span>
                        <span class="text-[10px] font-mono text-slate-400">{{ entry.product.sku }}</span>
                        <span
                          v-if="entry.origin === 'cross_sell'"
                          class="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold uppercase"
                        >
                          Cross-Sell
                        </span>
                      </div>
                      <div class="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                        <span>₹{{ Number(entry.product.price || 0).toLocaleString('en-IN') }} / {{ entry.product.unit || 'pcs' }}</span>
                        <span v-if="entry.product.packSize">• {{ entry.product.packSize }}</span>
                        <span>•</span>
                        <span :class="entry.product.stockStatus === 'in_stock' ? 'text-emerald-600' : 'text-rose-600 font-semibold'">
                          {{ entry.product.stockStatus === 'in_stock' ? 'In Stock' : 'Out of Stock' }}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      @click="removeSelectedProduct(entry.productId)"
                      class="text-rose-500 hover:text-rose-700 text-xs font-bold px-1 cursor-pointer"
                      title="Remove product"
                    >
                      ×
                    </button>
                  </div>

                  <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <div class="flex items-center gap-1.5">
                      <span class="text-[11px] font-semibold text-slate-500">Qty:</span>
                      <button
                        type="button"
                        @click="entry.quantity = Math.max(1, entry.quantity - 1)"
                        class="w-6 h-6 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        -
                      </button>
                      <input
                        v-model.number="entry.quantity"
                        type="number"
                        min="1"
                        class="w-12 py-0.5 px-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-center"
                      />
                      <button
                        type="button"
                        @click="entry.quantity += 1"
                        class="w-6 h-6 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        +
                      </button>
                      <span class="text-[11px] text-slate-400">{{ entry.product.unit || 'pcs' }}</span>
                    </div>
                    <div class="text-xs font-mono font-bold text-teal-700 dark:text-teal-300">
                      ₹{{ (Number(entry.product.price || 0) * Math.max(1, entry.quantity)).toLocaleString('en-IN') }}
                    </div>
                  </div>
                </div>

                <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-teal-100/70 dark:bg-teal-900/40 text-xs font-bold text-teal-900 dark:text-teal-100">
                  <span>Estimated Total</span>
                  <span class="font-mono">₹{{ selectedProductsTotal.toLocaleString('en-IN') }}</span>
                </div>
              </div>

              <!-- Cross-Sell Product Suggestions -->
              <div v-if="crossSellSuggestions.length > 0" class="pt-2 space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Recommended Cross-Sell Products
                  </span>
                  <span v-if="loadingSuggestions" class="text-[10px] text-slate-400">Loading...</span>
                </div>
                <div class="space-y-1.5">
                  <div
                    v-for="sug in crossSellSuggestions"
                    :key="sug.id"
                    class="p-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-800/70 flex items-center justify-between gap-2"
                  >
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{{ sug.name }}</span>
                        <span class="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold uppercase">
                          {{ sug.relationType ? sug.relationType.replace('_', ' ') : 'Recommended' }}
                        </span>
                      </div>
                      <div class="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                        <span class="font-mono font-semibold text-slate-700 dark:text-slate-300">
                          ₹{{ Number(sug.price || 0).toLocaleString('en-IN') }}
                        </span>
                        <span :class="sug.stockStatus === 'in_stock' ? 'text-emerald-600' : 'text-rose-600'">
                          {{ sug.stockStatus === 'in_stock' ? 'In Stock' : 'Out of Stock' }}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      @click="addCrossSellProduct(sug)"
                      class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Optional Shipping Address & Pincode -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-teal-200/60 dark:border-teal-800/50">
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-teal-900 dark:text-teal-200 mb-1">
                  Shipping Address (Optional)
                </label>
                <input
                  v-model="form.shippingAddress"
                  type="text"
                  placeholder="House/Flat, Street, Landmark..."
                  class="w-full h-10 px-3 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-teal-900 dark:text-teal-200 mb-1">
                  Pincode (Optional)
                </label>
                <input
                  v-model="form.pincode"
                  type="text"
                  maxlength="12"
                  placeholder="e.g. 676503"
                  class="w-full h-10 px-3 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 text-xs font-mono text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <!-- Notes / Concern -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {{ form.leadType === 'product' ? 'Caller Notes / Requested Remedies' : 'Medical Concern / Inquiry Details' }}
            </label>
            <textarea
              v-model="form.concern"
              rows="2"
              class="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-normal"
              placeholder="Notes, symptoms, or requested formulations..."
            />
          </div>

          <!-- Action Buttons -->
          <div class="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end space-x-2">
            <button
              type="button"
              class="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
              @click="close"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-semibold text-xs shadow-md shadow-teal-500/20 disabled:opacity-50 flex items-center space-x-1.5"
            >
              <span v-if="isSubmitting" class="animate-spin text-xs">⟳</span>
              <span>Save Lead</span>
            </button>
          </div>
        </form>
      </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onBeforeUnmount, watch } from 'vue';
import { useAuthStore } from '../../stores/auth';

const props = defineProps<{
  isOpen: boolean;
  defaultLeadType?: 'treatment' | 'product';
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'created', lead: any): void;
  (e: 'lead-created', lead: any): void;
}>();

const authStore = useAuthStore();
const config = useRuntimeConfig();
const rawApiBase = config.public.apiBase || '/api/v1';
const apiBase = rawApiBase.endsWith('/api/v1') ? rawApiBase : `${rawApiBase.replace(/\/+$/, '')}/api/v1`;

const departments = ref<any[]>([]);
const sources = ref<any[]>([]);
const campaigns = ref<any[]>([]);
const products = ref<any[]>([]);

const isCheckingDuplicate = ref(false);
const duplicateLead = ref<any | null>(null);
const existingPatients = ref<any[]>([]);
const selectedExistingPatient = ref<any | null>(null);
const isFamilyMember = ref(false);
const familyRelation = ref('');
const isSubmitting = ref(false);
const errorMessage = ref('');

const productDropdownRef = ref<HTMLElement | null>(null);
const productDropdownOpen = ref(false);
const productSearchQuery = ref('');
const selectedProductEntries = ref<Array<{ productId: number; product: any; quantity: number; origin: 'selected' | 'cross_sell' }>>([]);
const crossSellSuggestions = ref<any[]>([]);
const loadingSuggestions = ref(false);

const filteredProducts = computed(() => {
  const q = productSearchQuery.value.trim().toLowerCase();
  if (!q) return products.value;
  return products.value.filter(
    (p: any) =>
      (p.name || '').toLowerCase().includes(q) ||
      (p.sku || '').toLowerCase().includes(q)
  );
});

const selectedProductsTotal = computed(() => {
  return selectedProductEntries.value.reduce(
    (sum, entry) => sum + Number(entry.product?.price || 0) * Math.max(1, Number(entry.quantity || 1)),
    0
  );
});

function isProductSelected(productId: number): boolean {
  return selectedProductEntries.value.some((e) => e.productId === productId);
}

function syncProductIds() {
  form.productIds = selectedProductEntries.value.map((e) => e.productId);
  refreshCrossSellSuggestions();
}

function toggleProductSelection(product: any) {
  const idx = selectedProductEntries.value.findIndex((e) => e.productId === product.id);
  if (idx >= 0) {
    selectedProductEntries.value.splice(idx, 1);
  } else {
    selectedProductEntries.value.push({
      productId: product.id,
      product,
      quantity: 1,
      origin: 'selected',
    });
  }
  syncProductIds();
}

function getProductQuantity(productId: number): number {
  const entry = selectedProductEntries.value.find((e) => e.productId === productId);
  return entry ? entry.quantity : 0;
}

function setDropdownProductQuantity(product: any, rawQty: number) {
  const qty = Math.max(0, Math.floor(Number.isFinite(rawQty) ? rawQty : 0));
  const idx = selectedProductEntries.value.findIndex((e) => e.productId === product.id);
  if (qty <= 0) {
    if (idx >= 0) {
      selectedProductEntries.value.splice(idx, 1);
      syncProductIds();
    }
    return;
  }
  if (idx >= 0) {
    selectedProductEntries.value[idx].quantity = qty;
  } else {
    selectedProductEntries.value.push({
      productId: product.id,
      product,
      quantity: qty,
      origin: 'selected',
    });
  }
  syncProductIds();
}

function adjustDropdownProductQuantity(product: any, delta: number) {
  const current = getProductQuantity(product.id);
  setDropdownProductQuantity(product, current + delta);
}

function removeSelectedProduct(productId: number) {
  const idx = selectedProductEntries.value.findIndex((e) => e.productId === productId);
  if (idx >= 0) {
    selectedProductEntries.value.splice(idx, 1);
    syncProductIds();
  }
}

function addCrossSellProduct(sug: any) {
  if (isProductSelected(sug.id)) return;
  const catalogProd = products.value.find((p: any) => p.id === sug.id) || sug;
  selectedProductEntries.value.push({
    productId: sug.id,
    product: catalogProd,
    quantity: 1,
    origin: 'cross_sell',
  });
  syncProductIds();
  productDropdownOpen.value = false;
}

async function refreshCrossSellSuggestions() {
  const selectedIds = selectedProductEntries.value.map((e) => e.productId);
  if (selectedIds.length === 0) {
    crossSellSuggestions.value = [];
    return;
  }
  loadingSuggestions.value = true;
  try {
    const headers = getAuthHeaders();
    const responses = await Promise.all(
      selectedIds.map((pid) =>
        fetch(`${apiBase}/products/${pid}/suggestions`, { headers, credentials: 'include' })
          .then((r) => (r.ok ? r.json() : []))
          .catch(() => [])
      )
    );
    const seen = new Set<number>(selectedIds);
    const merged: any[] = [];
    for (const res of responses) {
      const list = Array.isArray(res) ? res : (res?.suggestions || []);
      for (const item of list) {
        if (item?.id && !seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
    }
    crossSellSuggestions.value = merged;
  } finally {
    loadingSuggestions.value = false;
  }
}

const form = reactive({
  leadType: 'treatment' as 'treatment' | 'product',
  name: '',
  mobile: '',
  age: null as number | null,
  location: '',
  shippingAddress: '',
  pincode: '',
  language: 'en',
  concern: '',
  departmentId: 1,
  sourceId: 1,
  branchId: 1,
  ownerId: null as number | null,
  campaignId: null as number | null,
  productIds: [] as number[],
  overrideDuplicate: false,
  overrideReason: '',
});

const userRoleCode = computed(() => {
  const u = authStore.user;
  if (!u) return '';
  return (u.role?.code || (u as any).roleCode || (typeof u.role === 'string' ? u.role : '')).toLowerCase();
});

const canAssignLead = computed(() => {
  const role = userRoleCode.value;
  return (
    ['owner', 'admin', 'center_head', 'telecaller_manager'].includes(role) ||
    authStore.hasPermission('lead.reassign')
  );
});

const staffMembers = ref<any[]>([]);

const telecallers = computed(() => {
  const list = Array.isArray(staffMembers.value) ? staffMembers.value : [];
  return list.filter(
    (s) => s.role?.code === 'support_telecaller' || s.role?.code === 'caller'
  );
});

const otherStaff = computed(() => {
  const list = Array.isArray(staffMembers.value) ? staffMembers.value : [];
  return list.filter(
    (s) => s.role?.code !== 'support_telecaller' && s.role?.code !== 'caller'
  );
});

const isProductStaff = computed(() => {
  return ['product_sales_executive', 'product_caller', 'product_manager'].includes(userRoleCode.value);
});

const isTreatmentStaff = computed(() => {
  return ['support_telecaller', 'caller', 'doctor', 'admission_specialist', 'aftercare_executive'].includes(userRoleCode.value);
});

const canToggleLeadType = computed(() => {
  const isMgmt = ['owner', 'admin', 'super_admin', 'center_head', 'telecaller_manager', 'auditor'].includes(userRoleCode.value);
  return isMgmt && authStore.hasPermission('lead.create') && authStore.hasPermission('product_lead.create');
});

const getAuthHeaders = (): Record<string, string> => {
  const token = authStore.token || authStore.accessToken || (typeof window !== 'undefined' ? localStorage.getItem('hospital_crm_token') : null);
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

watch(
  () => [props.isOpen, props.defaultLeadType],
  ([open, defaultType]) => {
    if (open) {
      if (defaultType) {
        form.leadType = defaultType as 'treatment' | 'product';
      } else if (isProductStaff.value) {
        form.leadType = 'product';
      } else {
        form.leadType = 'treatment';
      }

      const userBranch = authStore.user?.branchIds?.[0] || (authStore.user?.center?.id) || 1;
      form.branchId = userBranch;

      if (departments.value.length === 0 || sources.value.length === 0) {
        fetchPicklists();
      }
    }
  },
  { immediate: true }
);

let debounceTimer: any = null;

const fetchPicklists = async () => {
  try {
    const headers = getAuthHeaders();

    const [deptRes, srcRes, campRes, prodRes] = await Promise.all([
      fetch(`${apiBase}/picklists/departments`, { headers, credentials: 'include' }),
      fetch(`${apiBase}/picklists/sources`, { headers, credentials: 'include' }),
      fetch(`${apiBase}/product-campaigns`, { headers, credentials: 'include' }),
      fetch(`${apiBase}/products?pageSize=1000`, { headers, credentials: 'include' }),
    ]);

    if (deptRes.ok) {
      const deptData = await deptRes.json();
      departments.value = Array.isArray(deptData) ? deptData : (deptData.items || []);
      if (departments.value.length > 0 && !form.departmentId) {
        form.departmentId = departments.value[0].id;
      }
    }
    if (srcRes.ok) {
      const srcData = await srcRes.json();
      sources.value = Array.isArray(srcData) ? srcData : (srcData.items || []);
      if (sources.value.length > 0 && !form.sourceId) {
        form.sourceId = sources.value[0].id;
      }
    }
    if (campRes.ok) {
      const campData = await campRes.json();
      campaigns.value = Array.isArray(campData) ? campData : (campData.campaigns || []);
    }
    if (prodRes.ok) {
      const prodData = await prodRes.json();
      products.value = Array.isArray(prodData) ? prodData : (prodData.products || []);
    }

    if (canAssignLead.value && (!Array.isArray(staffMembers.value) || staffMembers.value.length === 0)) {
      const staffRes = await fetch(`${apiBase}/users/staff`, { headers, credentials: 'include' }).catch(() => null);
      if (staffRes && staffRes.ok) {
        const staffData = await staffRes.json();
        staffMembers.value = Array.isArray(staffData) ? staffData : (staffData.items || []);
      }
    }
  } catch (err) {
    console.error('Failed to load picklists', err);
  }
};

function handleDocumentClick(e: MouseEvent) {
  if (productDropdownOpen.value && productDropdownRef.value && !productDropdownRef.value.contains(e.target as Node)) {
    productDropdownOpen.value = false;
  }
}

onMounted(() => {
  fetchPicklists();
  document.addEventListener('click', handleDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick);
});

const selectReturningPatient = (patient: any) => {
  selectedExistingPatient.value = patient;
  isFamilyMember.value = false;
  familyRelation.value = '';
  form.name = patient.name;
  if (patient.dateOfBirth) {
    const birthYear = new Date(patient.dateOfBirth).getFullYear();
    const age = new Date().getFullYear() - birthYear;
    if (age > 0 && age < 120) form.age = age;
  }
};

const chooseNewFamilyMember = () => {
  const previousPatient = selectedExistingPatient.value;
  selectedExistingPatient.value = null;
  isFamilyMember.value = true;
  if (!familyRelation.value) {
    familyRelation.value = 'Family Member';
  }
  // Only reset the name/age if it was auto-populated from an existing patient
  if (previousPatient && form.name === previousPatient.name) {
    form.name = '';
    form.age = null;
  }
};

const cancelReturningSelection = () => {
  selectedExistingPatient.value = null;
  isFamilyMember.value = false;
  familyRelation.value = '';
};

const handlePhoneInput = () => {
  clearTimeout(debounceTimer);
  duplicateLead.value = null;
  existingPatients.value = [];
  selectedExistingPatient.value = null;
  isFamilyMember.value = false;
  familyRelation.value = '';

  if (form.mobile.trim().length < 8) return;

  debounceTimer = setTimeout(async () => {
    isCheckingDuplicate.value = true;
    try {
      const headers = getAuthHeaders();

      const res = await fetch(
        `${apiBase}/leads/check-duplicate?mobile=${encodeURIComponent(form.mobile.trim())}`,
        { headers, credentials: 'include' }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.duplicate && data.existingLead) {
          duplicateLead.value = data.existingLead;
        } else {
          duplicateLead.value = null;
        }
        if (Array.isArray(data.existingPatients) && data.existingPatients.length > 0) {
          existingPatients.value = data.existingPatients;
        }
      }
    } catch (err) {
      console.error('Duplicate check failed', err);
    } finally {
      isCheckingDuplicate.value = false;
    }
  }, 400);
};

const close = () => {
  emit('close');
};

const submitLead = async () => {
  errorMessage.value = '';
  isSubmitting.value = true;

  try {
    const payload: any = {
      leadType: form.leadType,
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      age: form.age !== null && form.age !== undefined && (form.age as any) !== '' ? Number(form.age) : null,
      location: form.location?.trim() || null,
      language: 'en',
      concern: form.concern.trim() || undefined,
      departmentId: form.departmentId || (departments.value[0]?.id || 1),
      sourceId: form.sourceId || (sources.value[0]?.id || 1),
      branchId: form.branchId || (authStore.user?.branchIds?.[0] || 1),
      overrideDuplicate: form.overrideDuplicate || isFamilyMember.value,
      overrideReason: isFamilyMember.value
        ? `Family member (${familyRelation.value || 'Family Member'}) of ${duplicateLead.value?.name || selectedExistingPatient.value?.name || 'existing contact'}`
        : (form.overrideDuplicate ? form.overrideReason : undefined),
      existingPatientId: selectedExistingPatient.value?.id || null,
      isFamilyMember: isFamilyMember.value,
      familyRelation: isFamilyMember.value ? (familyRelation.value || 'Family Member') : null,
    };

    if (form.ownerId) {
      payload.ownerId = form.ownerId;
    }

    if (form.leadType === 'product') {
      if (form.shippingAddress.trim()) payload.shippingAddress = form.shippingAddress.trim();
      if (form.pincode.trim()) payload.pincode = form.pincode.trim();
      if (selectedProductEntries.value.length > 0) {
        payload.productIds = selectedProductEntries.value.map((e) => e.productId);
        payload.productItems = selectedProductEntries.value.map((e) => ({
          productId: e.productId,
          quantity: Math.max(1, Number(e.quantity) || 1),
          origin: e.origin,
        }));
      }
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    };

    const res = await fetch(`${apiBase}/leads`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      if (res.status === 409) {
        duplicateLead.value = data.error?.details?.existingLead;
        errorMessage.value = data.error?.message || 'A lead with this phone number already exists.';
        return;
      }
      if (data.error?.details) {
        const details = data.error.details;
        const fieldErrors: string[] = [];
        for (const [key, val] of Object.entries<any>(details)) {
          if (key === '_errors') continue;
          if (Array.isArray(val?._errors) && val._errors.length > 0) {
            fieldErrors.push(`${key}: ${val._errors.join(', ')}`);
          }
        }
        if (fieldErrors.length > 0) {
          errorMessage.value = fieldErrors.join(' | ');
          return;
        }
      }
      errorMessage.value = data.error?.message || 'Failed to create lead.';
      return;
    }

    // Reset form fields
    form.name = '';
    form.mobile = '';
    form.age = null;
    form.location = '';
    form.shippingAddress = '';
    form.pincode = '';
    form.concern = '';
    form.campaignId = null;
    form.productIds = [];
    selectedProductEntries.value = [];
    crossSellSuggestions.value = [];
    productDropdownOpen.value = false;
    productSearchQuery.value = '';
    form.ownerId = null;
    form.overrideDuplicate = false;
    form.overrideReason = '';
    duplicateLead.value = null;
    selectedExistingPatient.value = null;
    existingPatients.value = [];
    isFamilyMember.value = false;
    familyRelation.value = '';
    errorMessage.value = '';

    emit('created', data);
    close();
  } catch (err: any) {
    errorMessage.value = err.message || 'Network error occurred.';
  } finally {
    isSubmitting.value = false;
  }
};
</script>
