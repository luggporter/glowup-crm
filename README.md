# glowup-crm — 리드마그넷 CRM 운영 시스템

운영자가 AI로 만든 HTML 신청 폼을 등록해 캠페인과 커스텀 폼을 만들고, 인스타그램·X·유튜브·스레드로 배포한 뒤, 방문·신청·전환율과 채널별 성과를 인증된 관리자 대시보드에서 확인하는 리드마그넷 CRM입니다.

- `apps/api` — NestJS. 관리자 GraphQL(`:4000/graphql`) + 공개 REST(`:4000/public/*`) + 공개 폼 페이지(`:4000/f/:slug`) + 단축 리다이렉트(`:4000/r/:token`)
- `apps/admin` — Next.js 관리자 대시보드(`:3000`, API와 다른 origin)

> 주요 설계 결정과 대안·한계는 ADR(`docs/adr/`)에, 검증 체계의 전체 설계는 [ADR 0017](docs/adr/0017-inverse-pyramid-verification.md)에 정리했습니다. API 스펙은 아래 **7. API 문서**를 봅니다.

---

## 사전 요구사항

- Node.js **20.x** (`.nvmrc` = 20, `nvm use`)
- pnpm 10.x (`corepack enable`)
- Docker (MySQL 8 컨테이너용)

---

## 1. 설치

```bash
pnpm install
```

`prepare` 스크립트가 `.githooks`를 활성화하므로, 이후 커밋마다 정적 게이트가 자동으로 돕니다(아래 **6. 검증** 참고).

## 2. 환경변수

```bash
cp .env.example .env
```

기본값으로 로컬이 바로 돈다. `.env`의 비밀번호·`JWT_SECRET`·`IP_HASH_SALT`·`LEAD_ENC_KEY`(PII 암호화)·`LEAD_HMAC_KEY`(중복검색 해시)는 로컬 전용 자리표시자이므로 운영에선 반드시 긴 랜덤값으로 교체한다. 로그인 시도 제한은 `LOGIN_MAX_ATTEMPTS`/`LOGIN_WINDOW_SECONDS`로 조정한다(기본 60초 5회).

## 3. DB 기동 + 마이그레이션

```bash
pnpm db:up          # docker: dev DB(:3309), test DB(:3308)
pnpm migrate        # dev DB에 마이그레이션 적용(7종: Init·PII암호화·감사로그·크리에이터·봇플래그·캠페인 즐겨찾기/템플릿 nullable·제출 컬럼 정리)
```

## 4. 실행

API를 먼저 띄운다. 부팅 시 `apps/api/src/schema.gql`이 생성되고, 대시보드 코드젠이 이 스키마를 읽는다.

```bash
# 터미널 1 — API (:4000)
pnpm dev:api

# 터미널 2 — 대시보드 타입 생성 후 실행 (:3000)
pnpm --filter @glowup/admin codegen
pnpm dev:admin
```

- 관리자 대시보드: http://localhost:3000 (가입 → 로그인)
- 공개 폼 페이지: http://localhost:4000/f/:slug (캠페인이 `live`일 때만)

---

## 5. 테스트

핵심 성공 흐름과 실패 흐름을 e2e로 검증한다. test DB(:3308)에 대해 돌며, 각 실행마다 스키마를 새로 만들어 격리한다.

```bash
pnpm db:up          # test DB가 떠 있어야 한다
pnpm test           # = pnpm --filter @glowup/api test:e2e
```

커버(54 케이스, 11 스위트): 가입/로그인/세션, 템플릿 sanitize, 캠페인-중심 흐름(이름 생성·HTML 연결·즐겨찾기), 등록 HTML에서 신청 폼 필드 추출, 폼·링크 CRUD, 운영자 간 데이터 격리, 공개 퍼널(방문→제출→채널·크리에이터 귀속), 라이브 게이트, 필수값 검증, 성과 집계, 폼 페이지 iframe sandbox + CSP 렌더 보안, PII 암호화/마스킹/단건 복호화, 감사 로그, 로그인 시도 제한, `/r/:token` 리다이렉트, 봇 방문 집계 제외, 신청 명단 CSV 내보내기(복호화+감사). 성공 경로와 실패 경로(404/400/409/429/인증거부) 양쪽을 검증한다.

---

## 6. 검증 — 역피라미드 게이트

e2e는 검증의 한 층일 뿐이다. 이 프로젝트는 "됐다는 말"과 "실제로 됨"의 간극(슬롭)을 **사람 리뷰가 아니라 기계 게이트**로 메운다. 싼 검사를 넓게(아래), 비싼 검사를 좁게(위) 쌓는 **역피라미드**로, 변경은 아래 층을 모두 통과해야 병합된다. 왜 이렇게 구성했는지는 [ADR 0017](docs/adr/0017-inverse-pyramid-verification.md)에 있다.

