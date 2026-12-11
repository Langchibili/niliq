import test from 'node:test';
import assert from 'node:assert/strict';
import { validateQueuePayload } from '../src/utils/queue-validation.ts';
import { canManageQueue } from '../src/utils/queue-access.ts';

test('three requirements are trimmed and retain their input order', () => {
  const result = validateQueuePayload('  First year registration  ', [
    { text: 'NRC' },
    { text: 'Result slip' },
    { text: 'Admission letter' },
  ]);
  assert.equal(result.valid, true);
  if (!result.valid) return;
  assert.equal(result.title, 'First year registration');
  assert.deepEqual(result.requirements, [
    { text: 'NRC', order: 0 },
    { text: 'Result slip', order: 1 },
    { text: 'Admission letter', order: 2 },
  ]);
});

test('missing requirements become an empty list', () => {
  const result = validateQueuePayload('Registration queue', undefined);
  assert.equal(result.valid, true);
  if (result.valid) assert.deepEqual(result.requirements, []);
});

test('blank or out-of-range titles are rejected', () => {
  assert.equal(validateQueuePayload('  ', []).valid, false);
  assert.equal(validateQueuePayload('x'.repeat(121), []).valid, false);
});

test('more than 20 requirements are rejected', () => {
  assert.equal(validateQueuePayload('Registration queue', Array.from({ length: 21 }, (_, i) => ({
    text: `item-${i}`,
  })).map((entry) => ({ ...entry, text: entry.text.padEnd(3, 'x') }))).valid, false);
});

test('blank and overlong requirement text are rejected', () => {
  assert.equal(validateQueuePayload('Registration queue', [{ text: '  ' }]).valid, false);
  assert.equal(validateQueuePayload('Registration queue', [{ text: 'x'.repeat(101) }]).valid, false);
});

test('duplicate trimmed requirement text is rejected case-insensitively', () => {
  assert.equal(validateQueuePayload('Registration queue', [
    { text: 'NRC' },
    { text: ' nrc ' },
  ]).valid, false);
});

test('queue edits require the matching queue admin or an app admin', () => {
  assert.equal(canManageQueue({ isAppAdmin: false, isQueueAdmin: true, branchId: 7 }, 7), true);
  assert.equal(canManageQueue({ isAppAdmin: false, isQueueAdmin: true, branchId: 7 }, 8), false);
  assert.equal(canManageQueue({ isAppAdmin: false, isQueueAdmin: false }, 7), false);
  assert.equal(canManageQueue({ isAppAdmin: true, isQueueAdmin: false }, 8), true);
});
