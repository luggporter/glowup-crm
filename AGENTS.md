# AGENTS.md — glowup-crm

리드마그넷 CRM 운영 시스템(글로우업리즈 과제). pnpm 모노레포 — 루트 + `apps/api`(NestJS + TypeORM + MySQL, 관리자 GraphQL + 공개 REST) + `apps/admin`(Next.js). 패키지 매니저 **pnpm**. 운영 대상이다 — 바꾸면 반드시 검증하고 PR을 연다.

## 🌿 브랜치 전략 (지금 진행 중인 검증 시스템 작업)

검증 시스템은 통합 브랜치 **`verify-system`** 에서 조립한다.
각 작업은 feature 브랜치에서 하여 **`verify-system` 으로 PR** 하고, CI·검증도 거기서 돈다.
전부 검증 끝난 뒤 대표(operator) 결정 시에만 base 브랜치로 머지.
전체 계획: [`docs/verify-system/PLAN.md`](./docs/verify-system/PLAN.md).

## 🔁 개발 루프 (에이전트 필수 절차 — 순서를 어기지 말 것)

목표는 "빨리 끝내기"가 아니라 **완벽한 것만 커밋**이다. 실패하면 멈추지 말고 **고쳐서 다시 돈다.**

```
1. 변경 작성
2. bash scripts/gate.sh            # ② 정적분석 (type-check·arch·gitleaks·lint)
      화면에 영향 주는 변경이면 → bash scripts/gate.sh --verify   # ③ 실제 Chrome 스모크 (PR1 이후)
3. 🔴 FAIL?  → 원인(파일/라인/diff) 보고 근본 수정 → 2번으로 (반복)
4. 🟢 전부 PASS → git commit  (pre-commit 훅이 ②를 한 번 더 막는 안전망)
5. feature 브랜치 push → base `verify-system` 로 PR (완성품만)
6. CI(GitHub Actions)가 서버에서 ②③ 재검사 = 우회 불가 백업 그물
7. ✅ 사람이 PR 리뷰 → 머지  (머지는 사람이, 지시가 있을 때만)
```

- **"실패 상태로 PR 올리기" 금지.** PR 은 이미 초록불인 **완성품**이어야 한다.
- 커밋이 막히면(pre-commit 빨간불) 정상이다 — 우회(`--no-verify`)하지 말고 고쳐라.
- ③ verify 스킬(`--verify`)과 verify-glowup 스킬은 **PR1 이후**에 추가된다.

## 명령 (실제로 돌릴 것)

- `pnpm dev:api` / `pnpm dev:admin` — 로컬 개발 서버.
- `pnpm gate` — **커밋 전 한 방 게이트**(type-check·arch·gitleaks·lint). `pnpm gate --verify` 는 PR1 이후.
- `pnpm type-check` — `pnpm -r exec tsc --noEmit`. **커밋/PR 전 반드시 통과.** CI 블로킹.
- `pnpm lint:check` — api eslint + admin next lint (에러 0 유지, --fix 없음). pre-commit 이 막음.
- `pnpm lint:arch` — 아키텍처 경계(`scripts/lint-arch.sh`).
- `pnpm test` — api jest e2e.

## 훅 활성화

`.githooks/` 를 쓴다(husky/lint-staged 의존성 없음). `pnpm install` 시 `prepare` 스크립트가
`git config core.hooksPath .githooks` 를 설정한다. 수동: `git config core.hooksPath .githooks`.

## 규칙 (lint/타입이 아직 강제 못 하는 것만)

- **공개 REST 층(`apps/api/src/public/`)은 admin GraphQL·auth 가드를 import 금지.** 공개 표면이 관리자 자격증명/API 에 섞이면 안 된다. `scripts/check-public-rest-isolation.mjs` 가 블로킹으로 강제.
- **비밀값에 `NEXT_PUBLIC_` 금지.** 그 접두사는 클라이언트 번들에 박힌다. `scripts/check-no-public-secrets.mjs` 가 신규 위반을 차단.
- 반복되는 규칙을 여기 더 적지 말고 eslint 규칙이나 `scripts/lint-arch.sh` 로 승격하라(강제되는 층이 이긴다).
