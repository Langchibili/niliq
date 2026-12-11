import assert from 'node:assert/strict';
import test from 'node:test';
import createAttendanceSessionService from '../src/api/attendance-session/services/attendance-session.ts';
import { verifyBluetoothToken } from '../src/utils/bluetooth-token.ts';

function makeService(input: {
  bluetoothRequired?: boolean;
  uniqueConflict?: boolean;
  eventFailure?: boolean;
  maxSessionDuration?: number;
} = {}) {
  const writes: Array<{ uid: string; data: Record<string, unknown> }> = [];
  const warnings: string[] = [];
  const lecture = {
    id: 21,
    documentId: 'lecture-doc',
    lectureSessionState: 'scheduled',
    lectureLecturer: { id: 31 },
    lectureRoom: { id: 41 },
    lectureCourse: {
      id: 51,
      courseStudents: [{ studentUser: { id: 61 } }],
    },
    lectureBranch: {
      id: 71,
      branchUniversity: { id: 81, universityCountry: { id: 91 } },
    },
  };
  const settings = {
    allowAttendanceTaking: { value: true },
    allowQueueManagement: { value: true },
    takeAttendanceWithoutGeofencingVenue: { value: false },
    takeAttendanceWithoutBluetooth: { value: input.bluetoothRequired === false },
    takeAttendanceWithoutImageRecognition: { value: false },
    bleRotationIntervalSeconds: { value: 45 },
    faceSimilarityThresholdPercent: { value: 85 },
    faceRetryLimit: { value: 3 },
    peerCheckInCap: { value: 3 },
    geofenceMarginMeters: { value: 100 },
    attendanceSessionMaxDurationMinutes: {
      value: input.maxSessionDuration ?? 525600,
    },
  };
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::lecture.lecture') {
          return {
            findOne: async () => lecture,
            update: async ({ data }: { data: Record<string, unknown> }) => {
              writes.push({ uid, data });
              return lecture;
            },
          };
        }
        if (uid === 'api::attendance-session.attendance-session') {
          return {
            findOne: async () => null,
            create: async ({ data }: { data: Record<string, unknown> }) => {
              writes.push({ uid, data });
              if (input.uniqueConflict) {
                throw Object.assign(new Error('duplicate key'), {
                  code: 'ER_DUP_ENTRY',
                  errno: 1062,
                });
              }
              return { id: 5, documentId: 'session-doc', ...data };
            },
          };
        }
        if (uid === 'api::staff-member.staff-member') {
          return {
            findOne: async () => ({
              id: 31,
              staffMemberIsLecturer: true,
              staffMemberIsAppAdmin: false,
            }),
          };
        }
        throw new Error(`Unexpected query: ${uid}`);
      },
      transaction: async <T>(callback: () => Promise<T>) => callback(),
    },
    service(uid: string) {
      assert.equal(uid, 'api::settings.settings');
      return { resolveSettings: async () => settings };
    },
    eventHub: {
      emit() {
        if (input.eventFailure) throw new Error('test event transport failure');
      },
    },
    log: { warn: (message: string) => warnings.push(message) },
  } as never;
  return {
    service: createAttendanceSessionService({ strapi }),
    writes,
    warnings,
  };
}

test('session start stores a unique open key and emits failure without failing the committed start', async () => {
  const { service, writes, warnings } = makeService({ eventFailure: true });

  const result = await service.start({
    lectureDocumentId: 'lecture-doc',
    userId: 7,
    accountType: 'lecturer',
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  const sessionWrite = writes.find((write) => write.uid === 'api::attendance-session.attendance-session');
  assert.equal(sessionWrite?.data.attendanceSessionOpenKey, '31:41');
  assert.equal(sessionWrite?.data.attendanceSessionState, 'open');
  const snapshot = sessionWrite?.data.attendanceSessionSettingsSnapshot;
  assert.ok(snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot));
  assert.equal(snapshot.attendanceSessionMaxDurationMinutes, 525600);
  assert.equal(
    verifyBluetoothToken(
      String(result.data.bluetoothToken),
      String(sessionWrite?.data.attendanceSessionSecret),
      Date.now(),
      45,
    ),
    true,
  );
  assert.match(warnings[0], /start event delivery failed/);
});

test('session start maps a database unique-key race to a conflict', async () => {
  const { service, writes } = makeService({ uniqueConflict: true });

  const result = await service.start({
    lectureDocumentId: 'lecture-doc',
    userId: 7,
    accountType: 'lecturer',
  });

  assert.deepEqual(result, { ok: false, error: 'conflict' });
  assert.equal(
    writes.some((write) => write.uid === 'api::lecture.lecture'),
    false,
  );
});

test('session start omits the Bluetooth token when that check is disabled', async () => {
  const { service } = makeService({ bluetoothRequired: false });

  const result = await service.start({
    lectureDocumentId: 'lecture-doc',
    userId: 7,
    accountType: 'lecturer',
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal('bluetoothToken' in result.data, false);
  assert.equal(result.data.bluetoothEnabled, false);
});

test('session start rejects a duration setting above one year', async () => {
  const { service, writes } = makeService({ maxSessionDuration: 525601 });

  const result = await service.start({
    lectureDocumentId: 'lecture-doc',
    userId: 7,
    accountType: 'lecturer',
  });

  assert.deepEqual(result, { ok: false, error: 'invalid-settings' });
  assert.equal(
    writes.some((write) => write.uid === 'api::attendance-session.attendance-session'),
    false,
  );
});
