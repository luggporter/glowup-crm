// verification-gate.mjs 의 checkTrailer 단위 테스트 (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTrailer } from './verification-gate.mjs';

test('유효한 Verified-By 마커 통과', () => {
  assert.equal(checkTrailer('feat: x\n\nVerified-By: check').ok, true);
  assert.equal(checkTrailer('feat: x\n\nVerified-By: e2e-smoke, models').ok, true);
});

test('잘못된 마커는 실패', () => {
  const r = checkTrailer('feat: x\n\nVerified-By: bogus');
  assert.equal(r.ok, false);
  assert.match(r.reason, /잘못된 마커/);
});

test("none 과 실제 마커 동시 사용은 모순으로 실패", () => {
  const r = checkTrailer('feat: x\n\nVerified-By: none, check');
  assert.equal(r.ok, false);
  assert.match(r.reason, /모순/);
});

test('Unverified-Reason 으로 정당화하면 통과', () => {
  assert.equal(checkTrailer('feat: x\n\nUnverified-Reason: 문서만 변경').ok, true);
});

test('트레일러가 아예 없으면 실패', () => {
  const r = checkTrailer('feat: x\n\n본문만 있고 트레일러 없음');
  assert.equal(r.ok, false);
  assert.match(r.reason, /트레일러가 없음/);
});

test('구분자뿐인 Verified-By(쉼표만)는 실패', () => {
  const r = checkTrailer('feat: x\n\nVerified-By: ,');
  assert.equal(r.ok, false);
  assert.match(r.reason, /실제 마커가 없음/);
});
