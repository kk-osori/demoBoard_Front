// src/api/authApi.js — 인증 API (정의서 §1 Auth)
import axios from 'axios'

const API_BASE = 'http://localhost:8080/api'

/** 인터셉터·토큰 갱신 루프 방지용 전용 클라이언트 */
const authClient = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

/**
 * POST /api/auth/login
 * @param {{ mid: string, mpw: string }} payload
 */
export async function login(payload) {
  const { data } = await authClient.post('/auth/login', payload)
  return data
}

/**
 * POST /api/auth/signup — 201 Created (빈 본문)
 * @param {{ mid: string, mpw: string, mname: string, email?: string }} payload
 */
export async function register(payload) {
  await authClient.post('/auth/signup', payload)
}

/**
 * POST /api/auth/refresh — 토큰 로테이션
 * @param {string} refreshToken
 */
export async function refresh(refreshToken) {
  const { data } = await authClient.post('/auth/refresh', { refreshToken })
  return data
}

/**
 * POST /api/auth/logout — 204 (Authorization 필요, client.js 경유)
 * @param {import('axios').AxiosInstance} client
 */
export async function logout(client) {
  await client.post('/auth/logout')
}
