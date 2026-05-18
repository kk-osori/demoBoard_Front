# Demoboard Vue.js — JWT 인증 구현 수행결과 요약

| 항목 | 내용 |
|------|------|
| 작업 일자 | 2026-05-15 |
| 기준 문서 | `docs/04-backend-api.md` |
| 프로젝트 | demoboard-vue-app |
| 빌드 검증 | `npm run build` 성공 |

---

## 1. 작업 개요

API 정의서(`docs/04-backend-api.md`)를 기준으로 Vue 3 + Pinia + Axios + Vue Router 프로젝트에 **JWT(Access/Refresh) 기반 인증**을 이식했습니다.  
기존 디렉터리 구조(`src/api`, `src/stores`, `src/views`, `src/components`, `src/router`)는 유지했으며, 추가 라이브러리 없이 구현했습니다.

### 핵심 목표 달성 여부

| 목표 | 상태 |
|------|------|
| Bearer 토큰 자동 첨부 | ✅ `src/api/client.js` Request Interceptor |
| 401 `UNAUTHORIZED` 시 토큰 갱신 + 요청 큐잉 | ✅ `authQueue.js` + Response Interceptor |
| Refresh 실패 시 로그아웃·로그인 리다이렉트 | ✅ `forceLogout()` |
| Pinia + localStorage 토큰 관리 | ✅ `src/stores/authStore.js` |
| 라우트 가드 (`requiresAuth` / `guestOnly`) | ✅ `src/router/index.js` |
| F5 새로고침 시 세션 복구 (hydrate) | ✅ `src/main.js` |
| 게시글·댓글·회원가입 API 정합성 | ✅ (회원 CRUD는 정의서 외, JWT만 자동 부착) |

---

## 2. Architectural Review — API 정의서 vs 기존 구현

### 2.1 주요 차이점

| 영역 | 기존 구현 | API 정의서 (적용 후) |
|------|-----------|----------------------|
| **인증** | 없음 | `POST /api/auth/login`, `/signup`, `/refresh`, `/logout` |
| **게시글** | 인증 헤더 없음 | 모든 Board API에 `Authorization: Bearer {accessToken}` 필수 |
| **게시글 생성 Body** | `writerName`, `writer` | `writerMid` (로그인 사용자 ID) |
| **댓글** | URL 동일 | 인증 필수, `replyer`, `replyText` 유지 |
| **회원 등록** | `POST /api/members` | `POST /api/auth/signup` (`mid`, `mpw`, `mname`, `email`) |
| **오류 응답** | `message` 위주 | `errorCode` (예: `UNAUTHORIZED`) 기반 401 처리 |

### 2.2 적용 아키텍처

```
src/
├── api/
│   ├── authApi.js      ← 인증 전용 HTTP (인터셉터 루프 방지)
│   ├── authQueue.js    ← isRefreshing, failedQueue (순환 참조 분리)
│   ├── client.js       ← Bearer 삽입, 401 처리, 큐잉 재시도
│   ├── boardApi.js     ← 변경 최소 (인증은 client가 처리)
│   ├── repliesApi.js
│   └── memberApi.js    ← createMember 제거, signup은 authApi 경유
├── stores/
│   └── authStore.js    ← 토큰·사용자·login/logout/refresh/hydrate
├── utils/
│   └── jwt.js          ← JWT payload 파싱 (외부 라이브러리 없음)
├── components/
│   └── LoginForm.vue
├── views/
│   └── LoginView.vue
├── router/index.js     ← Navigation Guard
└── main.js             ← hydrate()
```

### 2.3 정의서에 없는 API (유지 정책)

- **`/api/members` 목록·상세·수정·삭제**: 정의서 §4에 Member CRUD 미포함.
- **조치**: 기존 화면 유지, JWT는 `client.js` 인터셉터로 자동 부착.
- **회원가입만** `POST /api/auth/signup`으로 전환.

---

## 3. Token Flow Sequence

