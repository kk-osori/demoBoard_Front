<script setup>
// src/views/BoardDetailView.vue
import { computed, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useBoardStore } from '../stores/boardStore.js'
import { useAuthStore } from '../stores/authStore.js'
import * as repliesApi from '../api/repliesApi.js'
import BoardForm from '../components/BoardForm.vue'

const props = defineProps({
  bno: {
    type: String,
    required: true,
  },
})

const router = useRouter()
const route = useRoute()
const boardStore = useBoardStore()
const authStore = useAuthStore()
const { detail, loading, error } = storeToRefs(boardStore)
const { user } = storeToRefs(authStore)

const editing = ref(false)
const replies = ref([])
const repliesLoading = ref(false)
const repliesError = ref(null)
const replySubmitting = ref(false)
const replyMode = ref('none') // 'none' | 'create' | 'edit'
const selectedReply = ref(null)
const replyWriter = ref('')
const replyContent = ref('')

const isReplyCreate = computed(() => replyMode.value === 'create')
const isReplyEdit = computed(() => replyMode.value === 'edit')
const isReplyListDisabled = computed(() => replyMode.value !== 'none' || replySubmitting.value)

watch(
  () => route.params.bno,
  async (bno) => {
    if (bno) {
      editing.value = false
      resetReplyForm()
      boardStore.clearError()
      await boardStore.loadDetail(bno)
      await loadReplies(bno)
    }
  },
  { immediate: true },
)

function goList() {
  boardStore.resetDetail()
  router.push({ name: 'BoardList' })
}

function startEdit() {
  editing.value = true
  boardStore.clearError()
}

function cancelEdit() {
  editing.value = false
  boardStore.loadDetail(props.bno)
}

function resetReplyForm() {
  replyMode.value = 'none'
  selectedReply.value = null
  replyWriter.value = ''
  replyContent.value = ''
}

async function loadReplies(bno) {
  if (bno == null || bno === '') {
    replies.value = []
    return
  }
  repliesLoading.value = true
  repliesError.value = null
  try {
    replies.value = await repliesApi.fetchRepliesByBoard(bno)
  } catch (e) {
    repliesError.value = e instanceof Error ? e.message : String(e)
    replies.value = []
  } finally {
    repliesLoading.value = false
  }
}

function startCreateReply() {
  repliesError.value = null
  replyMode.value = 'create'
  selectedReply.value = null
  replyWriter.value = user.value?.mid ?? ''
  replyContent.value = ''
}

function startEditReply(reply) {
  if (isReplyListDisabled.value || !reply) return
  repliesError.value = null
  replyMode.value = 'edit'
  selectedReply.value = reply
  // API 정의서: replyer/replyText 사용
  replyWriter.value = String(reply?.replyer ?? '')
  replyContent.value = String(reply?.replyText ?? '')
}

function resolveBoardNumber() {
  const num = Number(props.bno)
  return Number.isFinite(num) ? num : props.bno
}

async function saveReply() {
  if (!isReplyCreate.value) return
  const replyer = (user.value?.mid ?? replyWriter.value).trim()
  const replyText = replyContent.value.trim()
  if (!replyer || !replyText) {
    window.alert('로그인 후 댓글을 작성할 수 있습니다.')
    return
  }

  replySubmitting.value = true
  repliesError.value = null
  try {
    await repliesApi.createReply({
      bno: resolveBoardNumber(),
      replyText,
      replyer,
    })
    resetReplyForm()
    await loadReplies(props.bno)
  } catch (e) {
    repliesError.value = e instanceof Error ? e.message : String(e)
    window.alert(repliesError.value)
  } finally {
    replySubmitting.value = false
  }
}

async function updateCurrentReply() {
  if (!isReplyEdit.value) return
  const rno = selectedReply.value?.rno
  const replyText = replyContent.value.trim()
  if (rno == null || !replyText) return

  replySubmitting.value = true
  repliesError.value = null
  try {
    await repliesApi.updateReply(rno, { replyText })
    resetReplyForm()
    await loadReplies(props.bno)
  } catch (e) {
    repliesError.value = e instanceof Error ? e.message : String(e)
    window.alert(repliesError.value)
  } finally {
    replySubmitting.value = false
  }
}

async function deleteCurrentReply() {
  if (!isReplyEdit.value) return
  const rno = selectedReply.value?.rno
  if (rno == null) return
  const ok = window.confirm('이 댓글을 삭제할까요?')
  if (!ok) return

  replySubmitting.value = true
  repliesError.value = null
  try {
    await repliesApi.deleteReply(rno)
    resetReplyForm()
    await loadReplies(props.bno)
  } catch (e) {
    repliesError.value = e instanceof Error ? e.message : String(e)
  } finally {
    replySubmitting.value = false
  }
}

async function onUpdate(payload) {
  try {
    await boardStore.update(props.bno, payload)
    editing.value = false
  } catch {
    /* store.error 설정됨 */
  }
}

async function onDelete() {
  if (!detail.value) return
  const ok = window.confirm('이 게시글을 삭제할까요?')
  if (!ok) return
  try {
    await boardStore.remove(props.bno)
    router.push({ name: 'BoardList' })
  } catch {
    /* store.error */
  }
}
</script>

