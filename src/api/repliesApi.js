// src/api/repliesApi.js
import client from './client.js'

function rnoPath(rno) {
  return `/replies/${encodeURIComponent(rno ?? '')}`
}

function boardRepliesPath(bno) {
  return `/replies/board/${encodeURIComponent(bno ?? '')}`
}

/** GET /api/replies/board/{bno} */
export async function fetchRepliesByBoard(bno) {
  const { data } = await client.get(boardRepliesPath(bno))
  return Array.isArray(data) ? data : []
}

/** GET /api/replies/{rno} */
export async function fetchReply(rno) {
  const { data } = await client.get(rnoPath(rno))
  return data
}

/** POST /api/replies — 201 Created */
export async function createReply(payload) {
  const { data } = await client.post('/replies', payload)
  return data
}

/** PUT /api/replies/{rno} */
export async function updateReply(rno, payload) {
  const { data } = await client.put(rnoPath(rno), payload)
  return data
}

/** DELETE /api/replies/{rno} — 204 No Content */
export async function deleteReply(rno) {
  await client.delete(rnoPath(rno))
}
