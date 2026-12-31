#!/usr/bin/env bash
# verify-glowup (③ 런타임 검증) — glowup-crm admin(Next.js) 을 오프라인·격리로 띄워 실제 Chrome 으로 구동.
# 포테토 create-verification-skill 패턴 + 오프라인 방식 + 증거 모델.
#
#   ./.claude/skills/verify-glowup/verify.sh            # build + start + journey 구동
#   ./.claude/skills/verify-glowup/verify.sh doctor     # ready 헬스체크만(read-only)
#
# 실행 검증됨(2026-12-31 첫 실행 PASS: login 스모크 desktop·mobile). 산출물(초안 아님).
#    오프라인 샌드박스에서 작성됨 — 첫 실행에서 포트/셀렉터/빌드 이슈를 잡아 deliverable 로 만든다.
#
# 오프라인 보장: env -i 로 환경 스크럽 + NEXT_PUBLIC_API_ORIGIN 을 도달불가 더미(127.0.0.1:1)로 주입.
# 외부 트래픽은 check.mjs 가 Playwright 레벨에서 차단한다 → 실제 프로덕션 미접촉.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
SKILL_DIR=".claude/skills/verify-glowup"
OUT=".verify-out"; mkdir -p "$OUT"

MODE="${1:-run}"

# --- 빈 포트 ---
PORT="${PORT:-}"
if [ -z "$PORT" ]; then PORT=$(node -e "const n=require('net');const s=n.createServer();s.listen(0,()=>{console.log(s.address().port);s.close()})"); fi
BASE="http://127.0.0.1:${PORT}"

# --- 더미 env (admin 이 읽는 NEXT_PUBLIC_API_ORIGIN 을 도달불가 값으로) ---
# admin 은 NEXT_PUBLIC_API_ORIGIN 하나만 클라이언트에서 읽는다(apps/admin). 외부로 절대 안 나가게 127.0.0.1:1.
dummy_env() {
  env -i PATH="$PATH" HOME="$HOME" NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NEXT_PUBLIC_API_ORIGIN="http://127.0.0.1:1" \
    "$@"
}

SERVER_PID=""
# 프로세스 그룹째 정리(pnpm → next → node 자식까지). 음수 PID = 그 그룹 전체에 시그널.
cleanup() {
  [ -n "$SERVER_PID" ] || return 0
  kill -- "-$SERVER_PID" 2>/dev/null || kill "$SERVER_PID" 2>/dev/null
}
trap cleanup EXIT

# --- 빌드 (이미 .next 있으면 재사용하려면 SKIP_BUILD=1) ---
if [ "${SKIP_BUILD:-0}" != "1" ]; then
  echo "▶ next build (dummy env)"; dummy_env pnpm --filter @glowup/admin build > "$OUT/build.log" 2>&1 || { echo "❌ build 실패 — $OUT/build.log"; exit 1; }
fi

# --- 기동 ---
# set -m: 백그라운드 잡을 독립 프로세스 그룹에 둔다 → $! 가 그룹 리더 PID → cleanup 의 kill -- -PID 가
# pnpm·next·node 자식까지 한 번에 정리(orphan 서버 방지). env 를 인라인으로 둬서 $! 가 실제 서버 프로세스.
set -m
env -i PATH="$PATH" HOME="$HOME" NODE_ENV=production \
  NEXT_TELEMETRY_DISABLED=1 \
  NEXT_PUBLIC_API_ORIGIN="http://127.0.0.1:1" \
  pnpm --filter @glowup/admin start -p "$PORT" > "$OUT/server.log" 2>&1 &
SERVER_PID=$!
set +m
echo "▶ next start -p $PORT (pid $SERVER_PID)"

if [ "$MODE" = "doctor" ]; then
  node "$SKILL_DIR/check.mjs" --doctor "$BASE" "$OUT"; exit $?
fi

# --- 구동 + 증거 ---
node "$SKILL_DIR/check.mjs" "$BASE" "$OUT"
rc=$?

# --- 프로비넌스 (어느 소스를 검증했나) ---
git rev-parse HEAD > "$OUT/revision.txt" 2>/dev/null || true
( git ls-files apps/admin/app apps/admin/src | xargs shasum 2>/dev/null | shasum | awk '{print $1}' ) > "$OUT/files.sha256" 2>/dev/null || true

echo ""; echo "증거: $OUT/  (report.txt · PNG · server.log · revision.txt)"
exit $rc
