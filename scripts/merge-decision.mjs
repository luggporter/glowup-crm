// PR6 — 머지 판정 "순수 함수" (worklane 패턴). 모델은 hold만, 승인은 코드가 한다.
// 입력(여러 소스)을 받아 머지 가부를 결정론적으로 계산한다. verdict 없거나 체크 비면 fail-closed(보류).
//
//   import { mergeDecision } from './merge-decision.mjs'
//   mergeDecision(input) → { merge: boolean, reasons: string[] }
//
// input = {
//   requiredChecks: [{ name, status:'pass'|'fail'|'pending' }],  // CI 필수체크(quality/verify/gitleaks)
//   repro: 'pass'|'fail'|'none',                                 // PR3 repro 게이트 결과
//   verdict: { patch_correct, test_correct, confidence:'high'|'medium'|'low', unread?:string[] } | null,  // PR5 독립평가자
//   risk: 'normal'|'high',                                        // money/auth/secrets 변경이면 'high'
// }

export function mergeDecision(input) {
  const i = input || {};
  const reasons = [];

  // 1) 필수 체크: 하나도 없으면 "영원히 ready 아님"(설정 실수로 무검증 머지 방지)
  const checks = Array.isArray(i.requiredChecks) ? i.requiredChecks : [];
  if (checks.length === 0)
    reasons.push('no required checks configured: never ready (fail-closed)');
  for (const c of checks) {
    if (!c || c.status !== 'pass')
      reasons.push(
        `required check not green: ${c?.name ?? '?'}=${c?.status ?? 'missing'}`,
      );
  }

  // 2) repro 게이트(변경이 load-bearing 임을 증명): pass 아니면 보류
  if (i.repro !== 'pass')
    reasons.push(`repro gate not passed: ${i.repro ?? 'none'}`);

  // 3) 평가자 verdict — hold only. 없으면 fail-closed.
  const v = i.verdict;
  if (!v) {
    reasons.push('no evaluator verdict (fail-closed)');
  } else {
    // 엄격 boolean: 문자열 "false"(truthy)·숫자·누락 전부 승인 아님으로 처리(타입 혼입 = fail-closed).
    if (v.patch_correct !== true)
      reasons.push(
        typeof v.patch_correct === 'boolean'
          ? 'evaluator did not approve the patch'
          : `patch_correct not a boolean: ${JSON.stringify(v.patch_correct)}`,
      );
    if (v.test_correct !== true)
      reasons.push(
        typeof v.test_correct === 'boolean'
          ? 'evaluator doubts the test'
          : `test_correct not a boolean: ${JSON.stringify(v.test_correct)}`,
      );
    if (v.confidence !== 'high')
      reasons.push(`evaluator confidence ${v.confidence ?? 'unknown'}`);
    if (Array.isArray(v.unread) && v.unread.length)
      reasons.push(`evaluator did not read ${v.unread.join(', ')}`);
  }

  // 4) risk 는 정확히 'normal' 이어야 통과. 'high'·누락·미지값은 전부 보류(fail-closed).
  if (i.risk !== 'normal')
    reasons.push(
      `risk not 'normal' (${i.risk ?? 'missing'}): human approval required`,
    );

  return { merge: reasons.length === 0, reasons };
}
