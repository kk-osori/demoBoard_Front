# JWT 인증 구현 — 수행결과 Review

| 항목 | 내용 |
|------|------|
| Review 일자 | 2026-05-15 |
| Review 대상 | demoboard-vue-app JWT 인증 이식 |
| 기준 문서 | `docs/04-backend-api.md` |
| 관련 문서 | `docs/JWT-인증-구현-수행결과-요약.md` |
| Reviewer | AI Assistant (코드·아키텍처 기준 정적 Review) |
| 빌드 상태 | `npm run build` ✅ |

---

## 1. Review 목적 및 범위

본 문서는 API 정의서 대비 **구현 적합성**, **아키텍처 품질**, **보안**, **유지보수성** 관점에서 수행 결과를 검토한 Review 기록입니다.

### 검토 범위

| 포함 | 제외 |
|------|------|
| `src/api/*` (client, auth, board, replies, member) | 백엔드 서버 구현 |
| `src/stores/*` | E2E 자동화 테스트 |
| `src/router/index.js` | 운영 배포·인프라 |
| `src/views/*`, `src/components/*` (인증 연동 분) | |
| `src/main.js`, `src/utils/jwt.js` | |

---

## 2. 종합 평가

| 평가 항목 | 등급 | 코멘트 |
|-----------|------|--------|
| API 정의서 준수 (Auth·Board·Reply) | **A** | 엔드포인트·필드·인증 헤더 대체로 일치 |
| 인증 아키텍처 설계 | **A-** | Double Token + 큐잉 패턴 적절, 일부 개선 여지 |
| 관심사 분리 (SoC) | **B+** | Store/API 계층 양호, `BoardDetailView` 댓글 API 직접 호출 잔존 |
| 보안 | **B** | localStorage 토큰 — 요구사항 충족이나 XSS 리스크 인지 필요 |
| 에러 핸들링·UX | **B+** | alert/배너 혼용, 일관성 개선 가능 |
| 확장성·유지보수성 | **A-** | authQueue 분리 등 구조 명확 |
| **종합** | **A-** | 프로덕션 PoC·데모 보드 용도로 적합, 운영 전 보안·테스트 보완 권장 |

---

## 3. 요구사항 대비 준수 Review

### 3.1 작업 지시 항목 체크리스트

| # | 요구사항 | 구현 위치 | 결과 | 비고 |
|---|----------|-----------|------|------|
| 1 | JWT localStorage + Pinia 관리 | `authStore.js` | ✅ Pass | Access/Refresh 키 분리 |
| 2 | Request Interceptor Bearer 삽입 | `client.js` L84–97 | ✅ Pass | skip 경로 명시 |
| 3 | 401 `UNAUTHORIZED` → refresh | `client.js` L99–148 | ✅ Pass | `errorCode` 조건 검사 |
| 4 | `isRefreshing` + `failedQueue` 큐잉 | `authQueue.js` | ✅ Pass | resolve/reject 객체 |
| 5 | refresh 실패 시 즉시 로그아웃 | `forceLogout()` | ✅ Pass | 큐 reject 포함 |
| 6 | Route Guard `beforeEach` | `router/index.js` L65–82 | ✅ Pass | meta 기반 |
| 7 | `authApi` login/logout/register | `authApi.js` | ✅ Pass | refresh 별도 authClient |
| 8 | `updateTokens`, `reset` | `authStore.js` | ✅ Pass | |
| 9 | F5 hydrate | `main.js` | ✅ Pass | |
| 10 | 로그아웃 시 큐·스토어 초기화 | `logout()` + `resetClientAuthState` | ✅ Pass | |
| 11 | `LoginForm.vue` | `components/LoginForm.vue` | ✅ Pass | mid/mpw |
| 12 | Board API·UI 정합 | `boardApi.js`, `BoardForm.vue` | ✅ Pass | `writerMid` |
| 13 | Reply API·UI 정합 | `repliesApi.js`, `BoardDetailView.vue` | ✅ Pass | 인증·replyer |
| 14 | Member signup 정합 | `memberStore`, `MemberForm.vue` | ✅ Pass | `/auth/signup` |
| 15 | 추가 라이브러리 금지 | `package.json` | ✅ Pass | 변경 없음 |
| 16 | Optional chaining | Views/Components | ✅ Pass | `user?.mid` 등 |
| 17 | API 실패 시 사용자 피드백 | Views | ⚠️ Partial | alert·배너 혼용 |

