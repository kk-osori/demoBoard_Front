// src/stores/memberStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as memberApi from '../api/memberApi.js'
import * as authApi from '../api/authApi.js'

function normalizePagePayload(data) {
  if (Array.isArray(data)) {
    return {
      content: data,
      totalElements: data.length,
      totalPages: 1,
      number: 0,
      size: data.length || 20,
    }
  }
  const pageable = data?.pageable
  return {
    content: Array.isArray(data?.content) ? data.content : [],
    totalElements: data?.totalElements ?? 0,
    totalPages: data?.totalPages ?? 0,
    number: data?.number ?? pageable?.pageNumber ?? 0,
    size: data?.size ?? pageable?.pageSize ?? 20,
  }
}

export const useMemberStore = defineStore('member', () => {
  const list = ref([])
  const detail = ref(null)
  const loading = ref(false)
  const error = ref(null)

  const page = ref(0)
  const size = ref(20)
  const totalElements = ref(0)
  const totalPages = ref(0)

  const currentPageDisplay = computed(() => page.value + 1)

  function clearError() {
    error.value = null
  }

  async function loadList(options = {}) {
    loading.value = true
    error.value = null
    try {
      const nextPage = options.page ?? page.value
      const nextSize = options.size ?? size.value
      const raw = await memberApi.fetchMembers({
        page: nextPage,
        size: nextSize,
        sort: options.sort,
      })
      const normalized = normalizePagePayload(raw)
      list.value = normalized.content
      page.value = normalized.number
      size.value = normalized.size
      totalElements.value = normalized.totalElements
      totalPages.value = normalized.totalPages
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      list.value = []
    } finally {
      loading.value = false
    }
  }

  async function loadDetail(mid) {
    loading.value = true
    error.value = null
    try {
      detail.value = await memberApi.fetchMember(mid)
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      detail.value = null
    } finally {
      loading.value = false
    }
  }

  /** POST /api/auth/signup — 201 Created */
  async function create(payload) {
    loading.value = true
    error.value = null
    try {
      await authApi.register(payload)
      return { mid: payload?.mid }
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      throw e
    } finally {
      loading.value = false
    }
  }

  async function update(mid, payload) {
    loading.value = true
    error.value = null
    try {
      const updated = await memberApi.updateMember(mid, payload)
      detail.value = updated
      await loadList({ page: page.value })
      return updated
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      throw e
    } finally {
      loading.value = false
    }
  }

  async function remove(mid) {
    loading.value = true
    error.value = null
    try {
      await memberApi.deleteMember(mid)
      detail.value = null
      await loadList({ page: page.value })
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      throw e
    } finally {
      loading.value = false
    }
  }

  function resetDetail() {
    detail.value = null
  }

  return {
    list,
    detail,
    loading,
    error,
    page,
    size,
    totalElements,
    totalPages,
    currentPageDisplay,
    clearError,
    loadList,
    loadDetail,
    create,
    update,
    remove,
    resetDetail,
  }
})
