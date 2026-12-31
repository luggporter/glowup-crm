// PR3 — done_when 완료 계약 (worklane 패턴). 완료조건을 태스크에 strict 로 고정.
// 재시도가 수락기준을 잃어 무한루프 도는 사고를 막는다(값은 .claude/task-template.md 참고).
//
//   import { validateDoneWhen } from './done-when.mjs'
//   validateDoneWhen(arr) → { valid: boolean, errors: string[] }
//
// DoneWhen = 다음 중 하나(strict, 추가 키 금지):
//   { command: string } | { test: string } | { suite: 'changed'|'full' }
//   | { manual: string } | { repro: boolean } | { browser: string }

const VARIANTS = {
  command: (v) => typeof v === 'string' && v.length > 0,
  test: (v) => typeof v === 'string' && v.length > 0,
  suite: (v) => v === 'changed' || v === 'full',
  manual: (v) => typeof v === 'string' && v.length > 0,
  repro: (v) => typeof v === 'boolean',
  browser: (v) => typeof v === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(v),
};

export function validateDoneWhen(arr) {
  const errors = [];
  if (!Array.isArray(arr))
    return { valid: false, errors: ['done_when 은 배열이어야 함'] };
  if (arr.length < 1)
    errors.push('done_when 은 최소 1개 조건이 필요(빈 완료기준 금지)');
  arr.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      errors.push(`[${idx}] 객체가 아님`);
      return;
    }
    const keys = Object.keys(item);
    if (keys.length !== 1) {
      errors.push(`[${idx}] 정확히 1개 키여야 함(strict): ${keys.join(',')}`);
      return;
    }
    const k = keys[0];
    // own-property 로만 확인: in 은 Object.prototype 상속 키(constructor 등)까지 통과시킨다.
    if (!Object.prototype.hasOwnProperty.call(VARIANTS, k)) {
      errors.push(`[${idx}] 알 수 없는 조건 '${k}'`);
      return;
    }
    if (!VARIANTS[k](item[k]))
      errors.push(`[${idx}] '${k}' 값이 잘못됨: ${JSON.stringify(item[k])}`);
  });
  return { valid: errors.length === 0, errors };
}

// CLI: node done-when.mjs <task.json>  → done_when 필드 검증
if (
  process.argv[1] &&
  process.argv[1].endsWith('done-when.mjs') &&
  process.argv[2]
) {
  const fs = await import('node:fs');
  const task = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const r = validateDoneWhen(task.done_when);
  if (!r.valid) {
    console.error('❌ done_when 유효하지 않음:');
    r.errors.forEach((e) => console.error('  ' + e));
    process.exit(1);
  }
  console.log('✅ done_when 유효');
  process.exit(0);
}
