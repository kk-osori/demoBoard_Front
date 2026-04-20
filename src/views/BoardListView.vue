<script setup>
// src/views/BoardListView.vue
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useBoardStore } from '../stores/boardStore.js'
import BoardList from '../components/BoardList.vue'
import Pagination from '../components/Pagination.vue'

const router = useRouter()
const boardStore = useBoardStore()
const { list, loading, error, page, totalPages } = storeToRefs(boardStore)

onMounted(() => {
  boardStore.clearError()
  boardStore.loadList()
})

function onPageChange(p) {
  boardStore.loadList({ page: p })
}

function goDetail(bno) {
  router.push({ name: 'BoardDetail', params: { bno: String(bno) } })
}

function goNew() {
  router.push({ name: 'BoardNew' })
}
</script>

<template>
  <div class="view">
    <header class="view-header">
      <h1>게시판</h1>
      <button type="button" class="btn primary" @click="goNew">글쓰기</button>
    </header>

    <p v-if="error" class="banner error">{{ error }}</p>

    <BoardList :items="list" :loading="loading" @select="goDetail" />

    <Pagination
      :page="page"
      :total-pages="totalPages"
      :disabled="loading"
      @update:page="onPageChange"
    />
  </div>
</template>

<style scoped>
.view-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

h1 {
  font-size: 1.35rem;
  font-weight: 700;
  margin: 0;
}
</style>
