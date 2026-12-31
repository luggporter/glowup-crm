// merge-decision.mjs 의 mergeDecision 단위 테스트 (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeDecision } from './merge-decision.mjs';

const pass = { name: 'quality', status: 'pass' };
const goodVerdict = { patch_correct: true, test_correct: true, confidence: 'high' };

test('필수 체크 0개면 fail-closed(merge false)', () => {
  const r = mergeDecision({ requiredChecks: [], repro: 'pass', verdict: goodVerdict, risk: 'normal' });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join(' '), /no required checks/);
});

test('verdict 없으면 merge false(fail-closed)', () => {
  const r = mergeDecision({ requiredChecks: [pass], repro: 'pass', verdict: null, risk: 'normal' });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join(' '), /no evaluator verdict/);
});

test('실패한 체크가 있으면 merge false', () => {
  const r = mergeDecision({
    requiredChecks: [pass, { name: 'verify', status: 'fail' }],
    repro: 'pass',
    verdict: goodVerdict,
    risk: 'normal',
  });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join(' '), /not green/);
});

test("risk 'high' 면 merge false(사람 승인 필요)", () => {
  const r = mergeDecision({ requiredChecks: [pass], repro: 'pass', verdict: goodVerdict, risk: 'high' });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join(' '), /risk not 'normal'/);
});

test('risk 누락이면 merge false(fail-closed)', () => {
  const r = mergeDecision({ requiredChecks: [pass], repro: 'pass', verdict: goodVerdict });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join(' '), /risk not 'normal'/);
});

test('risk 미지값이면 merge false(fail-closed)', () => {
  const r = mergeDecision({ requiredChecks: [pass], repro: 'pass', verdict: goodVerdict, risk: 'weird' });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join(' '), /risk not 'normal'/);
});

test('patch_correct 가 문자열 "false" 면 merge false(엄격 boolean)', () => {
  const r = mergeDecision({
    requiredChecks: [pass],
    repro: 'pass',
    verdict: { patch_correct: 'false', test_correct: true, confidence: 'high' },
    risk: 'normal',
  });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join(' '), /patch_correct not a boolean/);
});

test('verdict 필드가 비-boolean(숫자)이면 merge false', () => {
  const r = mergeDecision({
    requiredChecks: [pass],
    repro: 'pass',
    verdict: { patch_correct: true, test_correct: 1, confidence: 'high' },
    risk: 'normal',
  });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join(' '), /test_correct not a boolean/);
});

test('전부 초록 + high-confidence verdict + repro pass + normal risk 면 merge true', () => {
  const r = mergeDecision({ requiredChecks: [pass], repro: 'pass', verdict: goodVerdict, risk: 'normal' });
  assert.equal(r.merge, true);
  assert.deepEqual(r.reasons, []);
});
