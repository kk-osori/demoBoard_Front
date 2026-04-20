<script setup>
// src/components/MemberForm.vue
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

const mid = ref('')
const password = ref('')
const name = ref('')
const email = ref('')

watch(
  () => props.initial,
  (val) => {
    mid.value = val?.mid ?? ''
    password.value = ''
    name.value = val?.name ?? val?.mname ?? ''
    email.value = val?.email ?? ''
  },
  { immediate: true },
)

function onSubmit() {
  if (props.mode === 'create') {
    const payload = {
      mid: mid.value.trim(),
      password: password.value,
      name: name.value.trim(),
    }
    const e = email.value.trim()
    if (e) payload.email = e
    emit('submit', payload)
    return
  }
  const payload = {}
  const n = name.value.trim()
  const e = email.value.trim()
  if (n !== '') payload.name = n
  if (e !== '') payload.email = e
  if (password.value !== '') payload.password = password.value
  emit('submit', payload)
}
</script>

<template>
  <form class="form" @submit.prevent="onSubmit">
    <div v-if="mode === 'create'" class="field">
      <label for="mf-mid">회원 ID (mid) <span class="req">*</span></label>
      <input id="mf-mid" v-model="mid" type="text" required autocomplete="username" />
    </div>
    <div class="field">
      <label for="mf-pw">{{ mode === 'create' ? '비밀번호' : '비밀번호 (변경 시에만 입력)' }} <span v-if="mode === 'create'" class="req">*</span></label>
      <input
        id="mf-pw"
        v-model="password"
        type="password"
        :required="mode === 'create'"
        autocomplete="new-password"
      />
    </div>
    <div class="field">
      <label for="mf-name">이름 <span class="req">*</span></label>
      <input id="mf-name" v-model="name" type="text" required autocomplete="name" />
    </div>
    <div class="field">
      <label for="mf-email">이메일</label>
      <input id="mf-email" v-model="email" type="email" autocomplete="email" />
    </div>
    <div class="actions">
      <button type="button" class="btn ghost" :disabled="submitting" @click="$emit('cancel')">취소</button>
      <button type="submit" class="btn primary" :disabled="submitting">
        {{ submitting ? '처리 중…' : mode === 'create' ? '등록' : '저장' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.form {
  max-width: 28rem;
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

.req {
  color: var(--danger, #c62828);
}

input {
  width: 100%;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  font: inherit;
  background: var(--surface);
  color: inherit;
}

.actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  margin-top: 1.25rem;
}
</style>