<template>
  <div class="view">
    <header class="view-header">
      <h1>게시글</h1>
      <div class="actions">
        <button type="button" class="btn ghost" @click="goList">목록</button>
        <template v-if="detail && !editing">
          <button type="button" class="btn secondary" @click="startEdit">수정</button>
          <button type="button" class="btn danger" @click="onDelete">삭제</button>
        </template>
      </div>
    </header>

    <p v-if="loading && !detail" class="muted">불러오는 중…</p>
    <p v-else-if="error" class="banner error">{{ error }}</p>

    <template v-else-if="detail">
      <BoardForm
        v-if="editing"
        mode="edit"
        :initial="detail"
        :submitting="loading"
        @submit="onUpdate"
        @cancel="cancelEdit"
      />
      <article v-else class="detail">
        <h2 class="title">{{ detail.title }}</h2>
        <p class="meta muted small">
          {{ detail.writerName ?? detail.writer ?? detail.memberName ?? '—' }}
          ·
          {{ detail.createdAt ?? detail.regDate ?? '—' }}
        </p>
        <div class="body">{{ detail.content }}</div>
      </article>

      <section class="replies">
        <header class="replies-header">
          <h3>댓글</h3>
          <button
            v-if="replyMode === 'none'"
            type="button"
            class="btn secondary"
            :disabled="repliesLoading || replySubmitting"
            @click="startCreateReply"
          >
            추가
          </button>
        </header>

        <p v-if="repliesError" class="banner error">{{ repliesError }}</p>
        <p v-if="repliesLoading" class="muted">댓글 불러오는 중…</p>

        <ul v-else class="reply-list" :class="{ disabled: isReplyListDisabled }">
          <li v-if="!replies.length" class="reply-empty muted">등록된 댓글이 없습니다.</li>
          <li v-for="(item, idx) in replies" :key="item?.rno ?? `reply-${idx}`" class="reply-item">
            <button
              type="button"
              class="reply-item-btn"
              :disabled="isReplyListDisabled"
              @click="startEditReply(item)"
            >
              <p class="reply-content">{{ item?.replyText ?? '' }}</p>
              <p class="reply-meta muted">
                {{ item?.replyer ?? '—' }} · {{ item?.regDate ?? '—' }}
              </p>
            </button>
          </li>
        </ul>

        <form
          v-if="replyMode !== 'none'"
          class="reply-form"
          @submit.prevent="isReplyCreate ? saveReply() : updateCurrentReply()"
        >
          <div v-if="isReplyCreate" class="field">
            <label>작성자</label>
            <p class="muted writer-readonly">{{ user?.mname || user?.mid || '—' }}</p>
          </div>
          <div class="field">
            <label for="reply-content">댓글 내용</label>
            <textarea
              id="reply-content"
              v-model="replyContent"
              rows="4"
              required
              :disabled="replySubmitting"
            />
          </div>

          <div class="actions">
            <button type="button" class="btn ghost" :disabled="replySubmitting" @click="resetReplyForm">
              취소
            </button>
            <button
              v-if="isReplyCreate"
              type="submit"
              class="btn primary"
              :disabled="replySubmitting || !replyContent.trim()"
            >
              {{ replySubmitting ? '저장 중…' : '저장' }}
            </button>
            <template v-else>
              <button
                type="submit"
                class="btn secondary"
                :disabled="replySubmitting || !replyContent.trim()"
              >
                {{ replySubmitting ? '수정 중…' : '수정' }}
              </button>
              <button type="button" class="btn danger" :disabled="replySubmitting" @click="deleteCurrentReply">
                {{ replySubmitting ? '삭제 중…' : '삭제' }}
              </button>
            </template>
          </div>
        </form>
      </section>
    </template>
  </div>
</template>

<style scoped>
.view-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

h1 {
  font-size: 1.25rem;
  margin: 0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.detail {
  max-width: 48rem;
  margin-bottom: 1.5rem;
}

.title {
  font-size: 1.2rem;
  margin: 0 0 0.5rem;
}

.meta {
  margin: 0 0 1rem;
}

.body {
  white-space: pre-wrap;
  line-height: 1.55;
}

.replies {
  max-width: 48rem;
  border-top: 1px solid var(--border);
  padding-top: 1rem;
}

.replies-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.replies-header h3 {
  margin: 0;
  font-size: 1rem;
}

.reply-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}

.reply-list.disabled {
  opacity: 0.65;
}

.reply-item + .reply-item {
  border-top: 1px solid var(--border);
}

.reply-item-btn {
  width: 100%;
  border: 0;
  background: transparent;
  text-align: left;
  padding: 0.75rem 0.9rem;
  color: inherit;
  cursor: pointer;
}

.reply-item-btn:hover:not(:disabled) {
  background: var(--hover);
}

.reply-item-btn:disabled {
  cursor: not-allowed;
}

.reply-content {
  margin: 0 0 0.3rem;
  white-space: pre-wrap;
}

.reply-meta {
  margin: 0;
  font-size: 0.85rem;
}

.reply-empty {
  padding: 0.75rem 0.9rem;
}

.reply-form {
  margin-top: 1rem;
  max-width: 40rem;
}

.field {
  margin-bottom: 0.85rem;
}

label {
  display: block;
  font-size: 0.85rem;
  font-weight: 600;
  margin-bottom: 0.35rem;
  color: var(--muted);
}

input,
textarea {
  width: 100%;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  font: inherit;
  background: var(--surface);
  color: inherit;
}

textarea {
  resize: vertical;
}

.writer-readonly {
  margin: 0;
  font-size: 0.95rem;
}
</style>
