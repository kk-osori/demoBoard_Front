<script setup>
// src/views/MemberFormView.vue — 회원가입 (POST /api/auth/signup)
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useMemberStore } from '../stores/memberStore.js'
import MemberForm from '../components/MemberForm.vue'

const router = useRouter()
const memberStore = useMemberStore()
const { loading, error } = storeToRefs(memberStore)

function goLogin() {
  router.push({ name: 'Login' })
}

async function onSubmit(payload) {
  try {
    await memberStore.create(payload)
    window.alert('회원가입이 완료되었습니다. 로그인해 주세요.')
    router.push({ name: 'Login' })
  } catch (e) {
    const msg = error.value ?? (e instanceof Error ? e.message : '회원가입에 실패했습니다.')
    window.alert(msg)
  }
}
</script>

<template>
  <div class="view">
    <header class="view-header">
      <h1>회원가입</h1>
      <button type="button" class="btn ghost" @click="goLogin">로그인</button>
    </header>

    <p v-if="error" class="banner error">{{ error }}</p>

    <MemberForm mode="create" :submitting="loading" @submit="onSubmit" @cancel="goLogin" />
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
