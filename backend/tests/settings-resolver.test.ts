import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SETTINGS_DEFAULTS,
  resolveSettingsRows,
  validateFaceSimilarityThreshold,
  validateGeofenceMarginMeters,
  validatePeerCheckInCap,
  validateAttendanceSessionMaxDurationMinutes,
  MAX_ATTENDANCE_SESSION_DURATION_MINUTES,
  type SettingsRow,
} from '../src/utils/settings-resolver.ts';

const ids = { countryId: 1, universityId: 2, branchId: 3 };

function resolve(rows: SettingsRow[]) {
  return resolveSettingsRows(rows, ids);
}

test('settings cascade applies country, town, university and branch in order', () => {
  const settings = resolveSettingsRows([
    {
      admnSettingScope: 'platform',
      admnSettingKey: 'allowAttendanceTaking',
      admnSettingValue: false,
    },
    {
      admnSettingScope: 'country',
      admnSettingKey: 'allowAttendanceTaking',
      admnSettingValue: true,
      admnSettingCountry: 1,
    },
    {
      admnSettingScope: 'town',
      admnSettingKey: 'allowAttendanceTaking',
      admnSettingValue: false,
      admnSettingTown: 4,
    },
    {
      admnSettingScope: 'university',
      admnSettingKey: 'allowAttendanceTaking',
      admnSettingValue: true,
      admnSettingUniversity: 2,
    },
    {
      admnSettingScope: 'branch',
      admnSettingKey: 'allowAttendanceTaking',
      admnSettingValue: false,
      admnSettingBranch: 3,
    },
  ], { ...ids, townId: 4 });

  assert.deepEqual(settings.allowAttendanceTaking, { value: false, level: 'branch' });
});

test('town setting overrides country and platform while preserving zero', () => {
  const settings = resolveSettingsRows([
    {
      admnSettingScope: 'platform',
      admnSettingKey: 'queueNoShowWaitMinutes',
      admnSettingValue: 5,
    },
    {
      admnSettingScope: 'country',
      admnSettingKey: 'queueNoShowWaitMinutes',
      admnSettingValue: 3,
      admnSettingCountry: 1,
    },
    {
      admnSettingScope: 'town',
      admnSettingKey: 'queueNoShowWaitMinutes',
      admnSettingValue: 0,
      admnSettingTown: 4,
    },
  ], { ...ids, townId: 4 });

  assert.deepEqual(settings.queueNoShowWaitMinutes, { value: 0, level: 'town' });
});

test('platform defaults apply when no scoped rows exist', () => {
  const settings = resolve([]);
  assert.equal(settings.allowAttendanceTaking.value, SETTINGS_DEFAULTS.allowAttendanceTaking);
  assert.equal(settings.allowQueueManagement.value, SETTINGS_DEFAULTS.allowQueueManagement);
  assert.equal(settings.queueNoShowWaitMinutes.value, 0.5);
  assert.equal(settings.bleRotationIntervalSeconds.value, 45);
  assert.equal(settings.faceSimilarityThresholdPercent.value, 85);
  assert.equal(settings.geofenceMarginMeters.value, 100);
  assert.equal(
    settings.attendanceSessionMaxDurationMinutes.value,
    MAX_ATTENDANCE_SESSION_DURATION_MINUTES,
  );
});

test('country values override platform', () => {
  const settings = resolve([
    { admnSettingScope: 'platform', admnSettingKey: 'allowAttendanceTaking', admnSettingValue: false },
    { admnSettingScope: 'country', admnSettingKey: 'allowAttendanceTaking', admnSettingValue: true, admnSettingCountry: 1 },
  ]);
  assert.deepEqual(settings.allowAttendanceTaking, { value: true, level: 'country' });
});

test('university values override country', () => {
  const settings = resolve([
    { admnSettingScope: 'country', admnSettingKey: 'allowQueueManagement', admnSettingValue: false, admnSettingCountry: 1 },
    { admnSettingScope: 'university', admnSettingKey: 'allowQueueManagement', admnSettingValue: true, admnSettingUniversity: 2 },
  ]);
  assert.deepEqual(settings.allowQueueManagement, { value: true, level: 'university' });
});

test('branch values override university', () => {
  const settings = resolve([
    { admnSettingScope: 'university', admnSettingKey: 'allowAttendanceTaking', admnSettingValue: true, admnSettingUniversity: 2 },
    { admnSettingScope: 'branch', admnSettingKey: 'allowAttendanceTaking', admnSettingValue: false, admnSettingBranch: 3 },
  ]);
  assert.deepEqual(settings.allowAttendanceTaking, { value: false, level: 'branch' });
});

