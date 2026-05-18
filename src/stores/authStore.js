// src/stores/authStore.js — JWT 인증 상태 (Access: Pinia + localStorage, Refresh: localStorage)
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '../api/authApi.js'
import client from '../api/client.js'
import { resetClientAuthState } from '../api/authQueue.js'
import { userFromAccessToken } from '../utils/jwt.js'

export const ACCESS_TOKEN_KEY = 'demoboard_access_token'
export const REFRESH_TOKEN_KEY = 'demoboard_refresh_token'

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref(null)
  const refreshToken = ref(null)
  const user = ref(null)

  const isLoggedIn = computed(() => Boolean(accessToken.value))

  function syncUserFromToken() {
    user.value = userFromAccessToken(accessToken.value)
  }

  /** 로그인·갱신 성공 시 토큰 쌍 반영 */
  function updateTokens(tokenPair) {
    if (!tokenPair?.accessToken || !tokenPair?.refreshToken) return
    accessToken.value = tokenPair.accessToken
    refreshToken.value = tokenPair.refreshToken
    localStorage.setItem(ACCESS_TOKEN_KEY, tokenPair.accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, tokenPair.refreshToken)
    syncUserFromToken()
  }

  /** F5 새로고침 시 localStorage → Pinia 복구 */
  function hydrate() {
    const storedAccess = localStorage.getItem(ACCESS_TOKEN_KEY)
    const storedRefresh = localStorage.getItem(REFRESH_TOKEN_KEY)
    if (storedAccess && storedRefresh) {
      accessToken.value = storedAccess
      refreshToken.value = storedRefresh
      syncUserFromToken()
    }
  }

  /**
   * 인터셉터 전용: Refresh Token으로 재발급
   * @returns {Promise<string>} 새 accessToken
   */
  async function refreshAccessToken() {
    const currentRefresh = refreshToken.value ?? localStorage.getItem(REFRESH_TOKEN_KEY)
    if (!currentRefresh) {
      throw new Error('유효하지 않은 리프레시 토큰입니다.')
    }
    const tokenPair = await authApi.refresh(currentRefresh)
    updateTokens(tokenPair)
    return tokenPair.accessToken
  }

  async function login(credentials) {
    const tokenPair = await authApi.login(credentials)
    updateTokens(tokenPair)
    return user.value
  }

  async function register(payload) {
    await authApi.register(payload)
  }

  async function logout() {
    try {
      if (accessToken.value) {
        await authApi.logout(client)
      }
    } catch {
      /* 서버 로그아웃 실패해도 클라이언트 세션은 제거 */
    } finally {
      resetClientAuthState()
      reset()
    }
  }

  /** 로그아웃·인증 만료 시 전역 상태·저장소 초기화 */
  function reset() {
    accessToken.value = null
    refreshToken.value = null
    user.value = null
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  }

  return {
    accessToken,
    refreshToken,
    user,
    isLoggedIn,
    hydrate,
    login,
    register,
    logout,
    refreshAccessToken,
    updateTokens,
    reset,
    syncUserFromToken,
  }
})
