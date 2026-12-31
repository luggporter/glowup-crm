// 커스텀 규칙 (역피라미드 ② 승격): NEXT_PUBLIC_ 접두사에 비밀 성격 이름 금지.
// NEXT_PUBLIC_* 는 클라이언트 번들에 박혀 브라우저에 노출된다. TOKEN/SECRET/PASSWORD/PRIVATE_KEY 는 비밀이므로 금지.
// 기존 부채(allowlist)는 동결하고 "신규 위반"만 차단한다.
//
// 사용:
//   node scripts/check-no-public-secrets.mjs            # 추적 파일 전체 스캔(allowlist 제외) → 위반 시 exit 1
//   node scripts/check-no-public-secrets.mjs <dir>      # probe: 그 폴더만 스캔(검사기 자가검증용)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PAT = /NEXT_PUBLIC_[A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|PRIVATE_KEY)/g;
const SELF = 'check-no-public-secrets'; // 자기/probe 파일은 스캔 제외(규칙 문자열 자체를 오탐 안 하게)
const PROBES = '-probes/'; // 모든 probe 픽스처 폴더는 repo 모드 제외(자가검증 전용, 실제 게이트엔 안 걸림)
const EXT = /\.(ts|tsx|js|jsx|mjs|cjs|env|example|json|md|ya?ml)$/;

function allowSet() {
  try {
    return new Set(
      JSON.parse(
        fs.readFileSync('scripts/check-no-public-secrets.allow.json', 'utf8'),
      ).allow,
    );
  } catch {
    return new Set();
  }
}
function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (EXT.test(e.name)) out.push(p);
  }
  return out;
}

const probeDir = process.argv[2];
const allow = allowSet();
// probe 모드: 주어진 폴더를 전부 스캔(픽스처 포함). repo 모드: 추적 파일에서 규칙 스크립트/allowlist/probe 폴더 제외.
const files = probeDir
  ? walk(probeDir)
  : // -z: NUL 구분 → 한글 등 비-ASCII 경로를 git 이 따옴표로 감싸 버리지 않게(필터에서 조용히 누락 방지)
    execSync('git ls-files -z', { encoding: 'utf8' })
      .split('\0')
      .filter(
        (f) => f && EXT.test(f) && !f.includes(SELF) && !f.includes(PROBES),
      );

const violations = [];
for (const f of files) {
  let txt;
  try {
    txt = fs.readFileSync(f, 'utf8');
  } catch {
    continue;
  }
  for (const m of txt.matchAll(PAT)) {
    if (!allow.has(m[0])) violations.push(`${f}: ${m[0]}`);
  }
}

if (violations.length) {
  console.error('❌ [no-public-secrets] NEXT_PUBLIC_ 비밀값 금지 위반(신규):');
  violations.forEach((v) => console.error('  ' + v));
  console.error(
    '  → 접두사를 떼고 서버 전용으로 읽어라. 불가피한 기존 부채면 allowlist 에 추가(사유 명시).',
  );
  process.exit(1);
}
console.log(
  `✅ [no-public-secrets] 통과 (스캔 ${files.length}파일, allowlist ${allow.size}개 동결)`,
);
process.exit(0);
