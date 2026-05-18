// src/utils/jwt.js — 외부 라이브러리 없이 JWT payload 파싱

/**
 * @param {string | null | undefined} token
 * @returns {Record<string, unknown> | null}
 */
export function parseJwtPayload(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length < 2) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const json = atob(padded)
    return JSON.parse(json)
  } catch {
    return null
  }
}

/**
 * @param {string | null | undefined} accessToken
 * @returns {{ mid: string, mname: string, role: string } | null}
 */
export function userFromAccessToken(accessToken) {
  const payload = parseJwtPayload(accessToken)
  if (!payload) return null
  const mid = payload.sub ?? payload.mid
  if (mid == null || mid === '') return null
  return {
    mid: String(mid),
    mname: String(payload.mname ?? payload.name ?? ''),
    role: String(payload.role ?? ''),
  }
}
