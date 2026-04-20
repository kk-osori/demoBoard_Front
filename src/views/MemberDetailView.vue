<script setup>
// src/views/MemberDetailView.vue
import { ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useMemberStore } from '../stores/memberStore.js'
import MemberForm from '../components/MemberForm.vue'

const props = defineProps({
  mid: {
    type: String,
    required: true,
  },
})

const router = useRouter()
const route = useRoute()
const memberStore = useMemberStore()
const { detail, loading, error } = storeToRefs(memberStore)

const editing = ref(false)

watch(
  () => route.params.mid,
  (mid) => {
    if (mid) {
      editing.value = false
      memberStore.clearError()
      memberStore.loadDetail(mid)
    }
  },
  { immediate: true },
)

function goList() {
  memberStore.resetDetail()
  router.push({ name: 'MemberList' })
}

function startEdit() {
  editing.value = true
  memberStore.clearError()
}

function cancelEdit() {
  editing.value = false
  memberStore.loadDetail(props.mid)
}

async function onUpdate(payload) {
  try {
    await memberStore.update(props.mid, payload)
    editing.value = false
  } catch {
    /* store.error */
  }
}

async function onDelete() {
  if (!detail.value) return
  const ok = window.confirm('이 회원을 삭제할까요?')
  if (!ok) return
  try {
    await memberStore.remove(props.mid)
    router.push({ name: 'MemberList' })
  } catch {
    /* store.error */
  }
}
</script>

<template>
  <div class="view">
    <header class="view-header">
      <h1>회원 상세</h1>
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
      <MemberForm
        v-if="editing"
        mode="edit"
        :initial="detail"
        :submitting="loading"
        @submit="onUpdate"
        @cancel="cancelEdit"
      />
      <dl v-else class="detail">
        <dt>회원 ID</dt>
        <dd>{{ detail.mid }}</dd>
        <dt>이름</dt>
        <dd>{{ detail.name ?? detail.mname ?? '—' }}</dd>
        <dt>이메일</dt>
        <dd>{{ detail.email ?? '—' }}</dd>
        <template v-if="detail.phone">
          <dt>전화</dt>
          <dd>{{ detail.phone }}</dd>
        </template>
        <template v-if="detail.role">
          <dt>역할</dt>
          <dd>{{ detail.role }}</dd>
        </template>
        <template v-if="detail.createdAt">
          <dt>등록일</dt>
          <dd>{{ detail.createdAt }}</dd>
        </template>
      </dl>
    </template>
  </div>
</template>

<style scoped>
.view-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

h1 {
  font-size: 1.25rem;
  margin: 0;
}

.detail {
  display: grid;
  grid-template-columns: 7rem 1fr;
  gap: 0.5rem 1rem;
  max-width: 32rem;
  margin: 0;
}

dt {
  margin: 0;
  font-weight: 600;
  color: var(--muted);
  font-size: 0.85rem;
}

dd {
  margin: 0;
}
</style>
