// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/authStore.js'
import BoardListView from '../views/BoardListView.vue'
import BoardDetailView from '../views/BoardDetailView.vue'
import BoardFormView from '../views/BoardFormView.vue'
import MemberListView from '../views/MemberListView.vue'
import MemberFormView from '../views/MemberFormView.vue'
import MemberDetailView from '../views/MemberDetailView.vue'
import LoginView from '../views/LoginView.vue'

const routes = [
  { path: '/', redirect: '/boards' },
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
    meta: { guestOnly: true },
  },
  {
    path: '/boards',
    name: 'BoardList',
    component: BoardListView,
    meta: { requiresAuth: true },
  },
  {
    path: '/boards/new',
    name: 'BoardNew',
    component: BoardFormView,
    meta: { requiresAuth: true, mode: 'create' },
  },
  {
    path: '/boards/:bno',
    name: 'BoardDetail',
    component: BoardDetailView,
    props: true,
    meta: { requiresAuth: true },
  },
  {
    path: '/members',
    name: 'MemberList',
    component: MemberListView,
    meta: { requiresAuth: true },
  },
  {
    path: '/members/new',
    name: 'MemberNew',
    component: MemberFormView,
    meta: { guestOnly: true },
  },
  {
    path: '/members/:mid',
    name: 'MemberDetail',
    component: MemberDetailView,
    props: true,
    meta: { requiresAuth: true },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const authStore = useAuthStore()
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth)
  const guestOnly = to.matched.some((record) => record.meta.guestOnly)

  if (requiresAuth && !authStore.isLoggedIn) {
    return {
      name: 'Login',
      query: { redirect: to.fullPath },
    }
  }

  if (guestOnly && authStore.isLoggedIn) {
    return { path: '/' }
  }

  return true
})

export default router
