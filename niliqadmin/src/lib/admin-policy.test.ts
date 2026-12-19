import test from "node:test";
import assert from "node:assert/strict";
import {
  adminAudienceChoices,
  attendanceStartBlockedReason,
  isAdminAudience,
  courseEditAllowed,
  geofencePolygonValid,
  normalizeEffectiveStrictness,
  rebindApprovalAllowed,
  rebindAuditPayload,
  shouldAdvertiseBluetooth,
  strictnessScopeAllowed,
  strictnessWarning,
} from "./admin-policy.ts";

test("front screen exposes only the two allowed audiences", () => {
  assert.deepEqual(adminAudienceChoices(), ["Lecturer", "App admin"]);
  assert.equal(isAdminAudience("Lecturer"), true);
  assert.equal(isAdminAudience("App admin"), true);
  assert.equal(isAdminAudience("Queue admin"), false);
});

test("attendance start refuses disabled branches and advertises only when required", () => {
  const enabled = {
    allowAttendanceTaking: true,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: false,
  };
  assert.equal(attendanceStartBlockedReason(enabled), null);
  assert.equal(shouldAdvertiseBluetooth(enabled), true);
  assert.equal(shouldAdvertiseBluetooth({
    ...enabled,
    takeAttendanceWithoutBluetooth: true,
  }), false);
  assert.equal(attendanceStartBlockedReason({
    ...enabled,
    allowAttendanceTaking: false,
  }), "Attendance taking is disabled for this branch.");
});

test("strictness warnings mention the off behavior and session boundary", () => {
  assert.match(strictnessWarning("takeAttendanceWithoutBluetooth"), /Bluetooth proximity/);
  assert.match(strictnessWarning("takeAttendanceWithoutGeofencingVenue"), /location/);
  assert.match(strictnessWarning("allowAttendanceTaking"), /sessions/);
});

test("school-admin strictness scope rejects other institutions", () => {
  assert.equal(strictnessScopeAllowed(
    "branchAdmin",
    "branch",
    "university-1",
    "branch-2",
    "university-1",
    "branch-2",
  ), true);
  assert.equal(strictnessScopeAllowed(
    "branchAdmin",
    "branch",
    "university-1",
    "branch-2",
    "university-1",
    "branch-3",
  ), false);
  assert.equal(strictnessScopeAllowed(
    "universityAdmin",
    "university",
    "university-1",
    undefined,
    "university-2",
  ), false);
  assert.equal(strictnessScopeAllowed(
    "appAdmin",
    "branch",
    undefined,
    undefined,
    "university-9",
    "branch-9",
  ), true);
});

test("rebind and course edits are app-admin-only", () => {
  assert.equal(rebindApprovalAllowed("appAdmin"), true);
  assert.equal(rebindApprovalAllowed("branchAdmin"), false);
  assert.equal(courseEditAllowed("appAdmin"), true);
  assert.equal(courseEditAllowed("lecturer"), false);
  assert.deepEqual(
    rebindAuditPayload({ userId: "student-1", bindingId: "3-12-20240001" }),
    {
      action: "device.rebind.approved",
      scope: "student",
      scopeId: "student-1",
      oldBindingId: "3-12-20240001",
      newBindingId: "3-12-20240001",
      keyMaterialIncluded: false,
    },
  );
});

test("effective strictness source and polygon validation stay fail-safe", () => {
  assert.deepEqual(
    normalizeEffectiveStrictness({ value: false, sourceLevel: "branch" }, "allowAttendanceTaking"),
    { value: false, sourceLevel: "branch" },
  );
  assert.equal(geofencePolygonValid([[1, 2], [3, 4], [5, 6]]), true);
  assert.equal(geofencePolygonValid([[1, 2], [3, 4]]), false);
});
