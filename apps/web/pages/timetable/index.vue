<template>
  <div class="p-8 text-center text-sm text-slate-400">Redirecting to Therapy → Daily Timetable...</div>
</template>

<script setup lang="ts">
onMounted(() => {
  navigateTo('/therapy?tab=timetable', { replace: true });
});
</script>
