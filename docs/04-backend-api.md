# API Specification

모든 API는 RESTful 원칙을 따르며, JSON 형식으로 요청/응답합니다.

## 기본 정보

| 항목 | 값 |
|------|-----|
| 기본 URL | `http://localhost:8080` |
| API 버전 | v1 (경로에 미포함) |
| 콘텐츠 종류 | application/json; charset=utf-8 |
| 인증 | JWT Bearer Token (Authorization 헤더) |

## 공통 응답 포맷

### 성공 응답

```json
{
  "data": { ... },
  "status": 200,
  "message": "Success"
}
```

### 오류 응답

```json
{
  "status": 400,
  "errorCode": "VALIDATION_ERROR",
  "message": "입력값을 확인해 주세요.",
  "fieldErrors": {
    "title": "must not be blank",
    "content": "must not be blank"
  }
}
```

---

# 1. Auth 엔드포인트 (인증)

## 1.1 로그인

회원 아이디와 비밀번호로 로그인하여 JWT 토큰을 발급받습니다.

```
POST /api/auth/login
```

### 요청

**헤더:**
```
Content-Type: application/json
```

**본문 (Body):**
```json
{
  "mid": "user1",
  "mpw": "SecurePassword123!"
}
```

**검증 규칙:**
- `mid`: 필수, 최대 50자
- `mpw`: 필수, 최대 100자

### 응답

**상태 코드:** 200 OK

**본문:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJkZW1vYm9hcmQiLCJzdWIiOiJ1c2VyMSIsInRva2VuVHlwZSI6IkFDQ0VTUyIsIm1uYW1lIjoiSm9obiBEb2UiLCJyb2xlIjoiUk9MRV9VU0VSIiwiaWF0IjoxNzEzMjIyNjAwLCJleHAiOjE3MTMyMjQyMDB9.xyz...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJkZW1vYm9hcmQiLCJzdWIiOiJ1c2VyMSIsInRva2VuVHlwZSI6IlJFRlJFU0giLCJpYXQiOjE3MTMyMjI2MDAsImV4cCI6MTcxMzgyNzQwMH0.abc...",
  "tokenType": "Bearer",
  "expiresIn": 1800
}
```

### 오류 응답

**상태 코드:** 401 Unauthorized

```json
{
  "status": 401,
  "errorCode": "UNAUTHORIZED",
  "message": "아이디 또는 비밀번호가 올바르지 않습니다."
}
```

---

## 1.2 회원가입

새로운 회원을 등록하고 ROLE_USER 권한을 부여합니다.

```
POST /api/auth/signup
```

### 요청

**본문:**
```json
{
  "mid": "newuser",
  "mpw": "SecurePassword123!",
  "mname": "Jane Doe",
  "email": "jane@example.com"
}
```

**검증 규칙:**
- `mid`: 필수, 최대 50자, 중복 불가
- `mpw`: 필수, 최대 100자
- `mname`: 필수, 최대 50자
- `email`: 최대 100자

### 응답

**상태 코드:** 201 Created

**본문:** (빈 응답)

### 오류 응답

**상태 코드:** 409 Conflict (중복)

```json
{
  "status": 409,
  "errorCode": "CONFLICT",
  "message": "요청을 처리할 수 없습니다. 중복되거나 참조 무결성에 위배될 수 있습니다."
}
```

---

## 1.3 토큰 재발급

리프레시 토큰으로 새로운 액세스/리프레시 토큰을 발급받습니다 (토큰 로테이션).

```
POST /api/auth/refresh
```

### 요청

**본문:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 응답

**상태 코드:** 200 OK

**본문:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 1800
}
```

### 오류 응답

**상태 코드:** 401 Unauthorized

```json
{
  "status": 401,
  "errorCode": "UNAUTHORIZED",
  "message": "유효하지 않은 리프레시 토큰입니다."
}
```

---

## 1.4 로그아웃

액세스 토큰을 블랙리스트에 등록하고 해당 회원의 리프레시 토큰을 삭제합니다.

```
POST /api/auth/logout
```

### 요청

**헤더:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 응답

**상태 코드:** 204 No Content

**본문:** (빈 응답)

### 오류 응답

**상태 코드:** 401 Unauthorized

```json
{
  "status": 401,
  "errorCode": "UNAUTHORIZED",
  "message": "로그아웃할 인증 정보가 없습니다."
}
```

---

# 2. Board 엔드포인트 (게시글)

모든 Board 엔드포인트는 인증이 필요합니다 (JWT Bearer Token).

## 2.1 게시글 생성

