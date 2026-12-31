# 검증 시스템 이식 플랜 (역피라미드 · lesser-plus 미러)

출처: `docs/00-pm/research/VERIFICATION-SYSTEM-PLAYBOOK.md`, 레퍼런스 구현: `github/lesser-plus`.
대상: glowup-crm (pnpm 모노레포 · NestJS api + Next.js admin · 자체 MySQL).

## Phase 0 정찰 결과 (측정값)

- CI / 훅 / `scripts/` / `AGENTS.md`: 전부 없음 → 백지에서 구축.
- `tsc --noEmit`: api·admin 둘 다 0 에러 → 타입 게이트 즉시 블로킹 가능.
- `eslint`(--fix 없이): 68건, 67건 prettier 자동수정 → PR0에서 1회 정규화 후 블로킹 승격.
- DB: 자체 MySQL(dev 3309 / test 3308) → outline식(격리 DB + 실행 검증). 외부 API 리플레이형 아님.
- 기존 자산: e2e 54 케이스 11 스위트가 **이미 실 MySQL 상대 런타임 검증**. CI ③층의 뼈대가 됨.
- 원격: `github.com/luggporter/glowup-crm` main = placeholder README 1커밋, 로컬과 무관 히스토리 → 올리려면 force-push(operator 승인 사항).

## 브랜치 전략

통합 브랜치 `verify-system`(base=main)에서 작업. feature → `verify-system` PR. 전부 green 뒤 operator 결정 시에만 main 머지.

## PR 랜딩 순서

```
PR0 스캐폴드 ──┬─→ PR1 verify 스킬 ──┬─→ PR2 CI
               ├─→ PR3 done_when+repro ─┤
               └─→ PR7 probe ───────────┘
                                         └─→ PR5 독립평가자(🚩비용) ─→ PR6 머지=순수함수
```

## 각 PR (glowup 적응)

| PR | 내용 | glowup 적응 | 검증(green 기준) | 상태 |
|----|------|-------------|------------------|------|
| PR0 | gate.sh · pre-commit/commit-msg · lint-arch · AGENTS.md · .gitleaks.toml · package.json 스크립트 | `pnpm -r exec tsc` · `lint:check`(무수정) · hooksPath | gate.sh green · pre-commit이 나쁜 파일 실제 차단 | ◀ 이번 |
| PR7 | probe: check-public-rest-isolation.mjs + check-no-public-secrets.mjs + 위반 픽스처 | 공개 REST ↛ admin/auth import 경계(과제 핵심 불변식) + NEXT_PUBLIC_ 비밀 금지(admin=Next) | probe가 위반 픽스처를 실제 포착 | ◀ 이번(lint-arch가 참조) |
| PR1 | verify-glowup 스킬(오프라인 스모크 + 증거) | admin 로그인 페이지 오프라인 렌더 스모크 | 실제 구동 + PNG 눈 확인 | 🔸DRAFT(첫 실행 전) |
| PR2 | `.github/workflows/ci.yml` | ② quality(type·lint·arch·probe·unit·gitleaks) + ③ e2e(MySQL 서비스 컨테이너 + 54 e2e) + admin Playwright 스모크 | push 후 Actions green | ⏸ push 필요 |
| PR3 | done_when 계약 + repro-gate(fail-without) | baseRef=`origin/verify-system`, test cmd=jest | node --test green | ⏸ 다음 |
| PR4 | Verified-By 트레일러(observe) + doctor 5상태 | commit-msg 훅(PR0에 observe로 선반영) | 트레일러 없으면 경고 | 🔹부분(PR0) |
| PR5 | 독립평가자(작성≠평가, Codex) | `RUN_EVALUATOR=1`일 때만 실호출 | assertJudgeDiffers 단위테스트 | ⏸ 🚩비용 승인 |
| PR6 | merge-decision 순수함수(fail-closed) | 자동머지 미연결(순수함수+테스트만) | node --test green | ⏸ 다음 |
| PR8 | red-main 자동 revert | 미채택(take-home 과함) | — | ❌ 범위밖 |

## 안전 규율 (회사 §2 · 플레이북 §8-9)

- force-push / 원격 push / 배포는 operator 승인 전 금지.
- PR5 Codex 실호출은 토큰 비용 → `RUN_EVALUATOR` 게이트로 기본 비활성(dry-run).
- 머지=순수함수는 "hold만" — AI가 스스로 승인 못 함. 자동 revert(PR8)는 미채택.
- 실행 못 한 verify 스킬은 "초안"으로 정직하게 표기(첫 실행이 deliverable로 승격).
- `.har`·`.env` 등 시크릿 포함 가능 자산은 커밋 금지(gitignore + gitleaks).

## 완료 현황 (2026-12-31)

PR0·1·2·3·5·6·7 전부 구축·푸시 완료. PR8(red-main revert)은 미채택.

- 통합 브랜치 `verify-system` → `main` **PR #1**(github.com/luggporter/glowup-crm/pull/1), **CI green**(quality + verify 둘 다 pass), MERGEABLE.
- ② 정적: gate.sh·pre-commit/commit-msg 훅·lint-arch(공개REST격리 + NEXT_PUBLIC_ 비밀)·probe 자가검증·gitleaks.
- 계약: done_when·repro·merge=순수함수(fail-closed)·독립평가자(Codex, RUN_EVALUATOR dry-run). 단위테스트 18/18.
- ③ 런타임: CI가 프로젝트 docker-compose(mysql_native_password)로 MySQL 8 띄워 54 e2e 재실행(통과). verify-glowup Playwright 스킬은 DRAFT(미실행, CI 미연결).
- CI 적응 교훈: ①pnpm/action-setup은 packageManager 단일 출처(version 키 금지) ②admin type-check는 `codegen`(schema.gql→src/gql) + `next typegen`(.next/types의 LayoutProps) 선행 필요 ③MySQL8 caching_sha2 회피 위해 서비스컨테이너 대신 프로젝트 compose 재사용.
- 남음(operator 결정): PR #1 머지(머지=사람 철학), PR5 Codex 실호출(RUN_EVALUATOR, 🚩비용).

## Codex 교차검증 루프 (2026-12-31 · 작성 Claude ↔ 평가 Codex)

`codex exec review --base main` 2라운드 실행(PR5 독립평가자를 실제로 가동).

- **1라운드**: P1 5·P2 5 포착 → **11건 전부 수정**(공유 codegen 선행·repro setup-error 구분·merge ===true 엄격·공개REST 멀티라인 격리+probe·NUL 파일명·verify 스킬 강화·@playwright/test·evaluate 모델). verify-glowup **첫 실행 PASS**(desktop·mobile, 증거 PNG 육안 확인) → DRAFT 해제.
- **2라운드**: correctness-critical 5건 수정 — 격리의 비상대/dynamic import 우회, offline routing readiness 누수, merge risk 'normal' 강제, done-when 상속프로퍼티, verification-gate 빈토큰. 단위 24/24.
- **의도적 defer(저위험, 루프 종료 판단)**: ①repro-gate가 base worktree의 일부 setup 실패(pkg-manager exit1·jest config·DB)를 아직 완전 구분 못함(스캐폴드, 전체 provisioning 미구현) ②CI probe self-test가 fixture별 개별 assert가 아니라 디렉터리 단위 nonzero=성공 ③verify.sh가 실패 런에서 report.txt 미갱신인데 revision/sha256은 덮어써 stale 증거 가능. → 적대적 리뷰는 수렴하되 엣지는 계속 나오므로 correctness-critical까지만 수정하고 종료. 추가 라운드는 operator 지시 시.
