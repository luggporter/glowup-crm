// PR3 — reproduction gate (fail-without 테스트). worklane 패턴.
// 변경이 "진짜 의미 있나" 증명: 새 테스트가 merge-base(변경 전)에서 실패하고 head(변경 후)에서 통과해야 한다.
// 그냥 통과만 하는 "공허(vacuous)" 변경을 걸러낸다.
//
//   node scripts/repro-gate.mjs "<test command>" [baseRef]
//   예: node scripts/repro-gate.mjs "pnpm --filter @glowup/api test:e2e" origin/verify-system
//
// ⚠️ 스캐폴드: 오프라인에서 미실행. git worktree 로 base 코드+현재 테스트를 조합해 돌린다.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const testCmd = process.argv[2];
const baseRef = process.argv[3] || 'origin/verify-system';
if (!testCmd) {
  console.error('사용: node scripts/repro-gate.mjs "<test command>" [baseRef]');
  process.exit(2);
}

function sh(cmd, opts = {}) {
  return execSync(cmd, { stdio: 'pipe', encoding: 'utf8', ...opts });
}
// 'pass' | 'fail' | 'setup-error'
//   setup-error = 러너/바이너리 부재(ENOENT)·command-not-found(127)·비-테스트 실행 실패.
//   base 워크트리엔 node_modules 가 없어 러너가 애초에 안 돈다 → 이걸 "테스트 실패" 로 착각하면 가짜 repro 통과.
function testOutcome(cwd) {
  try {
    execSync(testCmd, { cwd, stdio: 'pipe' });
    return 'pass';
  } catch (e) {
    if (e && (e.code === 'ENOENT' || e.errno === 'ENOENT' || e.status === 127))
      return 'setup-error';
    return 'fail';
  }
}
class SetupError extends Error {}
function abortSetup(msg) {
  throw new SetupError(msg);
}

let headPass = null;
let baseFail = null;
let setupError = null;
const wt = fs.mkdtempSync(path.join(os.tmpdir(), 'repro-'));
try {
  // 1) head(현재 트리)에서 통과?
  const headOutcome = testOutcome(process.cwd());
  if (headOutcome === 'setup-error')
    abortSetup(`head 에서 테스트 러너 실행 불가: ${testCmd}`);
  headPass = headOutcome === 'pass';

  // 2) base 코드 + 현재 테스트 파일로 실패?  → git worktree 로 base 체크아웃 후, 변경된 테스트 파일만 덮어씀
  const mergeBase = sh(`git merge-base ${baseRef} HEAD`).trim();
  sh(`git worktree add --detach "${wt}" ${mergeBase}`);
  // 변경된 테스트/스펙 파일을 head 버전으로 덮어써 "새 테스트 vs 옛 코드" 를 만든다
  const changed = sh(
    `git diff --name-only ${mergeBase} HEAD -- '*.test.*' '*.spec.*' '*.e2e-spec.*'`,
  )
    .split('\n')
    .filter(Boolean);
  if (changed.length === 0)
    abortSetup('no changed tests to prove repro — 변경된 테스트 파일 없음');
  for (const f of changed) {
    const content = sh(`git show HEAD:${f}`);
    fs.mkdirSync(path.join(wt, path.dirname(f)), { recursive: true });
    fs.writeFileSync(path.join(wt, f), content);
  }
  const baseOutcome = testOutcome(wt); // base 코드에서 새 테스트가 실패해야 repro 성립
  if (baseOutcome === 'setup-error')
    abortSetup(
      `base 워크트리에서 테스트 러너 실행 불가(node_modules 부재 가능성): ${testCmd}`,
    );
  baseFail = baseOutcome === 'fail';
} catch (e) {
  if (e instanceof SetupError) setupError = e.message;
  else console.error('repro-gate 실행 오류(스캐폴드):', e.message);
} finally {
  try {
    sh(`git worktree remove --force "${wt}"`);
  } catch {}
}

if (setupError) {
  console.error(`❌ setup error, cannot establish repro — ${setupError}`);
  process.exit(2);
}

console.log(`head 통과: ${headPass} / base 실패(fail-without): ${baseFail}`);
if (headPass && baseFail) {
  console.log('✅ repro 통과 — 변경이 load-bearing');
  process.exit(0);
}
console.error(
  '❌ repro 미통과 — head 통과 && base 실패 여야 함(공허한 변경 의심)',
);
process.exit(1);
