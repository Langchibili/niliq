import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createBluetoothToken,
  createBluetoothTokenWhenRequired,
  validateBluetoothRotationInterval,
  verifyBluetoothToken,
} from '../src/utils/bluetooth-token.ts';

const secret = 'secure-session-secret-with-at-least-32-bytes';

test('Bluetooth token matches the HMAC of its current rotation interval', () => {
  const token = createBluetoothToken(secret, 90_000, 45);
  assert.equal(verifyBluetoothToken(token, secret, 90_000, 45), true);
});

test('accepts the previous interval but rejects a token two intervals old', () => {
  const previous = createBluetoothToken(secret, 45_000, 45);
  const expired = createBluetoothToken(secret, 0, 45);
  assert.equal(verifyBluetoothToken(previous, secret, 90_000, 45), true);
  assert.equal(verifyBluetoothToken(expired, secret, 90_000, 45), false);
});

test('rejects malformed, tampered, and differently keyed tokens', () => {
  const token = createBluetoothToken(secret, 90_000, 45);
  const tampered = `${token[0] === 'A' ? 'B' : 'A'}${token.slice(1)}`;
  assert.equal(verifyBluetoothToken(tampered, secret, 90_000, 45), false);
  assert.equal(verifyBluetoothToken(token, 'different-session-secret', 90_000, 45), false);
  assert.equal(verifyBluetoothToken('not-a-token', secret, 90_000, 45), false);
});

test('rotation interval validation rejects unsafe intervals', () => {
  assert.equal(validateBluetoothRotationInterval(45), 45);
  assert.equal(validateBluetoothRotationInterval(0), null);
  assert.equal(validateBluetoothRotationInterval(3601), null);
});

test('session token is omitted when Bluetooth verification is disabled', () => {
  assert.equal(createBluetoothTokenWhenRequired(false, secret, 90_000, 45), undefined);
  const token = createBluetoothTokenWhenRequired(true, secret, 90_000, 45);
  assert.ok(token);
  assert.equal(verifyBluetoothToken(token, secret, 90_000, 45), true);
});
