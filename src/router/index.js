// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import BoardListView from '../views/BoardListView.vue'
import BoardDetailView from '../views/BoardDetailView.vue'
import BoardFormView from '../views/BoardFormView.vue'
import MemberListView from '../views/MemberListView.vue'
import MemberFormView from '../views/MemberFormView.vue'
import MemberDetailView from '../views/MemberDetailView.vue'

const routes = [
  { path: '/', redirect: '/boards' },
  {
    path: '/boards',
    name: 'BoardList',
    component: BoardListView,
  },
  // `/boards/new` must be before `/boards/:bno` so `new` is not captured as bno
  {
    path: '/boards/new',
    name: 'BoardNew',
    component: BoardFormView,
    meta: { mode: 'create' },
  },
  {
    path: '/boards/:bno',
    name: 'BoardDetail',
    component: BoardDetailView,
    props: true,
  },
  {
    path: '/members',
    name: 'MemberList',
    component: MemberListView,
  },
  {
    path: '/members/new',
    name: 'MemberNew',
    component: MemberFormView,
  },
  {
    path: '/members/:mid',
    name: 'MemberDetail',
    component: MemberDetailView,
    props: true,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
