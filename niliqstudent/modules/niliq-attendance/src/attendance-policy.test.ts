import test from "node:test";
import assert from "node:assert/strict";
import {
  canonicalJson,
  cosineSimilarityLeft,
  effectiveFaceThreshold,
  facePassesSimilarity,
  isInsideGeofence,
  GuestTemplateMemory,
  homeAreasForPolicy,
  mergeOfflineCheckIns,
  normalizeQueueRequirements,
  parseStudentPolicy,
  requiredAttendanceChecks,
  validateEnrollmentProfile,
  validateAbsenceReason,
  assertPeerCheckInOnline,
  MIN_FACE_THRESHOLD,
} from "./attendance-policy.ts";

test("face threshold never falls below 85", () => {
  assert.equal(effectiveFaceThreshold(70), MIN_FACE_THRESHOLD);
  assert.equal(effectiveFaceThreshold(91), 91);
  assert.equal(effectiveFaceThreshold(Number.NaN), MIN_FACE_THRESHOLD);
});

test("check-in payload canonicalization is deterministic", () => {
  const payload = {
    sessionId: "session-1",
    studentId: "student-1",
    deviceId: "device-1",
    bluetoothToken: "rotating-token",
    latitude: 1,
    longitude: 2,
    faceScore: 93,
    timestamp: 123,
  };
  const first = canonicalJson(payload);
  const second = canonicalJson(payload);
  assert.equal(first, second);
  assert.deepEqual(JSON.parse(first), payload);
});

test("cosine similarity supports exact matching and rejects invalid vectors", () => {
  assert.equal(cosineSimilarityLeft([1, 0], [1, 0]), 1);
  assert.equal(cosineSimilarityLeft([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarityLeft([1], [1, 2]), null);
  assert.equal(cosineSimilarityLeft([], []), null);
});

test("face matching never accepts below the 85 percent floor", () => {
  assert.equal(facePassesSimilarity([1, 0], [0.84, 0.54], 85), false);
  assert.equal(facePassesSimilarity([1, 0], [0.86, 0.51], 85), true);
  assert.equal(facePassesSimilarity([1, 0], [0.80, 0.60], 70), false);
});

test("geofence is inclusive and rejects invalid radius", () => {
  assert.equal(isInsideGeofence(10, 10, 10, 10, 25), true);
  assert.equal(isInsideGeofence(10.001, 10.001, 10, 10, 1), false);
  assert.equal(isInsideGeofence(10, 10, 10, 10, 0), false);
});

test("guest template memory can be cleared", () => {
  const memory = new GuestTemplateMemory();
  memory.set("vector");
  memory.clear();
  assert.equal(memory.get(), null);
});

test("home areas include only policy-enabled student areas", () => {
  assert.deepEqual(homeAreasForPolicy({
    allowAttendanceTaking: true,
    allowQueueManagement: false,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  }), ["attendance"]);
  assert.deepEqual(homeAreasForPolicy({
    allowAttendanceTaking: false,
    allowQueueManagement: true,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  }), ["queues"]);
  assert.deepEqual(homeAreasForPolicy({
    allowAttendanceTaking: true,
    allowQueueManagement: true,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  }), ["attendance", "queues"]);
  assert.deepEqual(homeAreasForPolicy({
    allowAttendanceTaking: false,
    allowQueueManagement: false,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  }), []);
});

test("borrowed-phone guest check-in requires an online connection", () => {
  assert.throws(
    () => assertPeerCheckInOnline(false),
    /requires an online connection/,
  );
  assert.doesNotThrow(() => assertPeerCheckInOnline(true));
});

test("policy snapshots preserve fallback values only for missing booleans", () => {
  assert.deepEqual(parseStudentPolicy({
    allowAttendanceTaking: true,
    allowQueueManagement: false,
  }, {
    allowAttendanceTaking: false,
    allowQueueManagement: true,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  }), {
    allowAttendanceTaking: true,
    allowQueueManagement: false,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  });
});

test("required checks follow the snapshot and always include guest face", () => {
  assert.deepEqual(requiredAttendanceChecks({
    allowAttendanceTaking: true,
    allowQueueManagement: true,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  }), ["gps", "bluetooth", "face"]);
  assert.deepEqual(requiredAttendanceChecks({
    allowAttendanceTaking: true,
    allowQueueManagement: true,
    takeAttendanceWithoutGeofencingVenue: true,
    takeAttendanceWithoutBluetooth: true,
    takeAttendanceWithoutImageRecognition: true,
  }, true), ["face"]);
});

test("offline queue sync removes only confirmed synced records", () => {
  assert.deepEqual(
    mergeOfflineCheckIns([{ id: "one" }, { id: "two" }], new Set(["one"])),
    [{ id: "two" }],
  );
});

test("queue requirements are bounded and omit blanks and duplicates", () => {
  assert.deepEqual(normalizeQueueRequirements([" NRC ", "", "nrc", "Result slip"]), ["NRC", "Result slip"]);
});

test("enrollment cannot complete before consent, face template and signature", () => {
  assert.equal(validateEnrollmentProfile({
    studentId: "20240001",
    email: "student@example.com",
    consent: false,
    faceTemplateCaptured: true,
    signatureCaptured: true,
  }), "Consent is required before face capture.");
  assert.equal(validateEnrollmentProfile({
    studentId: "20240001",
    email: "student@example.com",
    consent: true,
    faceTemplateCaptured: true,
    signatureCaptured: true,
  }), null);
});

test("absence reason rejects blank and overlong text", () => {
  assert.equal(validateAbsenceReason("   "), "Enter an absence reason.");
  assert.equal(validateAbsenceReason("x".repeat(501)), "Keep the absence reason to 500 characters or fewer.");
  assert.equal(validateAbsenceReason("Family emergency"), null);
});
