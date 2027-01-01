<template>
  <div class="p-8 text-center text-sm text-slate-400">Redirecting to Purchases...</div>
</template>

<script setup lang="ts">
onMounted(() => {
  navigateTo('/purchases', { replace: true });
});
</script>