| 명령 | 확인 범위 |
| --- | --- |
| `pnpm gate` | ② 정적: codegen → type-check → 아키텍처 경계 → lint → gitleaks (한 방) |
| `node --test scripts/*.test.mjs` | 계약 단위테스트(merge-decision · done_when · verification-gate · evaluate) |
| `pnpm test` | ③ 격리 통합: 테스트 MySQL에 54 e2e(성공·실패 흐름) |
| `pnpm verify` | ③ 위 + verify-glowup 오프라인 브라우저 스모크(`@playwright/test` 필요) |

- **아키텍처 경계 (블로킹)** — 공개 REST 레이어(`apps/api/src/public/**`)가 관리자/인증(`admin/*`·`GqlAuthGuard`·`CurrentOperator`)을 **import조차 못 하게** 막는다. "등록 HTML·공개 표면이 관리자 인증 정보·API에 접근 불가"라는 과제 요구를 산문이 아닌 코드로 강제한 것이다.
- **검사기를 검사 (probe)** — 커스텀 규칙이 "버그로 아무것도 못 잡는 상태"에 빠지지 않도록, 일부러 위반한 픽스처(`scripts/*-probes/`)로 검사기가 실제로 fail하는지 매번 확인한다(단일 줄·여러 줄·비상대·dynamic import 우회까지).
- **실행 검증** — 외부 네트워크를 전부 차단한 오프라인 격리에서 관리자 로그인 화면을 실제 Chromium으로 띄워 렌더를 증명하고, 증거(스크린샷·네트워크·결과)를 `.verify-out/`에 남긴다.
- **커밋 훅** — `pnpm install` 시 `.githooks`가 활성화돼 커밋마다 정적 게이트가 돈다(`--no-verify` 우회 금지).
- **CI (GitHub Actions)** — push·PR마다 네 작업(**정적 검사 · 단위 테스트 · 격리 통합 e2e · verify 스킬**)을 서버에서 재실행하고, **통합 브랜치 보호로 네 체크를 통과하기 전에는 병합을 막는다.**

계약(완료 조건 `done_when`, "변경 전 실패·후 통과"를 요구하는 재현 게이트, 머지를 코드로 판정하는 순수 함수, 작성 모델 ≠ 평가 모델 교차검증)과 전체 설계·한계는 [ADR 0017](docs/adr/0017-inverse-pyramid-verification.md)과 `docs/verify-system/PLAN.md`에 정리했다.

---

## 7. AI 활용 및 검토

### 슬롭을 구조로 막는다

이 과제는 운영자가 올리는 HTML도, 개발 과정도 AI를 전제로 한다. AI는 코드를 빠르게 생성하지만 "그럴듯하지만 틀린" 결과(슬롭)를 내고, 종종 자기가 짠 테스트까지 녹색으로 통과한다. 그래서 그 간극을 사람의 눈이 아니라 **기계 게이트**로 메우기로 했다 — 위의 **6. 검증**이 그 역피라미드(정적 → 실행 → CI)이며, 변경은 모든 층을 통과해야 병합된다.

핵심은 **AI가 자기 일을 스스로 통과시키지 못하게** 막는 것이다. 완료 계약(`done_when`), "변경 전 실패·후 통과"를 요구하는 재현 게이트, 작성 모델(Claude) ≠ 평가 모델(Codex) 교차검증, 머지를 코드로 판정하는 순수 함수(모델은 막을 수만 있고 승인하지 못함), 검사기를 일부러 틀린 픽스처로 검사하는 probe, 그리고 "SKIPPED는 PASS가 아니다"라는 규율이다.

실제로 모든 단위 테스트가 통과하는 상태에서 Codex 교차검증이 "테스트는 통과하나 실제론 허점"인 결함 **16건**을 두 라운드에 걸쳐 잡아냈고 전부 수정했다. 교차 모델 평가자는 비용과 안전(모델의 자동 승인·자동 머지 위험)을 고려해 명시적 승인 게이트(`RUN_EVALUATOR`) 뒤에 기본 비활성으로 두었고, **머지는 사람만** 한다. AI는 문제 정의·구현 초안·테스트·문서 작성에 활용하되 그 결과를 정답으로 두지 않고 위 게이트로 증명했다. 전체 설계와 한계는 [ADR 0017](docs/adr/0017-inverse-pyramid-verification.md)과 `docs/verify-system/PLAN.md`에 있다.

## 8. API 문서

- 공개 REST: Swagger UI http://localhost:4000/docs (JSON: `/docs-json`)
- 관리자 GraphQL: http://localhost:4000/graphql (Apollo Sandbox / SDL은 `apps/api/src/schema.gql`)