### 3.1 정상 API 요청

1. UI → Store/API → `client` Request Interceptor  
2. `authStore.accessToken` → `Authorization: Bearer <token>` 삽입  
3. 백엔드 응답 → UI

### 3.2 Access Token 만료 (401 + `errorCode: UNAUTHORIZED`)

1. API 요청 → **401 UNAUTHORIZED**  
2. `isRefreshing === false` 이면:
   - `setIsRefreshing(true)`
   - `authStore.refreshAccessToken()` → `POST /api/auth/refresh` `{ refreshToken }`
   - 성공 시 `updateTokens()` (Access/Refresh 로테이션 + localStorage)
   - `processQueue(null, newAccessToken)` → 대기 요청 일괄 resolve
   - 실패한 원 요청 재시도  
3. `isRefreshing === true` 인 동시 요청은:
   - `enqueueFailedRequest({ resolve, reject })`
   - refresh 완료 후 token 수령 → 각 요청 재시도  

### 3.3 Refresh 실패 (Retry Limit)

1. refresh 중에도 401 또는 Refresh Token 무효  
2. `processQueue(error)` → 대기 중 모든 요청 **reject** (무한 펜딩 방지)  
3. `resetClientAuthState()` + `authStore.reset()`  
4. `/login` 리다이렉트 (`redirect` 쿼리에 이전 경로 보존)

### 3.4 로그아웃

1. `POST /api/auth/logout` (Bearer Access)  
2. `resetClientAuthState()` — failedQueue 비우기  
3. `authStore.reset()` — Pinia + localStorage 초기화  
4. 로그인 페이지 이동

### 3.5 F5 새로고침 (Hydration)

1. `main.js` → `authStore.hydrate()`  
2. `localStorage`에서 Access/Refresh 읽기  
3. JWT payload에서 `mid`, `mname`, `role` 복원 → `isLoggedIn` 동기화  

---

## 4. 변경·신규 파일 목록

### 4.1 신규 생성

| 파일 | 역할 |
|------|------|
| `src/api/authApi.js` | login, register(signup), refresh, logout |
| `src/api/authQueue.js` | refresh 동시성 제어, failedQueue |
| `src/stores/authStore.js` | 인증 상태·토큰·hydrate·refresh |
| `src/utils/jwt.js` | JWT payload 파싱, 사용자 정보 추출 |
| `src/components/LoginForm.vue` | 로그인 폼 (`mid`, `mpw`) |
| `src/views/LoginView.vue` | 로그인 페이지 |

### 4.2 수정

| 파일 | 주요 변경 |
|------|-----------|
| `src/api/client.js` | Bearer 삽입, 401 큐잉·refresh, 에러 메시지 정합 |
| `src/router/index.js` | `/login` 라우트, `requiresAuth` / `guestOnly` 가드 |
| `src/main.js` | Pinia 후 `hydrate()` |
| `src/App.vue` | 로그인/로그아웃 UI, 사용자명 표시 |
| `src/components/BoardForm.vue` | `writerMid` 자동 (로그인 사용자) |
| `src/components/MemberForm.vue` | `mpw`, `mname` 필드 (signup 정합) |
| `src/stores/memberStore.js` | `create()` → `authApi.register()` |
| `src/api/memberApi.js` | `createMember` 제거 |
| `src/views/BoardFormView.vue` | `writerMid` 검증, 에러 alert |
| `src/views/BoardDetailView.vue` | 댓글 `replyer` 로그인 사용자, alert |
| `src/views/MemberFormView.vue` | 회원가입 플로우, 완료 후 로그인 이동 |
| `src/views/MemberListView.vue` | 버튼 문구 "회원가입" |

### 4.3 변경 최소 (인증은 client 인터셉터)

- `src/api/boardApi.js`
- `src/api/repliesApi.js`
- `src/stores/boardStore.js`
- `src/components/BoardList.vue`

---

## 5. 라우팅 및 접근 권한

