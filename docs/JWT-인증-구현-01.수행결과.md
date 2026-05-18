## 1. Architectural Review

### API 정의서 vs 기존 구현 차이

|영역|기존|정의서 (변경 후)|
|---|---|---|
|인증|없음|`POST /auth/login`, `/signup`, `/refresh`, `/logout` + Bearer|
|게시글|인증 없음|모든 Board API에 `Authorization: Bearer` 필수|
|게시글 생성 body|`writerName`/`writer`|`writerMid` (로그인 사용자 ID)|
|댓글|동일 URL|인증 헤더 필수, `replyer`/`replyText` 유지|
|회원 등록|`POST /members`|`POST /auth/signup` (`mid`, `mpw`, `mname`, `email`)|
|오류 형식|부분 대응|`errorCode` (예: `UNAUTHORIZED`) 기반 401 처리|

### 적용한 구조

- `src/api/authApi.js`: 인증 전용 HTTP (인터셉터 루프 방지)
- `src/stores/authStore.js`: Pinia + `localStorage` (Access/Refresh), JWT에서 사용자 정보 복원
- `src/api/authQueue.js`: `isRefreshing` / `failedQueue` (client ↔ store 순환 참조 분리)
- `src/api/client.js`: Request Bearer 삽입, Response 401 + `UNAUTHORIZED` 시 refresh·큐잉·재시도
- `src/router/index.js`: `meta.requiresAuth` / `meta.guestOnly` 가드
- `src/main.js`: 앱 기동 시 `hydrate()`로 F5 복구

> 회원 목록/상세(`/members`)는 정의서에 없으나, 기존 화면 유지를 위해 JWT가 자동 부착되도록 두었습니다. 가입만 `/auth/signup`으로 전환했습니다.

---

## 2. Token Flow Sequence
![[Pasted image 20260515205949.png]]



---

## 3. Modified Code (핵심 파일)

전체 소스는 워크스페이스에 반영되어 있습니다. 인터셉터·인증 핵심만 인용합니다.

신규: `src/stores/authStore.js`, `src/api/authApi.js`, `src/api/authQueue.js`, `src/utils/jwt.js`, `src/components/LoginForm.vue`, `src/views/LoginView.vue`

수정: `src/api/client.js`, `src/router/index.js`, `src/main.js`, `src/App.vue`, `BoardForm.vue`, `MemberForm.vue`, `memberStore.js`, `memberApi.js`, `BoardFormView.vue`, `BoardDetailView.vue`, `MemberFormView.vue`, `MemberListView.vue`

### `src/api/client.js` — Request Queuing + Refresh

// src/api/client.js — Axios 인스턴스 + JWT 인터셉터(요청 큐잉·토큰 갱신)

import axios from 'axios'

import { useAuthStore } from '../stores/authStore.js'

import {

getIsRefreshing,

setIsRefreshing,

enqueueFailedRequest,

processQueue,

resetClientAuthState,

} from './authQueue.js'

export { resetClientAuthState }

const client = axios.create({

baseURL: 'http://localhost:8080/api',

headers: {

'Content-Type': 'application/json',

},

withCredentials: true,

})

// ... request interceptor: Bearer 자동 삽입 ...

// response interceptor: 401 UNAUTHORIZED → refresh + 큐 재시도 / 실패 시 forceLogout

### `src/stores/authStore.js` — 토큰·hydrate·refresh

// Access/Refresh localStorage + Pinia, updateTokens, hydrate, refreshAccessToken, reset

---

## 4. Usage Guide

1. 회원가입: `/members/new` → `mid`, `mpw`, `mname`, `email` → `POST /api/auth/signup` → 로그인 페이지로 이동
2. 로그인: `/login` → `POST /api/auth/login` → 토큰 저장 → `redirect` 쿼리 또는 `/boards`
3. 게시판/댓글: 로그인 후 모든 API에 Bearer 자동 첨부
4. 글쓰기: `/boards/new` — `writerMid`는 로그인 사용자 `mid`에서 자동 설정
5. 토큰 만료: 백그라운드에서 `/auth/refresh` 후 실패한 요청 일괄 재시도
6. 로그아웃: 헤더 로그아웃 → `POST /auth/logout` + 큐 비우기 + 스토어·localStorage 초기화
7. F5: `main.js`의 `hydrate()`로 `isLoggedIn` 복구

---

## 5. Security Review

### 장점

- Access/Refresh 분리 + Refresh 로테이션 대응
- 401 시 단일 refresh + 요청 큐로 thundering herd 방지
- refresh 실패 시 즉시 세션 파기·로그인 유도
- 라우트 가드로 UI 단 비인가 접근 차단
- `withCredentials: true`로 쿠키 기반 확장 여지 확보

### 잠재적 위험

- localStorage XSS: 토큰이 JS에서 읽히므로 XSS에 취약 → CSP, 입력 이스케이프, 의존성 점검 필요
- Access Token in localStorage: 정의서/요구사항에 따른 선택이나, 더 강한 보안은 HttpOnly 쿠키 + CSRF 대책 검토
- JWT 디코딩만으로 사용자 정보 표시: 서명 검증은 서버만 수행; 클라이언트 payload는 표시용
- `/members` API: 정의서 미포함 — 백엔드 스펙 확인 필요

---

`npm run build` 성공을 확인했습니다. 백엔드(`http://localhost:8080`) 실행 후 로그인 → 게시글/댓글 흐름을 한 번 검증해 보시면 됩니다.