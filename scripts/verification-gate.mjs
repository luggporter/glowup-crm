// PR4 — Verified-By 트레일러 게이트 (shenysun/bots 패턴). 커밋마다 "무엇을 검증했는지" 서명 강제.
// .githooks/commit-msg 가 호출. 3-모드: off(안봄)/observe(경고만)/enforce(차단).
// 환경변수 VERIFY_GATE_MODE 로 모드 지정(기본 observe — 소프트 도입).
//
//   Verified-By: check | e2e-smoke | e2e | models | none    (none = 미검증 표식)
//   또는  Unverified-Reason: <3자 이상 사유>
//
//   import { checkTrailer } from './verification-gate.mjs'
//   checkTrailer(msg) → { ok: boolean, reason: string }

const MARKERS = new Set(['check', 'e2e-smoke', 'e2e', 'models', 'none']);
const SCISSORS = /^#\s*-+\s*>8\s*-+/;

export function checkTrailer(message) {
  const lines = String(message || '').split('\n');
  let verifiedBy = null,
    justified = false;
  for (const raw of lines) {
    if (SCISSORS.test(raw)) break; // 시저 라인 아래(diff/주석)는 무시
    const vb = raw.match(/^Verified-By\s*:(.*)$/i);
    if (vb) verifiedBy = vb[1].trim();
    const ur = raw.match(
      /^(?:Unverified-Reason|Verification-Override)\s*:(.*)$/i,
    );
    if (ur && ur[1].trim().length >= 3) justified = true;
  }
  if (verifiedBy !== null) {
    if (verifiedBy === '')
      return { ok: false, reason: 'Verified-By 가 비어 있음' };
    const tokens = verifiedBy.split(/[,\s]+/).filter(Boolean);
    if (tokens.length === 0) // 'Verified-By: ,' 등 구분자뿐 → 실제 마커 없음
      return { ok: false, reason: 'Verified-By 에 실제 마커가 없음' };
    const bad = tokens.filter((t) => !MARKERS.has(t));
    if (bad.length)
      return {
        ok: false,
        reason: `잘못된 마커: ${bad.join(', ')} (허용: ${[...MARKERS].join('|')})`,
      };
    if (tokens.includes('none') && tokens.some((t) => t !== 'none'))
      return {
        ok: false,
        reason: "'none' 과 실제 마커를 함께 쓸 수 없음(모순)",
      };
    return { ok: true, reason: 'ok' };
  }
  if (justified) return { ok: true, reason: 'ok(unverified-reason)' };
  return {
    ok: false,
    reason: 'Verified-By 또는 Unverified-Reason 트레일러가 없음',
  };
}

// CLI(commit-msg 훅): node verification-gate.mjs <commit-msg-file>
if (
  process.argv[1] &&
  process.argv[1].endsWith('verification-gate.mjs') &&
  process.argv[2]
) {
  const fs = await import('node:fs');
  const mode = process.env.VERIFY_GATE_MODE || 'observe';
  if (mode === 'off') process.exit(0);
  const msg = fs.readFileSync(process.argv[2], 'utf8');
  const r = checkTrailer(msg);
  if (r.ok) process.exit(0);
  if (mode === 'enforce') {
    console.error(
      `❌ [verify-gate] ${r.reason} — 커밋에 'Verified-By: <marker>' 추가`,
    );
    process.exit(1);
  }
  // observe: 경고만 + 트레일러 자동 보강(none)
  console.error(
    `⚠️ [verify-gate/observe] ${r.reason} — 'Verified-By: none' 추가를 권장(차단 안 함)`,
  );
  process.exit(0);
}
