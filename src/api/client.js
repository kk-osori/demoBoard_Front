// src/api/client.js — Axios 인스턴스 + JWT 인터셉터(요청 큐잉·토큰 갱신)
import axios from 'axios'
import { useAuthStore } from '../stores/authStore.js'
import {
  getIsRefreshing,
  setIsRefreshing,
  enqueueFailedRequest,
  processQueue,
  resetClientAuthState,
} from './authQueue.js'

export { resetClientAuthState }

const client = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

/** 인증 헤더를 붙이지 않는 경로 (로그인·가입·갱신) */
const AUTH_SKIP_PATHS = ['/auth/login', '/auth/signup', '/auth/refresh']

function shouldAttachToken(config) {
  const url = String(config?.url ?? '')
  return !AUTH_SKIP_PATHS.some((path) => url.includes(path))
}

function formatErrorMessage(data) {
  if (data == null) return null
  if (typeof data === 'string') return data
  if (data.message) return Array.isArray(data.message) ? data.message.join(', ') : String(data.message)
  if (data.error) return String(data.error)
  if (data.fieldErrors && typeof data.fieldErrors === 'object') {
    return Object.entries(data.fieldErrors)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ')
  }
  if (Array.isArray(data.errors)) {
    return data.errors
      .map((e) => (typeof e === 'string' ? e : e?.defaultMessage || e?.message))
      .filter(Boolean)
      .join(', ')
  }
  return null
}

const STATUS_FALLBACKS = {
  400: '입력값을 확인해 주세요.',
  401: '인증에 실패했습니다.',
  403: '권한이 없습니다.',
  409: '요청을 처리할 수 없습니다. 중복되거나 참조 무결성에 위배될 수 있습니다.',
  500: '서버 오류가 발생했습니다.',
}

function fallback404Message(config) {
  const url = String(config?.url ?? '')
  if (url.includes('/boards')) return '게시글을 찾을 수 없습니다.'
  if (url.includes('/members')) return '요청한 회원을 찾을 수 없습니다.'
  if (url.includes('/replies')) return '요청한 댓글을 찾을 수 없습니다.'
  return '요청한 리소스를 찾을 수 없습니다.'
}

/** 강제 로그아웃 후 로그인 화면 이동 */
async function forceLogout() {
  resetClientAuthState()
  const authStore = useAuthStore()
  authStore.reset()
  try {
    const { default: router } = await import('../router/index.js')
    if (router.currentRoute.value?.name !== 'Login') {
      const redirect = router.currentRoute.value?.fullPath
      await router.push({
        name: 'Login',
        query: redirect && redirect !== '/login' ? { redirect } : {},
      })
    }
  } catch {
    window.location.href = '/login'
  }
}

// ——— Request: Bearer 토큰 자동 삽입 ———
client.interceptors.request.use(
  (config) => {
    if (!shouldAttachToken(config)) return config
    const authStore = useAuthStore()
    const token = authStore.accessToken
    if (token) {
      config.headers = config.headers ?? {}
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// ——— Response: 401 UNAUTHORIZED → refresh + 큐잉 재시도 ———
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status
    const responseData = error.response?.data
    const errorCode = responseData?.errorCode

    const isUnauthorized =
      status === 401 && errorCode === 'UNAUTHORIZED' && originalRequest != null

    const isRefreshRequest = String(originalRequest?.url ?? '').includes('/auth/refresh')
    const isLoginRequest = String(originalRequest?.url ?? '').includes('/auth/login')

    if (isUnauthorized && !originalRequest._retry && !isRefreshRequest && !isLoginRequest) {
      if (getIsRefreshing()) {
        // refresh 진행 중: 큐에 적재 후 토큰 수령 시 재시도
        return new Promise((resolve, reject) => {
          enqueueFailedRequest({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers = originalRequest.headers ?? {}
            originalRequest.headers.Authorization = `Bearer ${token}`
            return client(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      setIsRefreshing(true)

      try {
        const authStore = useAuthStore()
        const newAccessToken = await authStore.refreshAccessToken()
        processQueue(null, newAccessToken)
        originalRequest.headers = originalRequest.headers ?? {}
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        return client(originalRequest)
      } catch (refreshError) {
        // 재발급 실패(Refresh 만료 등): 큐 reject + 즉시 로그아웃
        processQueue(refreshError, null)
        await forceLogout()
        const message =
          formatErrorMessage(error.response?.data) ||
          (refreshError instanceof Error ? refreshError.message : '인증이 만료되었습니다.')
        return Promise.reject(new Error(message))
      } finally {
        setIsRefreshing(false)
      }
    }

    // refresh/login 자체 401 → 재시도 없이 로그아웃
    if (isUnauthorized && (isRefreshRequest || originalRequest?._retry)) {
      await forceLogout()
    }

    const fromBody = formatErrorMessage(responseData)
    const statusFallback =
      (status != null && STATUS_FALLBACKS[status]) ||
      (status === 404 ? fallback404Message(originalRequest) : null)
    const fallback = statusFallback ?? error.message ?? '요청 처리 중 오류가 발생했습니다.'
    const message = fromBody || fallback
    return Promise.reject(new Error(message))
  },
)

export default client
