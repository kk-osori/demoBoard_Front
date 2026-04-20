// src/api/client.js
import axios from 'axios'

const client = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

function formatErrorMessage(data) {
  if (data == null) return null
  if (typeof data === 'string') return data
  if (data.message) return Array.isArray(data.message) ? data.message.join(', ') : String(data.message)
  if (data.error) return String(data.error)
  if (Array.isArray(data.errors)) {
    return data.errors
      .map((e) => (typeof e === 'string' ? e : e?.defaultMessage || e?.message))
      .filter(Boolean)
      .join(', ')
  }
  return null
}

/** 본문에 message가 없을 때만 사용 (정의서 예시와 맞춤) */
const STATUS_FALLBACKS = {
  400: '입력값이 유효하지 않습니다.',
  409: '이미 존재하는 회원 아이디입니다.',
  500: '서버 오류가 발생했습니다.',
}

function fallback404Message(config) {
  const url = String(config?.url ?? '')
  if (url.includes('/boards')) return '요청한 게시글을 찾을 수 없습니다.'
  if (url.includes('/members')) return '요청한 회원을 찾을 수 없습니다.'
  if (url.includes('/replies')) return '요청한 댓글을 찾을 수 없습니다.'
  return '요청한 리소스를 찾을 수 없습니다.'
}

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const fromBody = formatErrorMessage(error.response?.data)
    const statusFallback =
      (status != null && STATUS_FALLBACKS[status]) ||
      (status === 404 ? fallback404Message(error.config) : null)
    const fallback = statusFallback ?? error.message ?? '요청 처리 중 오류가 발생했습니다.'
    const message = fromBody || fallback
    return Promise.reject(new Error(message))
  },
)

export default client
