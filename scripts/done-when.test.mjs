// done-when.mjs 의 validateDoneWhen 단위 테스트 (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateDoneWhen } from './done-when.mjs';

test('단일 키 조건 하나면 유효', () => {
  assert.equal(validateDoneWhen([{ test: 'pnpm test:e2e' }]).valid, true);
  assert.equal(validateDoneWhen([{ suite: 'full' }]).valid, true);
});

test('빈 배열은 무효(빈 완료기준 금지)', () => {
  const r = validateDoneWhen([]);
  assert.equal(r.valid, false);
  assert.match(r.errors.join(' '), /최소 1개/);
});

test('한 항목에 키 2개면 무효(strict)', () => {
  const r = validateDoneWhen([{ test: 'a', suite: 'full' }]);
  assert.equal(r.valid, false);
  assert.match(r.errors.join(' '), /정확히 1개 키/);
});

test('알 수 없는 키는 무효', () => {
  const r = validateDoneWhen([{ bogus: 'x' }]);
  assert.equal(r.valid, false);
  assert.match(r.errors.join(' '), /알 수 없는 조건/);
});

test('상속 프로토타입 키(constructor)는 무효(own-property만 인정)', () => {
  const r = validateDoneWhen([{ constructor: 'x' }]);
  assert.equal(r.valid, false);
  assert.match(r.errors.join(' '), /알 수 없는 조건/);
});

test('suite 값이 잘못되면 무효', () => {
  const r = validateDoneWhen([{ suite: 'sometimes' }]);
  assert.equal(r.valid, false);
  assert.match(r.errors.join(' '), /값이 잘못됨/);
});
