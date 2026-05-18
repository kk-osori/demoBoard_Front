<script setup>
// src/components/LoginForm.vue
import { ref } from 'vue'

defineProps({
  submitting: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['submit', 'cancel'])

const mid = ref('')
const mpw = ref('')

function onSubmit() {
  emit('submit', {
    mid: mid.value.trim(),
    mpw: mpw.value,
  })
}
</script>

<template>
  <form class="login-form" @submit.prevent="onSubmit">
    <div class="field">
      <label for="lf-mid">아이디</label>
      <input
        id="lf-mid"
        v-model="mid"
        type="text"
        required
        autocomplete="username"
        maxlength="50"
        placeholder="회원 아이디"
      />
    </div>
    <div class="field">
      <label for="lf-mpw">비밀번호</label>
      <input
        id="lf-mpw"
        v-model="mpw"
        type="password"
        required
        autocomplete="current-password"
        maxlength="100"
        placeholder="비밀번호"
      />
    </div>
    <div class="actions">
      <button type="submit" class="btn primary" :disabled="submitting || !mid.trim() || !mpw">
        {{ submitting ? '로그인 중…' : '로그인' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.login-form {
  max-width: 24rem;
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

input {
  width: 100%;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  font: inherit;
  background: var(--surface);
  color: inherit;
  box-sizing: border-box;
}

.actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  margin-top: 1.25rem;
}
</style>