새로운 게시글을 생성합니다.

```
POST /api/boards
```

### 요청

**헤더:**
```
Authorization: Bearer {accessToken}
Content-Type: application/json
```

**본문:**
```json
{
  "title": "첫 번째 게시글",
  "content": "이것은 첫 번째 게시글의 내용입니다.\n\n마크다운을 지원할 수 있습니다.",
  "writerMid": "user1"
}
```

### 응답

**상태 코드:** 201 Created

**본문:**
```json
{
  "bno": 1,
  "title": "첫 번째 게시글",
  "content": "이것은 첫 번째 게시글의 내용입니다.\n\n마크다운을 지원할 수 있습니다.",
  "writerMid": "user1",
  "writerName": "John Doe",
  "viewCnt": 0,
  "regDate": "2026-04-24T10:30:00",
  "updateDate": "2026-04-24T10:30:00"
}
```

---

## 2.2 게시글 조회

특정 게시글을 조회하고 조회수를 증가시킵니다.

```
GET /api/boards/{bno}
```

### 요청

**경로 파라미터:**
- `bno` (Long): 게시글 번호

**헤더:**
```
Authorization: Bearer {accessToken}
```

### 응답

**상태 코드:** 200 OK

**본문:**
```json
{
  "bno": 1,
  "title": "첫 번째 게시글",
  "content": "이것은 첫 번째 게시글의 내용입니다.\n\n마크다운을 지원할 수 있습니다.",
  "writerMid": "user1",
  "writerName": "John Doe",
  "viewCnt": 1,
  "regDate": "2026-04-24T10:30:00",
  "updateDate": "2026-04-24T10:30:00"
}
```

### 오류 응답

**상태 코드:** 404 Not Found

```json
{
  "status": 404,
  "errorCode": "NOT_FOUND",
  "message": "게시글을 찾을 수 없습니다: 999"
}
```

---

## 2.3 게시글 목록 조회

게시글 목록을 페이지 단위로 조회합니다 (기본: 20개/페이지).

```
GET /api/boards
```

### 요청

**쿼리 파라미터:**
- `page` (int, 선택): 페이지 번호 (0부터 시작, 기본값: 0)
- `size` (int, 선택): 페이지 크기 (기본값: 20)
- `sort` (String, 선택): 정렬 기준 (예: `regDate,desc`)

**헤더:**
```
Authorization: Bearer {accessToken}
```

**예시:**
```
GET /api/boards?page=0&size=10&sort=regDate,desc
```

### 응답

**상태 코드:** 200 OK

**본문:**
```json
{
  "content": [
    {
      "bno": 3,
      "title": "세 번째 게시글",
      "content": "내용 3...",
      "writerMid": "user2",
      "writerName": "Jane Doe",
      "viewCnt": 15,
      "regDate": "2026-04-23T14:30:00",
      "updateDate": "2026-04-23T14:30:00"
    },
    {
      "bno": 2,
      "title": "두 번째 게시글",
      "content": "내용 2...",
      "writerMid": "user1",
      "writerName": "John Doe",
      "viewCnt": 5,
      "regDate": "2026-04-22T10:00:00",
      "updateDate": "2026-04-22T10:00:00"
    }
  ],
  "pageable": {
    "pageNumber": 0,
    "pageSize": 10,
    "sort": {
      "empty": false,
      "unsorted": false,
      "sorted": true
    },
    "offset": 0,
    "unpaged": false,
    "paged": true
  },
  "totalPages": 1,
  "totalElements": 2,
  "last": true,
  "size": 10,
  "number": 0,
  "sort": {
    "empty": false,
    "unsorted": false,
    "sorted": true
  },
  "numberOfElements": 2,
  "first": true,
  "empty": false
}
```

---

## 2.4 게시글 수정

기존 게시글을 수정합니다.

```
PUT /api/boards/{bno}
```

### 요청

**경로 파라미터:**
- `bno` (Long): 게시글 번호

**헤더:**
```
Authorization: Bearer {accessToken}
Content-Type: application/json
```

**본문:**
```json
{
  "title": "수정된 제목",
  "content": "수정된 내용"
}
```

### 응답

**상태 코드:** 200 OK

**본문:**
```json
{
  "bno": 1,
  "title": "수정된 제목",
  "content": "수정된 내용",
  "writerMid": "user1",
  "writerName": "John Doe",
  "viewCnt": 1,
  "regDate": "2026-04-24T10:30:00",
  "updateDate": "2026-04-24T11:00:00"
}
```

---

## 2.5 게시글 삭제

