// src/stores/boardStore.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as boardApi from '../api/boardApi.js'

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

export const useBoardStore = defineStore('board', () => {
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
      const raw = await boardApi.fetchBoards({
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

  async function loadDetail(bno) {
    loading.value = true
    error.value = null
    try {
      detail.value = await boardApi.fetchBoard(bno)
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      detail.value = null
    } finally {
      loading.value = false
    }
  }

  async function create(payload) {
    loading.value = true
    error.value = null
    try {
      const created = await boardApi.createBoard(payload)
      await loadList({ page: 0 })
      return created
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      throw e
    } finally {
      loading.value = false
    }
  }

  async function update(bno, payload) {
    loading.value = true
    error.value = null
    try {
      const updated = await boardApi.updateBoard(bno, payload)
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

  async function remove(bno) {
    loading.value = true
    error.value = null
    try {
      await boardApi.deleteBoard(bno)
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
