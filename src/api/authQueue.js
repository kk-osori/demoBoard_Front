// src/api/authQueue.js — refresh 동시성·큐 (client ↔ store 순환 참조 방지)

let isRefreshing = false
let failedQueue = []

export function getIsRefreshing() {
  return isRefreshing
}

export function setIsRefreshing(value) {
  isRefreshing = value
}

export function enqueueFailedRequest(promiseHandlers) {
  failedQueue.push(promiseHandlers)
}

export function processQueue(error, token = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error)
    } else {
      resolve(token)
    }
  })
  failedQueue = []
}

export function resetClientAuthState() {
  const err = new Error('인증이 만료되었습니다.')
  processQueue(err, null)
  isRefreshing = false
}