### 3.2 API 정의서 엔드포인트 매핑 Review

#### Auth (§1)

| Method | Path | 구현 | 일치 |
|--------|------|------|------|
| POST | `/api/auth/login` | `authApi.login` | ✅ |
| POST | `/api/auth/signup` | `authApi.register` | ✅ |
| POST | `/api/auth/refresh` | `authApi.refresh` | ✅ |
| POST | `/api/auth/logout` | `authApi.logout(client)` | ✅ |

**Request Body 검증**

| API | 정의서 필드 | 프론트 필드 | 일치 |
|-----|-------------|-------------|------|
| login | `mid`, `mpw` | `LoginForm` → 동일 | ✅ |
| signup | `mid`, `mpw`, `mname`, `email?` | `MemberForm` → 동일 | ✅ |
| refresh | `refreshToken` | `authApi.refresh` | ✅ |

#### Board (§2)

| Method | Path | 구현 | 인증 헤더 |
|--------|------|------|-----------|
| POST | `/api/boards` | `createBoard` | ✅ (interceptor) |
| GET | `/api/boards/{bno}` | `fetchBoard` | ✅ |
| GET | `/api/boards` | `fetchBoards` | ✅ |
| PUT | `/api/boards/{bno}` | `updateBoard` | ✅ |
| DELETE | `/api/boards/{bno}` | `deleteBoard` | ✅ |

**Body**: 생성 시 `writerMid` — `BoardForm` + `authStore.user.mid` ✅  
**수정 시**: `title`, `content` only ✅

#### BoardReply (§3)

| Method | Path | 구현 | 일치 |
|--------|------|------|------|
| POST | `/api/replies` | `createReply` | ✅ |
| GET | `/api/replies/{rno}` | `fetchReply` | ✅ |
| GET | `/api/replies/board/{bno}` | `fetchRepliesByBoard` | ✅ |
| PUT | `/api/replies/{rno}` | `updateReply` | ✅ |
| DELETE | `/api/replies/{rno}` | `deleteReply` | ✅ |

#### Member (정의서 미포함)

| 항목 | Review 결과 |
|------|-------------|
| `/api/members` CRUD | ⚠️ **정의서 외** — 기존 URL 유지, JWT만 자동 부착 |
| 권장 | 백엔드 스펙 확정 후 문서·프론트 동기화 또는 화면 축소 |

---

## 4. 아키텍처 Review

### 4.1 레이어 구조

```
[ View ] → [ Pinia Store ] → [ API Module ] → [ axios client + interceptors ]
                ↑
           [ authStore ] ←── hydrate / login / logout
```

| 관점 | 평가 | 설명 |
|------|------|------|
| 단방향 데이터 흐름 | 양호 | 게시글·회원은 Store 경유 |
| 인증 횡단 관심사 | 양호 | client 인터셉터에 집중 |
| 순환 의존성 | 개선됨 | `authQueue.js`로 client↔store 분리 |

### 4.2 토큰 전략 Review

| 항목 | 설계 | Review |
|------|------|--------|
| Access Token | Pinia + localStorage | 요구사항 충족. 메모리-only보다 XSS 노출면 증가 |
| Refresh Token | localStorage | 로테이션 API 대응 ✅ |
| 사용자 정보 | JWT payload decode | 표시용으로 적절, 권한 판단은 서버 의존 ✅ |
| 토큰 갱신 | Single-flight + queue | 업계 표준 패턴 ✅ |

### 4.3 인터셉터 로직 Review (`client.js`)

**강점**

- `errorCode === 'UNAUTHORIZED'` 조건으로 불필요한 refresh 방지
- `/auth/login`, `/auth/refresh` 재시도 제외
- `_retry` 플래그로 무한 루프 방지
- refresh 실패 시 `processQueue(error)` 후 `forceLogout`

**개선 제안 (Minor)**

