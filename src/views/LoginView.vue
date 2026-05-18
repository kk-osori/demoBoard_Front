<script setup>
// src/views/LoginView.vue
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/authStore.js'
import LoginForm from '../components/LoginForm.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const submitting = ref(false)
const error = ref(null)

function goSignup() {
  router.push({ name: 'MemberNew' })
}

async function onSubmit(credentials) {
  submitting.value = true
  error.value = null
  try {
    await authStore.login(credentials)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/boards'
    await router.push(redirect || '/boards')
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
    window.alert(error.value)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="view">
    <header class="view-header">
      <h1>로그인</h1>
    </header>

    <p v-if="error" class="banner error">{{ error }}</p>

    <LoginForm :submitting="submitting" @submit="onSubmit" />

    <p class="footer muted">
      계정이 없으신가요?
      <button type="button" class="link" @click="goSignup">회원가입</button>
    </p>
  </div>
</template>

<style scoped>
.view-header {
  margin-bottom: 1rem;
}

h1 {
  font-size: 1.35rem;
  font-weight: 700;
  margin: 0;
}

.footer {
  margin-top: 1.25rem;
  font-size: 0.9rem;
}

.link {
  border: 0;
  background: none;
  color: var(--accent);
  cursor: pointer;
  font: inherit;
  padding: 0;
  text-decoration: underline;
}
</style>