게시글을 삭제합니다.

```
DELETE /api/boards/{bno}
```

### 요청

**경로 파라미터:**
- `bno` (Long): 게시글 번호

**헤더:**
```
Authorization: Bearer {accessToken}
```

### 응답

**상태 코드:** 204 No Content

**본문:** (빈 응답)

---

# 3. BoardReply 엔드포인트 (댓글)

모든 BoardReply 엔드포인트는 인증이 필요합니다.

## 3.1 댓글 생성

게시글에 댓글을 생성합니다.

```
POST /api/replies
```

### 요청

**헤더:**
```
Authorization: Bearer {accessToken}
Content-Type: application/json
```

**본문:**
```json
{
  "bno": 1,
  "replyText": "좋은 글입니다!",
  "replyer": "user2"
}
```

### 응답

**상태 코드:** 201 Created

**본문:**
```json
{
  "rno": 1,
  "bno": 1,
  "replyText": "좋은 글입니다!",
  "replyer": "user2",
  "regDate": "2026-04-24T10:35:00"
}
```

---

## 3.2 댓글 조회

특정 댓글을 조회합니다.

```
GET /api/replies/{rno}
```

### 요청

**경로 파라미터:**
- `rno` (Long): 댓글 번호

**헤더:**
```
Authorization: Bearer {accessToken}
```

### 응답

**상태 코드:** 200 OK

**본문:**
```json
{
  "rno": 1,
  "bno": 1,
  "replyText": "좋은 글입니다!",
  "replyer": "user2",
  "regDate": "2026-04-24T10:35:00"
}
```

---

## 3.3 게시글의 댓글 목록 조회

특정 게시글의 모든 댓글을 조회합니다.

```
GET /api/replies/board/{bno}
```

### 요청

**경로 파라미터:**
- `bno` (Long): 게시글 번호

**헤더:**
```
Authorization: Bearer {accessToken}
```

### 응답

**상태 코드:** 200 OK

**본문:**
```json
[
  {
    "rno": 1,
    "bno": 1,
    "replyText": "좋은 글입니다!",
    "replyer": "user2",
    "regDate": "2026-04-24T10:35:00"
  },
  {
    "rno": 2,
    "bno": 1,
    "replyText": "공감합니다!",
    "replyer": "user3",
    "regDate": "2026-04-24T10:40:00"
  }
]
```

---

## 3.4 댓글 수정

기존 댓글을 수정합니다.

```
PUT /api/replies/{rno}
```

### 요청

**경로 파라미터:**
- `rno` (Long): 댓글 번호

**헤더:**
```
Authorization: Bearer {accessToken}
Content-Type: application/json
```

**본문:**
```json
{
  "replyText": "수정된 댓글 내용"
}
```

### 응답

**상태 코드:** 200 OK

**본문:**
```json
{
  "rno": 1,
  "bno": 1,
  "replyText": "수정된 댓글 내용",
  "replyer": "user2",
  "regDate": "2026-04-24T10:35:00"
}
```

---

## 3.5 댓글 삭제

댓글을 삭제합니다.

```
DELETE /api/replies/{rno}
```

### 요청

**경로 파라미터:**
- `rno` (Long): 댓글 번호

**헤더:**
```
Authorization: Bearer {accessToken}
```

### 응답

**상태 코드:** 204 No Content

**본문:** (빈 응답)

---

# 4. 에러 코드 참조

| 에러 코드 | HTTP 상태 | 설명 |
|----------|---------|------|
| NOT_FOUND | 404 | 요청한 리소스가 없음 |
| CONFLICT | 409 | 중복 데이터 또는 무결성 제약 위반 |
| BAD_REQUEST | 400 | 잘못된 요청 |
| VALIDATION_ERROR | 400 | 입력값 검증 실패 |
| UNAUTHORIZED | 401 | 인증 실패 또는 토큰 만료 |
| FORBIDDEN | 403 | 권한 없음 |
| INTERNAL_ERROR | 500 | 서버 내부 오류 |

---

# 5. 인증 헤더 예시

### Bearer 토큰 형식

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJkZW1vYm9hcmQiLCJzdWIiOiJ1c2VyMSisInRva2VuVHlwZSI6IkFDQ0VTUyIsImlhdCI6MTcxMzIyMjYwMCwiZXhwIjoxNzEzMjI0MjAwfQ.xyz...
```

### 토큰 재발급 없이는 만료 시 401 응답:

```json
{
  "status": 401,
  "errorCode": "UNAUTHORIZED",
  "message": "토큰이 만료되었습니다."
}
```

