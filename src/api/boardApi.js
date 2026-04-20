// src/api/boardApi.js
import client from './client.js'

function bnoPath(bno) {
  return `/boards/${encodeURIComponent(bno ?? '')}`
}

/**
 * @param {object} params — Spring Pageable: page (0-based), size, sort (optional, 예: id,desc)
 */
export async function fetchBoards(params) {
  const { data } = await client.get('/boards', { params })
  return data
}

/** GET /api/boards/{bno} */
export async function fetchBoard(bno) {
  const { data } = await client.get(bnoPath(bno))
  return data
}

/** POST /api/boards — 201 Created */
export async function createBoard(payload) {
  const { data } = await client.post('/boards', payload)
  return data
}

/** PUT /api/boards/{bno} */
export async function updateBoard(bno, payload) {
  const { data } = await client.put(bnoPath(bno), payload)
  return data
}

/** DELETE /api/boards/{bno} — 204 No Content */
export async function deleteBoard(bno) {
  await client.delete(bnoPath(bno))
}
