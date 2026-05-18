<script setup>
// src/views/BoardFormView.vue
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useBoardStore } from '../stores/boardStore.js'
import BoardForm from '../components/BoardForm.vue'

const router = useRouter()
const boardStore = useBoardStore()
const { loading, error } = storeToRefs(boardStore)

function goList() {
  router.push({ name: 'BoardList' })
}

async function onSubmit(payload) {
  if (!payload?.writerMid) {
    window.alert('로그인 정보가 없습니다. 다시 로그인해 주세요.')
    router.push({ name: 'Login', query: { redirect: '/boards/new' } })
    return
  }
  try {
    const created = await boardStore.create(payload)
    const bno = created?.bno
    if (bno != null) router.push({ name: 'BoardDetail', params: { bno: String(bno) } })
    else router.push({ name: 'BoardList' })
  } catch (e) {
    const msg = error.value ?? (e instanceof Error ? e.message : '게시글 등록에 실패했습니다.')
    window.alert(msg)
  }
}
</script>

<template>
  <div class="view">
    <header class="view-header">
      <h1>게시글 작성</h1>
      <button type="button" class="btn ghost" @click="goList">목록</button>
    </header>

    <p v-if="error" class="banner error">{{ error }}</p>

    <BoardForm mode="create" :submitting="loading" @submit="onSubmit" @cancel="goList" />
  </div>
</template>

<style scoped>
.view-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

h1 {
  font-size: 1.25rem;
  margin: 0;
}
</style>
