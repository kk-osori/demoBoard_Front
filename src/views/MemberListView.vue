<script setup>
// src/views/MemberListView.vue
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useMemberStore } from '../stores/memberStore.js'

const router = useRouter()
const memberStore = useMemberStore()
const { list, loading, error } = storeToRefs(memberStore)

onMounted(() => {
  memberStore.clearError()
  memberStore.loadList()
})

function goNew() {
  router.push({ name: 'MemberNew' })
}

function goDetail(mid) {
  router.push({ name: 'MemberDetail', params: { mid: String(mid) } })
}
</script>

<template>
  <div class="view">
    <header class="view-header">
      <h1>회원</h1>
      <button type="button" class="btn primary" @click="goNew">회원 등록</button>
    </header>

    <p v-if="error" class="banner error">{{ error }}</p>

    <div v-if="loading" class="muted">불러오는 중…</div>
    <table v-else-if="list.length" class="table">
      <thead>
        <tr>
          <th class="col-id">ID</th>
          <th>이름</th>
          <th>이메일</th>
          <th class="col-extra">비고</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in list" :key="row.mid" class="clickable" @click="goDetail(row.mid)">
          <td class="num">{{ row.mid }}</td>
          <td>{{ row.name ?? row.mname ?? '—' }}</td>
          <td>{{ row.email ?? '—' }}</td>
          <td class="muted small">{{ row.phone ?? row.role ?? '' }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else class="muted">등록된 회원이 없습니다.</p>
  </div>
</template>

<style scoped>
.view-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

h1 {
  font-size: 1.35rem;
  font-weight: 700;
  margin: 0;
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.95rem;
}

th,
td {
  text-align: left;
  padding: 0.65rem 0.75rem;
  border-bottom: 1px solid var(--border);
}

th {
  font-weight: 600;
  color: var(--muted);
  font-size: 0.8rem;
  text-transform: uppercase;
}

.clickable {
  cursor: pointer;
}

.clickable:hover {
  background: var(--hover);
}

.col-id {
  width: 4rem;
}

.col-extra {
  width: 10rem;
}

.num {
  font-variant-numeric: tabular-nums;
}

.small {
  font-size: 0.85rem;
}
</style>
