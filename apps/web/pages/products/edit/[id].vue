<template>
  <ProductsProductFormPage :product-id="productId" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const productId = computed(() => {
  const id = Number(route.params.id);
  return isNaN(id) ? null : id;
});
</script>