test('null falls through to the next level', () => {
  const settings = resolve([
    { admnSettingScope: 'platform', admnSettingKey: 'allowQueueManagement', admnSettingValue: true },
    { admnSettingScope: 'country', admnSettingKey: 'allowQueueManagement', admnSettingValue: null, admnSettingCountry: 1 },
  ]);
  assert.deepEqual(settings.allowQueueManagement, { value: true, level: 'platform' });
});

test('false and zero are retained', () => {
  const settings = resolve([
    { admnSettingScope: 'branch', admnSettingKey: 'allowAttendanceTaking', admnSettingValue: false, admnSettingBranch: 3 },
    { admnSettingScope: 'branch', admnSettingKey: 'queueNoShowWaitMinutes', admnSettingValue: 0, admnSettingBranch: 3 },
  ]);
  assert.deepEqual(settings.allowAttendanceTaking, { value: false, level: 'branch' });
  assert.deepEqual(settings.queueNoShowWaitMinutes, { value: 0, level: 'branch' });
});

test('unknown branch falls back to university, country or platform', () => {
  const settings = resolveSettingsRows([
    { admnSettingScope: 'country', admnSettingKey: 'allowQueueManagement', admnSettingValue: false, admnSettingCountry: 1 },
  ], { countryId: 1, universityId: 2, branchId: 999 });
  assert.deepEqual(settings.allowQueueManagement, { value: false, level: 'country' });
});

test('missing country falls back to platform', () => {
  const settings = resolve([
    { admnSettingScope: 'country', admnSettingKey: 'allowAttendanceTaking', admnSettingValue: true, admnSettingCountry: 55 },
  ]);
  assert.deepEqual(settings.allowAttendanceTaking, { value: false, level: 'platform' });
});

test('all three without-settings resolve through the correct level', () => {
  const settings = resolve([
    { admnSettingScope: 'platform', admnSettingKey: 'takeAttendanceWithoutGeofencingVenue', admnSettingValue: false },
    { admnSettingScope: 'country', admnSettingKey: 'takeAttendanceWithoutBluetooth', admnSettingValue: true, admnSettingCountry: 1 },
    { admnSettingScope: 'branch', admnSettingKey: 'takeAttendanceWithoutImageRecognition', admnSettingValue: true, admnSettingBranch: 3 },
  ]);
  assert.deepEqual(settings.takeAttendanceWithoutGeofencingVenue, { value: false, level: 'platform' });
  assert.deepEqual(settings.takeAttendanceWithoutBluetooth, { value: true, level: 'country' });
  assert.deepEqual(settings.takeAttendanceWithoutImageRecognition, { value: true, level: 'branch' });
});

test('face threshold rejects 84 and accepts 85', () => {
  assert.equal(validateFaceSimilarityThreshold(84), null);
  assert.equal(validateFaceSimilarityThreshold(85), 85);
});

test('face threshold rejects nonnumeric values', () => {
  assert.equal(validateFaceSimilarityThreshold('85'), null);
  assert.equal(validateFaceSimilarityThreshold(Number.NaN), null);
});

test('geofence margin is limited to 50-100 metres', () => {
  assert.equal(validateGeofenceMarginMeters(50), 50);
  assert.equal(validateGeofenceMarginMeters(100), 100);
  assert.equal(validateGeofenceMarginMeters(49), null);
  assert.equal(validateGeofenceMarginMeters(101), null);
});

test('peer check-in cap is an integer from 3 to 5', () => {
  assert.equal(validatePeerCheckInCap(3), 3);
  assert.equal(validatePeerCheckInCap(5), 5);
  assert.equal(validatePeerCheckInCap(2), null);
  assert.equal(validatePeerCheckInCap(6), null);
  assert.equal(validatePeerCheckInCap(3.5), null);
});

test('session maximum duration is an integer no greater than 365 days', () => {
  assert.equal(validateAttendanceSessionMaxDurationMinutes(1), 1);
  assert.equal(
    validateAttendanceSessionMaxDurationMinutes(MAX_ATTENDANCE_SESSION_DURATION_MINUTES),
    525600,
  );
  assert.equal(validateAttendanceSessionMaxDurationMinutes(0), null);
  assert.equal(
    validateAttendanceSessionMaxDurationMinutes(MAX_ATTENDANCE_SESSION_DURATION_MINUTES + 1),
    null,
  );
  assert.equal(validateAttendanceSessionMaxDurationMinutes(1.5), null);
});

test('null scoped session duration inherits the platform maximum', () => {
  const settings = resolve([
    {
      admnSettingScope: 'branch',
      admnSettingKey: 'attendanceSessionMaxDurationMinutes',
      admnSettingValue: null,
      admnSettingBranch: 3,
    },
  ]);
  assert.deepEqual(settings.attendanceSessionMaxDurationMinutes, {
    value: 525600,
    level: 'platform',
  });
});

