<script setup>
// src/components/BoardForm.vue
import { ref, watch } from 'vue'

const props = defineProps({
  /** 'create' | 'edit' */
  mode: {
    type: String,
    default: 'create',
  },
  initial: {
    type: Object,
    default: null,
  },
  submitting: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['submit', 'cancel'])

const title = ref('')
const content = ref('')
const writerName = ref('')

watch(
  () => props.initial,
  (val) => {
    title.value = val?.title ?? ''
    content.value = val?.content ?? ''
    writerName.value = val?.writerName ?? val?.writer ?? ''
  },
  { immediate: true },
)

function onSubmit() {
  const payload = {
    title: title.value.trim(),
    content: content.value,
  }
  const w = writerName.value.trim()
  if (w) {
    payload.writerName = w
    payload.writer = w
  }
  emit('submit', payload)
}
</script>

<template>
  <form class="board-form" @submit.prevent="onSubmit">
    <div v-if="mode === 'create'" class="field">
      <label for="bf-writer">작성자</label>
      <input id="bf-writer" v-model="writerName" type="text" autocomplete="off" placeholder="선택" />
    </div>
    <div class="field">
      <label for="bf-title">제목</label>
      <input id="bf-title" v-model="title" type="text" required autocomplete="off" />
    </div>
    <div class="field">
      <label for="bf-content">내용</label>
      <textarea id="bf-content" v-model="content" rows="10" required />
    </div>
    <div class="actions">
      <button type="button" class="btn ghost" :disabled="submitting" @click="emit('cancel')">취소</button>
      <button type="submit" class="btn primary" :disabled="submitting">
        {{ submitting ? '저장 중…' : mode === 'create' ? '등록' : '수정' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.board-form {
  max-width: 40rem;
}

.field {
  margin-bottom: 1rem;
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
  min-height: 8rem;
}

.actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  margin-top: 1.25rem;
}
</style>
