// src/main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import router from './router/index.js'
import { useAuthStore } from './stores/authStore.js'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// F5 새로고침 시 localStorage 토큰 → Pinia hydrate
const authStore = useAuthStore()
authStore.hydrate()

app.mount('#app')
