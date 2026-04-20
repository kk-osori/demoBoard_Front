<script setup>
// src/components/Pagination.vue
import { computed } from 'vue'

const props = defineProps({
  /** Spring-style: 0-based current page index */
  page: {
    type: Number,
    default: 0,
  },
  totalPages: {
    type: Number,
    default: 0,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:page'])

const displayPage = computed(() => (props.totalPages === 0 ? 0 : props.page + 1))

function go(p) {
  if (props.disabled || p < 0 || (props.totalPages > 0 && p >= props.totalPages)) return
  emit('update:page', p)
}

function prev() {
  go(props.page - 1)
}

function next() {
  go(props.page + 1)
}
</script>

<template>
  <nav class="pagination" aria-label="페이지 이동">
    <button type="button" class="btn ghost" :disabled="disabled || page <= 0" @click="prev">
      이전
    </button>
    <span class="page-info">
      <template v-if="totalPages > 0">{{ displayPage }} / {{ totalPages }}</template>
      <template v-else>—</template>
    </span>
    <button
      type="button"
      class="btn ghost"
      :disabled="disabled || totalPages === 0 || page >= totalPages - 1"
      @click="next"
    >
      다음
    </button>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
}

.page-info {
  font-size: 0.9rem;
  color: var(--muted);
  min-width: 5rem;
  text-align: center;
}
</style>
