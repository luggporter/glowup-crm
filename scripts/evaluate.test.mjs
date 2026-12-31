// evaluate.mjs 의 assertJudgeDiffers / evaluate 단위 테스트 (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertJudgeDiffers, evaluate } from './evaluate.mjs';

test('작성자==평가자면 assertJudgeDiffers throw', () => {
  assert.throws(() => assertJudgeDiffers('claude', 'claude'), /달라야 함/);
});

test('작성자!=평가자면 assertJudgeDiffers 통과', () => {
  assert.doesNotThrow(() => assertJudgeDiffers('claude', 'codex'));
});

test('RUN_EVALUATOR 미설정이면 evaluate 는 dryRun 반환(실호출 안 함)', async () => {
  delete process.env.RUN_EVALUATOR;
  const r = await evaluate({ diff: 'diff', doneWhen: [{ test: 'x' }] });
  assert.equal(r.dryRun, true);
  assert.match(r.note, /RUN_EVALUATOR=1/);
});