| ID | 이슈 | 권장 |
|----|------|------|
| R-01 | `router` dynamic import 경고 (빌드) | `setRouter()` 콜백을 `main.js`에서 1회 주입 |
| R-02 | 401이나 `errorCode` 누락 시 refresh 미동작 | 백엔드 계약 재확인, 필요 시 status-only fallback 옵션 |
| R-03 | `AUTH_SKIP_PATHS`가 `includes` 매칭 | `/boards/auth-...` 오탐 가능성 낮으나 `startsWith` 고려 |

---

## 5. 모듈별 코드 Review

### 5.1 `authStore.js`

| 항목 | 결과 |
|------|------|
| `hydrate()` | ✅ Access+Refresh 둘 다 있을 때만 복구 — 적절 |
| `logout()` | ✅ 서버 실패해도 클라이언트 reset |
| `updateTokens()` | ✅ null guard |
| `isLoggedIn` | ✅ accessToken 기반 — 단순·명확 |

**Finding F-01 (Low)**  
`hydrate()` 후 Access는 유효하나 Refresh만 만료된 경우, 첫 API 호출에서 refresh 실패 → 로그아웃. **수용 가능**하나, 선택적으로 hydrate 시 silent refresh 고려 가능.

### 5.2 `authApi.js`

| 항목 | 결과 |
|------|------|
| authClient 분리 | ✅ 인터셉터 루프 방지 |
| logout은 `client` 사용 | ✅ Authorization 필요 |

### 5.3 `authQueue.js`

| 항목 | 결과 |
|------|------|
| 큐 항목 `{ resolve, reject }` | ✅ 요구사항 충족 |
| `resetClientAuthState` | ✅ reject로 펜딩 해소 |

### 5.4 `router/index.js`

| 항목 | 결과 |
|------|------|
| `requiresAuth` | ✅ boards, members |
| `guestOnly` | ✅ login, signup |
| redirect 쿼리 | ✅ |

**Finding F-02 (Info)**  
로그인 후 `redirect` 처리는 `LoginView`에서 수행 — Guard와 역할 분리 적절.

### 5.5 UI 컴포넌트

| 파일 | 결과 | 코멘트 |
|------|------|--------|
| `LoginForm.vue` | ✅ | mid/mpw, maxlength 정의서 반영 |
| `BoardForm.vue` | ✅ | writerMid 자동, 수정 시 title/content만 |
| `MemberForm.vue` | ✅ | mpw/mname |
| `BoardDetailView.vue` | ⚠️ | `repliesApi` 직접 import — SoC 약화 |

**Finding F-03 (Medium)**  
댓글 로직을 `replyStore` 또는 `boardStore`로 이전 시 테스트·재사용성 향상.

### 5.6 `boardApi.js` / `repliesApi.js`

| 항목 | 결과 |
|------|------|
| URL·Method | ✅ 정의서 일치 |
| 인증 | ✅ client 위임 — 중복 없음 |

---

## 6. 보안 Review

### 6.1 적용된 통제

| 통제 | 상태 |
|------|------|
| Bearer만 API 전송 (skip 경로 제외) | ✅ |
| Refresh 실패 시 세션 즉시 파기 | ✅ |
| 로그아웃 시 서버 블랙리스트 API 호출 | ✅ |
| 라우트 가드 (클라이언트) | ✅ |
| `withCredentials: true` | ✅ (쿠키 확장 대비) |

### 6.2 잔여 리스크

| ID | 위험 | 심각도 | 완화 방안 |
|----|------|--------|-----------|
| S-01 | localStorage XSS → 토큰 탈취 | **High** (XSS 발생 시) | CSP, sanitization, HttpOnly Cookie 검토 |
| S-02 | 클라이언트 JWT decode만으로 UI 권한 표시 | **Low** | 실제 권한은 서버 403/401에 의존 |
| S-03 | `/members` API 정의 불명 | **Medium** | 백엔드 권한 모델 문서화 |
| S-04 | alert 기반 에러 — 피싱성 UX는 낮으나 일관성 | **Low** | 토스트 컴포넌트 통일 |

### 6.3 보안 Review 결론

