#!/usr/bin/env bash
# 역피라미드 ②③ 로컬 게이트 — 에이전트가 "완벽해질 때까지" 루프 도는 대상 (AGENTS.md 개발 루프).
#
#   bash scripts/gate.sh            # ② 정적분석만 (빠름: type-check·arch·gitleaks·lint)
#   bash scripts/gate.sh --verify   # ②+③ 검증까지 (느림: 앱 띄워 Chrome 스모크, PR1 이후)
#
# 하나라도 빨간불이면 exit 1. 원인을 고치고 다시 돌린다. 전부 초록불일 때만 커밋.
set -uo pipefail
cd "$(dirname "$0")/.."

RUN_VERIFY=0
[ "${1:-}" = "--verify" ] && RUN_VERIFY=1

pass=0; fail=0
step() { printf '\n▶ %s\n' "$1"; }
ok()   { echo "  ✅ $1"; pass=$((pass+1)); }
bad()  { echo "  ❌ $1"; fail=$((fail+1)); }

# ② codegen (타입체크 선행 — fresh checkout 에서 src/gql·.next/types 가 없으면 tsc 가 깨진다)
step "codegen (admin gql + Next 라우트 타입)"
if pnpm run codegen:all; then ok "codegen 완료"; else bad "codegen 실패 — 위 출력 확인"; fi

# ② type-check (블로킹) — 워크스페이스 전체 tsc --noEmit
step "type-check (tsc --noEmit)"
if pnpm -r exec tsc --noEmit; then ok "타입 통과"; else bad "타입 에러 — 위 출력의 파일을 고쳐라"; fi

# ② arch 경계 (블로킹)
step "arch 경계 (scripts/lint-arch.sh)"
if bash scripts/lint-arch.sh; then ok "아키텍처 경계 통과"; else bad "arch 위반 — 위 목록을 고쳐라"; fi

# ② secret scan (gitleaks 있으면 블로킹, 없으면 경고 — CI 가 최종 그물)
step "gitleaks (secret scan)"
if command -v gitleaks >/dev/null 2>&1; then
  if gitleaks dir . -c .gitleaks.toml --redact --no-banner --exit-code 1; then ok "시크릿 없음"; else bad "시크릿 유출 — 제거하고 키 재발급"; fi
else
  echo "  ⚠️  gitleaks 미설치 — 로컬 스캔 건너뜀 (CI 가 막는다). 설치: brew install gitleaks"
fi

# ② lint (블로킹 — eslint 에러 0 베이스라인. api·admin 두 워크스페이스, --fix 없이)
step "lint (api eslint + admin next lint)"
if pnpm --filter @glowup/api exec eslint "src/**/*.ts" "test/**/*.ts" && pnpm --filter @glowup/admin run lint; then ok "lint 통과(에러 0)"; else bad "lint 에러 — 위 출력을 고쳐라"; fi

# ③ verify (옵션 — 앱 실행 + Chrome 스모크 + 스크린샷). PR1 에서 스킬 추가.
if [ "$RUN_VERIFY" -eq 1 ]; then
  step "verify (③ 실제 Chrome 스모크)"
  if [ -x "./.claude/skills/verify-glowup/verify.sh" ]; then
    if ./.claude/skills/verify-glowup/verify.sh; then ok "검증 통과 — .verify-out/ 스크린샷 확인"; else bad "검증 실패 — .verify-out/report.txt 의 diff 를 보고 고쳐라"; fi
  else
    echo "  ⚠️  verify-glowup 스킬 아직 없음(PR1). ② 만 돌렸다."
  fi
else
  echo ""
  echo "ℹ️  ③ verify 생략됨. 화면에 영향 주는 변경이면 'bash scripts/gate.sh --verify'."
fi

echo ""
echo "════════════════════════════════════"
if [ "$fail" -eq 0 ]; then
  echo "🟢 GATE PASS (${pass} 통과) — 커밋해도 된다."
  exit 0
else
  echo "🔴 GATE FAIL (${fail} 실패 / ${pass} 통과) — 고치고 다시 'bash scripts/gate.sh'. 커밋 금지."
  exit 1
fi
