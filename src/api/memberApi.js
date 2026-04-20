// src/api/memberApi.js
import client from './client.js'

function midPath(mid) {
  return `/members/${encodeURIComponent(mid ?? '')}`
}

/**
 * @param {object} params — Spring Pageable: page (0-based), size, sort (optional)
 */
export async function fetchMembers(params) {
  const { data } = await client.get('/members', { params })
  return data
}

/** GET /api/members/{mid} */
export async function fetchMember(mid) {
  const { data } = await client.get(midPath(mid))
  return data
}

/** POST /api/members — 201 Created */
export async function createMember(payload) {
  const { data } = await client.post('/members', payload)
  return data
}

/** PUT /api/members/{mid} */
export async function updateMember(mid, payload) {
  const { data } = await client.put(midPath(mid), payload)
  return data
}

/** DELETE /api/members/{mid} — 204 No Content */
export async function deleteMember(mid) {
  await client.delete(midPath(mid))
}