| 경로 | name | meta | 설명 |
|------|------|------|------|
| `/login` | Login | `guestOnly` | 비로그인 전용 |
| `/boards`, `/boards/new`, `/boards/:bno` | — | `requiresAuth` | 게시판 |
| `/members`, `/members/:mid` | — | `requiresAuth` | 회원 (정의서 외 API) |
| `/members/new` | MemberNew | `guestOnly` | 회원가입 |

- 비인가 접근 시: `/login?redirect=<원래경로>`  
- 로그인 상태에서 guestOnly 접근 시: `/` (→ `/boards`)

---

## 6. localStorage 키

| 키 | 저장 값 |
|----|---------|
| `demoboard_access_token` | Access Token (JWT) |
| `demoboard_refresh_token` | Refresh Token (JWT) |

---

## 7. Usage Guide (사용 방법)

### 7.1 최초 사용 흐름

1. **회원가입**: 상단 "회원" → "회원가입" 또는 `/members/new`  
   - 입력: `mid`, 비밀번호(`mpw`), 이름(`mname`), 이메일(선택)  
   - 성공 시 로그인 페이지로 이동  
2. **로그인**: `/login` → 아이디·비밀번호  
3. **게시판**: 로그인 후 목록·상세·글쓰기·댓글 사용  
4. **로그아웃**: 상단 "로그아웃"  

### 7.2 개발 서버 실행

```bash
cd d:\workspaces\demoboard-vue-app
npm run dev
```

백엔드: `http://localhost:8080` (API 정의서 기본 URL)

### 7.3 프로덕션 빌드

```bash
npm run build
```

---

## 8. Security Review

### 8.1 장점

- **Double Token**: Access(짧은 수명) + Refresh(로테이션) 분리  
- **단일 refresh + 큐잉**: 동시 401 시 refresh 폭주 방지  
- **실패 시 즉시 세션 파기**: Refresh 만료 시 무한 재시도 방지  
- **라우트 가드**: UI 단 비인가 URL 차단  
- **관심사 분리**: API 모듈·스토어·컴포넌트 계층 분리  
- **`withCredentials: true`**: 쿠키 기반 인증 확장 여지  

### 8.2 잠재적 위험 및 권장사항

| 위험 | 설명 | 권장 |
|------|------|------|
| **XSS + localStorage** | 토큰이 JS로 읽힘 | CSP, 입력 sanitization, 의존성 점검 |
| **Access Token in localStorage** | 요구사항에 따른 선택 | 높은 보안 시 HttpOnly Cookie + CSRF 검토 |
| **클라이언트 JWT 디코딩** | 표시용, 서명 미검증 | 민감 권한은 항상 서버 검증 |
| **`/members` API** | 정의서 미포함 | 백엔드 스펙·권한 정책 별도 확인 |

---

## 9. 에러 핸들링·Null Safety

- API 실패 시: `client.js`에서 `Error(message)` 변환, View/Store에서 `window.alert()` 또는 배너 표시  
- Optional chaining (`?.`) 사용: `user?.mid`, `detail?.title`, `item?.replyText` 등  
- `fieldErrors` 객체를 문자열로 병합해 VALIDATION_ERROR 대응  

---

## 10. 검증 결과

- **빌드**: `npm run build` — 성공  
- **권장 수동 테스트**  
  1. 회원가입 → 로그인  
  2. 게시글 CRUD  
  3. 댓글 CRUD  
  4. Access 만료 후 자동 refresh (백엔드 TTL 조정 후)  
  5. 로그아웃 후 보호 라우트 접근 차단  
  6. F5 새로고침 후 로그인 상태 유지  

---

## 11. 참고

- API 상세: `docs/04-backend-api.md`  
- 인증 스토어: `src/stores/authStore.js`  
- 인터셉터·큐잉: `src/api/client.js`, `src/api/authQueue.js`  

---

*본 문서는 JWT 인증 이식 작업의 수행결과 요약입니다.*
