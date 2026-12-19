import test from "node:test";
import assert from "node:assert/strict";
import {
  isAdvertiserInRoom,
  validateAdvertisingToken,
  MAX_ADVERTISING_TOKEN_BYTES,
  PROVISIONAL_BLUETOOTH_RSSI_THRESHOLD_DBM,
  validateBackendSessionToken,
} from "./advertiser-policy.ts";

test("advertiser requires a backend-provided session token", () => {
  assert.equal(validateBackendSessionToken("  backend-token  "), "backend-token");
  assert.throws(() => validateBackendSessionToken(" "), /backend-provided/);
});

test("provisional RSSI threshold is inclusive and bounded", () => {
  assert.equal(isAdvertiserInRoom(-65), true);
  assert.equal(isAdvertiserInRoom(-66), false);
  assert.equal(isAdvertiserInRoom(Number.NaN), false);
  assert.equal(PROVISIONAL_BLUETOOTH_RSSI_THRESHOLD_DBM, -65);
});

test("advertising payload rejects tokens larger than BLE payload limit", () => {
  assert.equal(validateAdvertisingToken("rotating-token"), "rotating-token");
  assert.throws(
    () => validateAdvertisingToken("x".repeat(MAX_ADVERTISING_TOKEN_BYTES + 1)),
    /too long/,
  );
});
