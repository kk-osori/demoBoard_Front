<script setup>
// src/views/MemberFormView.vue
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useMemberStore } from '../stores/memberStore.js'
import MemberForm from '../components/MemberForm.vue'

const router = useRouter()
const memberStore = useMemberStore()
const { loading, error } = storeToRefs(memberStore)

function goList() {
  router.push({ name: 'MemberList' })
}

async function onSubmit(payload) {
  try {
    const created = await memberStore.create(payload)
    const mid = created?.mid
    if (mid != null && mid !== '') router.push({ name: 'MemberDetail', params: { mid: String(mid) } })
    else router.push({ name: 'MemberList' })
  } catch {
    /* store.error */
  }
}
</script>

<template>
  <div class="view">
    <header class="view-header">
      <h1>회원 등록</h1>
      <button type="button" class="btn ghost" @click="goList">목록</button>
    </header>

    <p v-if="error" class="banner error">{{ error }}</p>

    <MemberForm mode="create" :submitting="loading" @submit="onSubmit" @cancel="goList" />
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
