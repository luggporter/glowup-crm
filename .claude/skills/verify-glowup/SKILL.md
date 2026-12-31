---
name: verify-glowup
description: glowup-crm 관리자 대시보드(Next.js admin) 변경을 실제 Chrome에서 오프라인·격리로 구동해 검증한다. 화면 QA·회귀에 사용. gate.sh --verify 가 이걸 호출한다.
---

# verify-glowup (③ 런타임 검증)

실행 중인 glowup-crm admin 을 사용자처럼 구동해 작동을 증명한다. 외부 API(관리자 GraphQL)는 도달불가 더미 URL 로 묶어 **시크릿 0, 프로덕션 무접촉**으로 돈다. 보고는 PASS/FAIL/BLOCKED + 원인.

> ✅ **상태: 실행 검증됨(2026-12-31).** 첫 실행에서 login 스모크가 desktop(1440×900)·mobile(390×844) 양쪽 PASS — `res.ok()`(404 거부) + `input[type=email]`·`button[type=submit]` visible 확인, 증거 `.verify-out/`(PNG·report.txt·server.log·revision.txt·files.sha256). 오프라인 격리(외부 전부 abort, 127.0.0.1 로컬만 통과)로 프로덕션 무접촉. `@playwright/test`는 루트 devDep(브라우저는 `pnpm --filter @glowup/admin exec playwright install chromium`).

## Launch

레포 루트에서:
```bash
./.claude/skills/verify-glowup/verify.sh          # build + start + journey
SKIP_BUILD=1 ./.claude/skills/verify-glowup/verify.sh   # 기존 .next 재사용(빠름)
```
`verify.sh` 는 빈 포트를 잡고 `env -i` 로 환경을 비운 뒤 `NEXT_PUBLIC_API_ORIGIN` 을 도달불가 값(`http://127.0.0.1:1`)으로 주입해 admin 을 `pnpm --filter @glowup/admin build && start` 한다. 외부는 `check.mjs` 가 Playwright 레벨에서 차단한다. **ready = `/login` 이 5xx 아닌 응답.**

## Doctor

구동 가치 있나 1회 확인(read-only):
```bash
./.claude/skills/verify-glowup/verify.sh doctor
```
`check.mjs --doctor` 가 `/login` 을 최대 60초 폴링. ready 안 되면 **BLOCKED**(exit 2)로 멈춘다 — 환경 결함을 FAIL 로 오인하지 않기 위함.

## Drive

`check.mjs` 가 실제 Chromium 으로 **1440·390 두 뷰포트**를 돈다. 안정 핸들(라우트 경로) 우선, 좌표 클릭 금지. 외부 트래픽은 차단, 같은-오리진(127.0.0.1)만 통과.
- 현재 journey: **login 스모크** — `/login` 렌더 + "Application error" 부재 + 콘텐츠 존재.
- 후속 journey(TODO): 캠페인 대시보드(API+MySQL+auth 세션 필요). `features/README.md` 참고.

## Evidence

증거는 `<repo>/.verify-out/` 에: `report.txt`(PASS/FAIL), 뷰포트별 PNG, `console.log`, `network-failed.log`, `server.log`, `build.log`, 그리고 프로비넌스 `revision.txt`(검증 시점 git HEAD)+`files.sha256`.
**증거 기준(포테토 Proof bar): report.txt 의 PASS 를 믿지 말고 PNG 를 실제로 열어봐라.** 외부 의존(실 GraphQL)은 차단되므로 "통과"로 세지 않는다 — 필요하면 SKIP + 이유.

## Cleanup

`verify.sh` 는 EXIT 트랩으로 **자기가 띄운 서버 PID 만** 내린다(프로세스명 kill 금지). 증거(.verify-out/)는 지우지 않는다.

## Helpers

- `verify.sh` — 런처(위 Launch).
- `check.mjs` — Playwright 드라이버. `node check.mjs [--doctor] <base> <out>` 직접 호출 가능.

## 기능 맵

`features/README.md` 참고. 앱이 바뀌면 이 맵과 journey 를 같은 PR 에서 갱신한다.