데모·내부 PoC 수준에서는 **요구사항을 충족**합니다.  
공개 인터넷 서비스 전환 시 **S-01** 반드시 재검토 필요.

---

## 7. 품질·유지보수 Review

| 항목 | 평가 |
|------|------|
| 기존 코드 스타일 (CamelCase, 모듈 구조) | ✅ 유지 |
| 불필요한 의존성 추가 | ✅ 없음 |
| 파일 책임 분리 | ✅ authQueue 분리 우수 |
| 타입 안전성 | ⚠️ JSDoc 일부, TypeScript 미사용 — 기존 프로젝트 수준 유지 |
| 테스트 코드 | ❌ 없음 — 수동 테스트 의존 |

---

## 8. 테스트 Review (수동 검증 체크리스트)

| # | 시나리오 | 기대 결과 | 수행 |
|---|----------|-----------|------|
| T-01 | 비로그인 → `/boards` | `/login?redirect=...` | ☐ |
| T-02 | 로그인 성공 | 토큰 저장, 게시판 진입 | ☐ |
| T-03 | 게시글 CRUD | 201/200/204 + Bearer | ☐ |
| T-04 | 댓글 CRUD | replyer=로그인 mid | ☐ |
| T-05 | 회원가입 | 201 → 로그인 유도 | ☐ |
| T-06 | 로그아웃 | localStorage 비움, login 이동 | ☐ |
| T-07 | F5 on `/boards` | 로그인 유지 | ☐ |
| T-08 | Access 만료 | 자동 refresh + 요청 성공 | ☐ |
| T-09 | Refresh 만료 | login 강제 이동 | ☐ |
| T-10 | 동시 API 401 | 단일 refresh, 요청 모두 성공 | ☐ |

> ☐ = Review 시점 자동화 미실행. QA 담당자 체크용.

---

## 9. Findings 요약

### 9.1 Must Fix (배포 전)

| ID | 내용 | 현재 |
|----|------|------|
| — | **차단 이슈 없음** (정적 Review 기준) | — |

### 9.2 Should Fix (권장)

| ID | 내용 | 우선순위 |
|----|------|----------|
| F-03 | 댓글 API를 View에서 Store로 이동 | Medium |
| R-01 | router dynamic import → 명시적 주입 | Low |
| — | 에러 UI 통일 (alert → 배너/토스트) | Low |

### 9.3 Could Fix (선택)

| ID | 내용 |
|----|------|
| F-01 | hydrate 시 silent refresh |
| R-02 | 401 fallback when errorCode absent |
| — | `/members` API 정의서 반영 또는 화면 제거 |

---

## 10. Review 결론

### 10.1 승인 의견

JWT 인증 이식 작업은 **`docs/04-backend-api.md`의 Auth·Board·Reply 스펙에 대해 구현 적합성이 높으며**, 요청된 아키텍처 가이드(토큰 관리, 인터셉터 큐잉, 라우트 가드, hydrate, 로그아웃 정리)를 **충실히 반영**했습니다.

### 10.2 조건부 권고

1. **백엔드 연동 테스트** — T-01~T-10 수동 검증 완료 후 운영 반영  
2. **Member API** — 정의서 외 API이므로 백엔드 팀과 계약 정리  
3. **보안** — 외부 배포 시 localStorage 토큰 전략 재검토 (S-01)

### 10.3 최종 판정

| 판정 | 내용 |
|------|------|
| **Review Result** | **Approved with recommendations** |
| **종합 등급** | **A-** |

---

## 11. 부록 — Review 대상 파일 목록

### 신규
- `src/api/authApi.js`
- `src/api/authQueue.js`
- `src/stores/authStore.js`
- `src/utils/jwt.js`
- `src/components/LoginForm.vue`
- `src/views/LoginView.vue`

### 수정
- `src/api/client.js`
- `src/api/memberApi.js`
- `src/router/index.js`
- `src/main.js`
- `src/App.vue`
- `src/components/BoardForm.vue`
- `src/components/MemberForm.vue`
- `src/stores/memberStore.js`
- `src/views/BoardFormView.vue`
- `src/views/BoardDetailView.vue`
- `src/views/MemberFormView.vue`
- `src/views/MemberListView.vue`

---

*End of Review*
