import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateCheckin,
  hasPassedRequiredChecks,
} from '../src/utils/checkin-policy.ts';

const faceResult = {
  passed: true,
  score: 90,
  modelVersion: 'mobilefacenet-v1',
  sessionId: 'session-1',
  bindingId: '3-12-20240001',
};

function settings(
  withoutGeofence: boolean,
  withoutBluetooth: boolean,
  withoutFace: boolean,
) {
  return {
    allowAttendanceTaking: true,
    takeAttendanceWithoutGeofencingVenue: withoutGeofence,
    takeAttendanceWithoutBluetooth: withoutBluetooth,
    takeAttendanceWithoutImageRecognition: withoutFace,
    faceSimilarityThresholdPercent: 85,
  };
}

function input(
  withoutGeofence: boolean,
  withoutBluetooth: boolean,
  withoutFace: boolean,
) {
  return {
    settings: settings(withoutGeofence, withoutBluetooth, withoutFace),
    gps: { inGeofence: true, mockLocation: false },
    bluetoothTokenValid: true,
    faceResult,
    sessionId: 'session-1',
    bindingId: '3-12-20240001',
  };
}

test('all eight policy combinations accept when every required check passes', () => {
  for (let mask = 0; mask < 8; mask += 1) {
    const without = [
      (mask & 1) !== 0,
      (mask & 2) !== 0,
      (mask & 4) !== 0,
    ];
    const result = evaluateCheckin(input(without[0], without[1], without[2]));
    assert.equal(result.accepted, true, `settings combination ${mask}`);
  }
});

test('each required check fails with its own code for all policy combinations', () => {
  for (let mask = 0; mask < 8; mask += 1) {
    const without = [
      (mask & 1) !== 0,
      (mask & 2) !== 0,
      (mask & 4) !== 0,
    ];
    const base = input(without[0], without[1], without[2]);
    if (!without[0]) {
      const outside = evaluateCheckin({
        ...base,
        gps: { inGeofence: false, mockLocation: false },
      });
      assert.equal(outside.accepted, false, `GPS combination ${mask}`);
      if (!outside.accepted) assert.equal(outside.errorCode, 'OUTSIDE_GEOFENCE');

      const mocked = evaluateCheckin({
        ...base,
        gps: { inGeofence: true, mockLocation: true },
      });
      assert.equal(mocked.accepted, false, `mock-location combination ${mask}`);
      if (!mocked.accepted) assert.equal(mocked.errorCode, 'MOCK_LOCATION_DETECTED');
    }
    if (!without[1]) {
      const result = evaluateCheckin({ ...base, bluetoothTokenValid: false });
      assert.equal(result.accepted, false, `Bluetooth combination ${mask}`);
      if (!result.accepted) assert.equal(result.errorCode, 'BLUETOOTH_TOKEN_INVALID');
    }
    if (!without[2]) {
      const result = evaluateCheckin({ ...base, faceResult: { ...faceResult, score: 84 } });
      assert.equal(result.accepted, false, `face combination ${mask}`);
      if (!result.accepted) assert.equal(result.errorCode, 'FACE_SCORE_TOO_LOW');
    }
  }
});

test('disabled attendance rejects every check-in regardless of client checks', () => {
  const result = evaluateCheckin({
    ...input(false, false, false),
    settings: { ...settings(false, false, false), allowAttendanceTaking: false },
  });
  assert.equal(result.accepted, false);
  if (!result.accepted) assert.equal(result.errorCode, 'ATTENDANCE_DISABLED');
});

test('required GPS is rejected when there is no complete GPS evidence', () => {
  const result = evaluateCheckin({
    ...input(false, true, true),
    gps: undefined,
  });
  assert.equal(result.accepted, false);
  if (!result.accepted) assert.equal(result.errorCode, 'GPS_REQUIRED');
});

test('peer check-in always requires a bound, session-matched face result', () => {
  for (let mask = 0; mask < 8; mask += 1) {
    const without = [
      (mask & 1) !== 0,
      (mask & 2) !== 0,
      (mask & 4) !== 0,
    ];
    const result = evaluateCheckin({
      ...input(without[0], without[1], without[2]),
      isPeerCheckin: true,
      faceResult: undefined,
    });
    assert.equal(result.accepted, false, `peer combination ${mask}`);
    if (!result.accepted) assert.equal(result.errorCode, 'FACE_RESULT_REQUIRED');
  }
});

test('face results must match the session and device binding', () => {
  const result = evaluateCheckin({
    ...input(true, true, false),
    faceResult: { ...faceResult, bindingId: 'another-device' },
  });
  assert.equal(result.accepted, false);
  if (!result.accepted) assert.equal(result.errorCode, 'FACE_CONTEXT_MISMATCH');
});

test('host satisfies a peer check-in only after passing each required check', () => {
  assert.equal(
    hasPassedRequiredChecks(
      { gps: true, bluetooth: true, face: false },
      { gps: true, bluetooth: true, face: false },
    ),
    true,
  );
  assert.equal(
    hasPassedRequiredChecks(
      { gps: true, bluetooth: true, face: false },
      { gps: true, bluetooth: false, face: false },
    ),
    false,
  );
  assert.equal(hasPassedRequiredChecks(undefined, {}), false);
});
