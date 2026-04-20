<script setup>
// src/components/BoardList.vue
defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['select'])
</script>

<template>
  <div class="board-list">
    <div v-if="loading" class="muted">불러오는 중…</div>
    <table v-else-if="items.length" class="table">
      <thead>
        <tr>
          <th class="col-id">번호</th>
          <th>제목</th>
          <th class="col-author">작성자</th>
          <th class="col-date">작성일</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in items" :key="row.bno" class="clickable" @click="$emit('select', row.bno)">
          <td class="num">{{ row.bno }}</td>
          <td>{{ row.title }}</td>
          <td>{{ row.writerName ?? row.writer ?? row.memberName ?? '—' }}</td>
          <td class="muted small">{{ row.createdAt ?? row.regDate ?? '—' }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else class="muted">게시글이 없습니다.</p>
  </div>
</template>

<style scoped>
.board-list {
  min-height: 4rem;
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
  letter-spacing: 0.02em;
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

.col-author {
  width: 8rem;
}

.col-date {
  width: 11rem;
}

.num {
  font-variant-numeric: tabular-nums;
}

.small {
  font-size: 0.85rem;
}
</style>
