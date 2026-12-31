# glowup-crm

리드마그넷 CRM 운영 시스템. 운영자가 AI 생성 HTML 폼을 등록하고, 캠페인·채널 배포 링크를 만들어 배포하면, 방문·신청이 CRM 신청 명단으로 쌓이고, 채널·크리에이터별 전환 성과를 인증된 관리자 대시보드에서 본다.

- `apps/api` — NestJS. 관리자 GraphQL(`:4000/graphql`) + 공개 REST(`:4000/public/*`) + 공개 폼 페이지(`:4000/f/:slug`) + 단축 리다이렉트(`:4000/r/:token`)
- `apps/admin` — Next.js 관리자 대시보드(`:3000`, API와 다른 origin)

> 설계 결정의 배경·대안은 `docs/adr/`, API 전체 스펙은 아래 **6. API 문서**를 본다.

---

## 사전 요구사항

- Node.js 20.x
- pnpm 10.x (`corepack enable`)
- Docker (MySQL 8 컨테이너용)

---

## 1. 설치

```bash
pnpm install
```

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

## 5. 테스트

e2e(성공 + 실패 흐름)는 test DB(:3308)에 대해 돈다. 각 실행마다 스키마를 새로 만들어 격리한다.

```bash
pnpm db:up          # test DB가 떠 있어야 한다
pnpm test           # = pnpm --filter @glowup/api test:e2e
```

커버(54 케이스, 11 스위트): 가입/로그인/세션, 템플릿 sanitize, 캠페인-중심 흐름(이름 생성·HTML 연결·즐겨찾기), 등록 HTML에서 신청 폼 필드 추출, 폼·링크 CRUD, 운영자 간 데이터 격리, 공개 퍼널(방문→제출→채널·크리에이터 귀속), 라이브 게이트, 필수값 검증, 성과 집계, 폼 페이지 iframe sandbox + CSP 렌더 보안, PII 암호화/마스킹/단건 복호화, 감사 로그, 로그인 시도 제한, `/r/:token` 리다이렉트, 봇 방문 집계 제외, 신청 명단 CSV 내보내기(복호화+감사). 성공 경로와 실패 경로(404/400/409/429/인증거부) 양쪽을 검증한다.

### 검증 게이트 (역피라미드)

e2e 외에도, "됐다는 말"을 기계가 증명하게 하는 다층 게이트를 갖춘다. AI가 대량 생산하는 코드의 **슬롭을 구조적으로 차단**하는 장치이며, 배경·설계는 [ADR 0017](docs/adr/0017-inverse-pyramid-verification.md)에 있다.

```bash
pnpm gate            # ② 정적 게이트: codegen→type-check→lint→arch 경계→gitleaks (한 방)
pnpm verify          # ③ 위 + verify-glowup 오프라인 브라우저 스모크(@playwright/test 필요)
node --test scripts/*.test.mjs   # 계약 단위테스트(merge-decision·done_when·verification-gate·evaluate)
```

- **자동 훅**: `pnpm install` 시 `.githooks`가 활성화돼 커밋마다 정적 게이트가 돈다(우회 금지).
- **아키텍처 경계(블로킹)**: 공개 REST 레이어가 관리자/인증(`admin/*`·`GqlAuthGuard`)을 import조차 못 하게 막고, `*-probes/`로 그 검사기가 실제 위반을 잡는지 자가검증한다.
- **CI**: GitHub Actions가 push·PR마다 ②(정적+probe+gitleaks)와 ③(실 MySQL에 54 e2e)을 서버에서 재실행한다. 플랜·교차검증 로그는 `docs/verify-system/PLAN.md`.

## 6. API 문서

- 공개 REST: Swagger UI http://localhost:4000/docs (JSON: `/docs-json`)
- 관리자 GraphQL: http://localhost:4000/graphql (Apollo Sandbox / SDL은 `apps/api/src/schema.gql`)
