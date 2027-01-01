<template>
  <div
    v-if="lab"
    class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
    @click.self="$emit('close')"
  >
    <div class="w-full max-w-2xl bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
        <div>
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">
            Materials Used — {{ lab.testName }}
          </h3>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">
            Select items from Lab Stock. Saving automatically deducts quantities from stock.
          </p>
        </div>
        <button type="button" @click="$emit('close')" class="text-slate-400 hover:text-slate-600 text-sm">✕</button>
      </div>

      <!-- Recorded Materials -->
      <div class="space-y-2">
        <div class="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Recorded Materials ({{ recordedMaterials.length }})
        </div>
        <div v-if="loading" class="text-xs text-slate-400 py-3">Loading materials...</div>
        <div v-else-if="recordedMaterials.length === 0" class="text-xs text-slate-400 py-3 px-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
          No materials recorded for this investigation yet.
        </div>
        <div v-else class="divide-y divide-slate-100 dark:divide-slate-700/60 border border-slate-200 dark:border-slate-700 rounded-xl">
          <div
            v-for="m in recordedMaterials"
            :key="m.id"
            class="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
          >
            <div class="min-w-0">
              <div class="font-semibold text-slate-800 dark:text-slate-200">
                {{ m.stockItem?.name }} — <span class="font-mono text-teal-700 dark:text-teal-300">{{ Number(m.quantity) }} {{ m.stockItem?.unit }}</span>
              </div>
              <div class="text-[11px] text-slate-400">
                By {{ m.recordedBy?.name || 'Staff' }} • {{ formatDateTime(m.createdAt) }}
                <span v-if="m.note"> • {{ m.note }}</span>
              </div>
            </div>
            <button
              v-if="canManage"
              type="button"
              @click="removeMaterial(m.id)"
              :disabled="removingId === m.id"
              class="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 cursor-pointer"
            >
              {{ removingId === m.id ? 'Restoring...' : 'Remove & Restore' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Add Materials Form -->
      <div v-if="canManage" class="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-700">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-700 dark:text-slate-300">Add Materials from Lab Stock</span>
          <button
            type="button"
            @click="addDraftRow"
            class="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            + Add Row
          </button>
        </div>

        <div v-if="stockItems.length === 0 && !loadingStock" class="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
          No lab stock items found for this branch. Add items in <NuxtLink to="/labs/stock" class="underline font-semibold">Lab Stock</NuxtLink> first.
        </div>

        <div v-else class="space-y-2">
          <div
            v-for="(row, idx) in draftRows"
            :key="idx"
            class="grid grid-cols-12 gap-2 items-center text-xs"
          >
            <div class="col-span-6">
              <select
                v-model="row.stockItemId"
                class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option :value="null">-- Select Lab Stock Item --</option>
                <option
                  v-for="s in stockItems"
                  :key="s.id"
                  :value="s.id"
                  :disabled="Number(s.currentQty) <= 0"
                >
                  {{ s.name }} ({{ s.currentQty }} {{ s.unit }} avail)
                </option>
              </select>
            </div>
            <div class="col-span-2">
              <input
                v-model.number="row.quantity"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Qty"
                class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
              />
            </div>
            <div class="col-span-3">
              <input
                v-model="row.note"
                type="text"
                placeholder="Note (optional)"
                class="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div class="col-span-1 text-right">
              <button
                v-if="draftRows.length > 1"
                type="button"
                @click="draftRows.splice(idx, 1)"
                class="text-rose-500 hover:text-rose-700 font-bold text-sm cursor-pointer"
                title="Remove row"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            @click="$emit('close')"
            class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            Close
          </button>
          <button
            type="button"
            @click="saveMaterials"
            :disabled="saving || validDraftCount === 0"
            class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            {{ saving ? 'Saving...' : 'Save & Deduct Stock' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useAuthStore } from '~/stores/auth';

const props = defineProps<{
  lab: any | null;
  branchId?: number;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'updated'): void;
}>();

const config = useRuntimeConfig();
const apiBase = config.public.apiBase;
const authStore = useAuthStore();

const canManage = computed(() => authStore.hasPermission('lab.manage') || authStore.hasPermission('case.edit'));

const loading = ref(false);
const loadingStock = ref(false);
const saving = ref(false);
const removingId = ref<number | null>(null);
const recordedMaterials = ref<any[]>([]);
const stockItems = ref<any[]>([]);
const draftRows = ref<{ stockItemId: number | null; quantity: number; note: string }[]>([
  { stockItemId: null, quantity: 1, note: '' },
]);

const validDraftCount = computed(
  () => draftRows.value.filter((r) => r.stockItemId && Number(r.quantity) > 0).length
);

function authHeaders(): Record<string, string> {
  return authStore.accessToken ? { authorization: `Bearer ${authStore.accessToken}` } : {};
}

function addDraftRow() {
  draftRows.value.push({ stockItemId: null, quantity: 1, note: '' });
}

async function loadData() {
  if (!props.lab) return;
  loading.value = true;
  loadingStock.value = true;
  try {
    const matRes: any = await $fetch(`${apiBase}/labs/${props.lab.id}/materials`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    recordedMaterials.value = matRes?.materials || [];

    const resolvedBranchId = props.branchId || props.lab?.case?.branchId || matRes?.lab?.case?.branchId;
    const stockRes: any = await $fetch(`${apiBase}/lab-stock`, {
      params: resolvedBranchId ? { branchId: resolvedBranchId } : {},
      headers: authHeaders(),
      credentials: 'include',
    });
    stockItems.value = stockRes?.data || [];
  } catch (err) {
    console.error('Failed to load lab materials:', err);
  } finally {
    loading.value = false;
    loadingStock.value = false;
  }
}

watch(
  () => props.lab?.id,
  (newId) => {
    if (newId) {
      draftRows.value = [{ stockItemId: null, quantity: 1, note: '' }];
      loadData();
    }
  },
  { immediate: true }
);

async function saveMaterials() {
  if (!props.lab) return;
  const items = draftRows.value
    .filter((r) => r.stockItemId && Number(r.quantity) > 0)
    .map((r) => ({
      stockItemId: Number(r.stockItemId),
      quantity: Number(r.quantity),
      note: r.note.trim() || undefined,
    }));
  if (items.length === 0) return;

  saving.value = true;
  try {
    await $fetch(`${apiBase}/labs/${props.lab.id}/materials`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: { items },
    });
    draftRows.value = [{ stockItemId: null, quantity: 1, note: '' }];
    await loadData();
    emit('updated');
  } catch (err: any) {
    alert(err?.data?.error?.message || err?.message || 'Failed to record materials');
  } finally {
    saving.value = false;
  }
}

async function removeMaterial(materialId: number) {
  if (!props.lab || !confirm('Remove this material entry and restore stock?')) return;
  removingId.value = materialId;
  try {
    await $fetch(`${apiBase}/labs/${props.lab.id}/materials/${materialId}`, {
      method: 'DELETE',
      headers: authHeaders(),
      credentials: 'include',
    });
    await loadData();
    emit('updated');
  } catch (err: any) {
    alert(err?.data?.error?.message || 'Failed to remove material');
  } finally {
    removingId.value = null;
  }
}

function formatDateTime(d: string | Date) {
  return new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
</script>

