#!/usr/bin/env bash
# 역피라미드 ② — 아키텍처 경계 검사 (lint/타입이 못 잡는 구조 규칙을 결정론적으로 강제).
# 산문 규칙(AGENTS.md)을 "넓은 층"에서 "싼 자동 검사"로 승격하는 자리.
# 통과=조용히 exit 0, 위반=목록 + exit 1 (커밋/CI 를 막는다).
set -uo pipefail
cd "$(dirname "$0")/.."

fail=0

# 규칙 1 (블로킹): 공개 REST 층(src/public/)은 admin GraphQL·auth 가드를 import 하지 않는다. probe 로 자가검증됨.
if ! node scripts/check-public-rest-isolation.mjs; then fail=1; fi

# 규칙 2 (블로킹): NEXT_PUBLIC_ 비밀값 금지 (신규만 차단, 기존은 allowlist 동결). probe 로 자가검증됨.
if ! node scripts/check-no-public-secrets.mjs; then fail=1; fi

if [ "$fail" -eq 0 ]; then
  echo "✅ [arch] 아키텍처 경계 통과 (블로킹 규칙 위반 없음)"
fi
exit "$fail"
