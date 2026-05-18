<script setup>
// src/App.vue
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from './stores/authStore.js'

const authStore = useAuthStore()
const router = useRouter()
const { isLoggedIn, user } = storeToRefs(authStore)

async function onLogout() {
  try {
    await authStore.logout()
    await router.push({ name: 'Login' })
  } catch (e) {
    const msg = e instanceof Error ? e.message : '로그아웃 중 오류가 발생했습니다.'
    window.alert(msg)
  }
}
</script>

<template>
  <div class="app">
    <header class="app-bar">
      <RouterLink to="/" class="brand">Demoboard</RouterLink>
      <nav class="nav">
        <RouterLink to="/boards" active-class="active">게시판</RouterLink>
        <RouterLink to="/members" active-class="active">회원</RouterLink>
        <template v-if="isLoggedIn">
          <span class="user muted">{{ user?.mname || user?.mid }}</span>
          <button type="button" class="btn-link" @click="onLogout">로그아웃</button>
        </template>
        <RouterLink v-else to="/login" active-class="active">로그인</RouterLink>
      </nav>
    </header>
    <main class="main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1.25rem;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  position: sticky;
  top: 0;
  z-index: 10;
}

.brand {
  font-weight: 700;
  font-size: 1.05rem;
  text-decoration: none;
  color: inherit;
}

.nav {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.nav a {
  text-decoration: none;
  color: var(--muted);
  font-size: 0.95rem;
}

.nav a.active,
.nav a:hover {
  color: var(--accent);
}

.user {
  font-size: 0.9rem;
}

.btn-link {
  border: 0;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 0.95rem;
  cursor: pointer;
  padding: 0;
}

.btn-link:hover {
  color: var(--accent);
}

.main {
  flex: 1;
  padding: 1.25rem;
  max-width: 960px;
  margin: 0 auto;
  width: 100%;
  box-sizing: border-box;
}
</style>
