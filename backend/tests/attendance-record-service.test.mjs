import assert from 'node:assert/strict';
import test from 'node:test';

const { default: createAttendanceRecordService } = await import(
  '../src/api/attendance-record/services/attendance-record.ts'
);

const polygon = {
  type: 'Polygon',
  coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]],
};

function makeService(overrides = {}) {
  const state = {
    session: {
      id: 7,
      documentId: 'session-doc-1',
      attendanceSessionState: 'open',
      attendanceSessionStartedAt: new Date(Date.now() - 60_000).toISOString(),
      attendanceSessionClosedAt: null,
      attendanceSessionSettingsSnapshot: {
        allowAttendanceTaking: true,
        takeAttendanceWithoutGeofencingVenue: false,
        takeAttendanceWithoutBluetooth: false,
        takeAttendanceWithoutImageRecognition: false,
        faceSimilarityThresholdPercent: 85,
        peerCheckInCap: 3,
        geofenceMarginMeters: 100,
      },
      attendanceSessionBluetoothEnabled: true,
      attendanceSessionSecret: 'test-secret',
      attendanceSessionRotationIntervalSeconds: 45,
      attendanceSessionLecture: {
        id: 21,
        documentId: 'lecture-doc-1',
        lectureCourse: {
          id: 31,
          courseStudents: [
            { id: 11, studentUser: { id: 5 } },
            { id: 12, studentUser: { id: 6 } },
          ],
        },
      },
      attendanceSessionRoom: { id: 41, roomGeofence: polygon },
    },
    hostStudent: { id: 11, studentEnrollmentState: 'complete' },
    guestStudent: {
      id: 12,
      studentEnrollmentState: 'complete',
      studentUser: { id: 6 },
    },
    user: { bindingId: '3-12-20240001' },
    existingRecord: null,
    hostRecord: {
      attendanceRecordChecksRequired: { gps: false, bluetooth: false, face: false },
      attendanceRecordChecksPassed: { gps: false, bluetooth: false, face: false },
    },
    peerRecords: [],
    records: [],
    auditRows: [],
    events: [],
    eventFailure: false,
    ...overrides,
  };

  const sessionQuery = {
    findOne: async () => state.session,
  };
  const studentQuery = {
    findOne: async ({ where }) =>
      where.studentNumber ? state.guestStudent : state.hostStudent,
  };
  const userQuery = {
    findOne: async () => state.user,
  };
  const recordQuery = {
    findOne: async ({ where }) => {
      if (where.attendanceRecordIdempotencyKey) {
        return (
          state.records.find(
            (record) =>
              record.attendanceRecordIdempotencyKey ===
              where.attendanceRecordIdempotencyKey,
          ) ?? null
        );
      }
      if (where.attendanceRecordLecture && where.attendanceRecordStudent) {
        return state.existingRecord;
      }
      if (where.attendanceRecordMethod === 'self') return state.hostRecord;
      return null;
    },
    findMany: async () => state.peerRecords,
    create: async ({ data }) => {
      const record = {
        id: state.records.length + 1,
        documentId: 'record-doc-1',
        attendanceRecordCheckedInAt: data.attendanceRecordCheckedInAt,
        ...data,
      };
      state.records.push(record);
      return record;
    },
  };
  const auditQuery = {
    create: async ({ data }) => state.auditRows.push(data),
  };

  const queries = new Map([
    ['api::attendance-session.attendance-session', sessionQuery],
    ['api::attendance-record.attendance-record', recordQuery],
    ['api::student.student', studentQuery],
    ['plugin::users-permissions.user', userQuery],
    ['api::audit-log.audit-log', auditQuery],
  ]);
  const strapi = {
    db: {
      query: (uid) => queries.get(uid),
      transaction: async (callback) => callback(),
    },
    eventHub: {
      emit: (...event) => {
        if (state.eventFailure) throw new Error('test event transport failure');
        state.events.push(event);
      },
    },
    log: { warn: (message) => state.events.push(['warning', message]) },
  };

  return {
    state,
    service: createAttendanceRecordService({ strapi }),
  };
}

test('duplicate check-in returns a distinct error code', async () => {
  const { service } = makeService({ existingRecord: { id: 99 } });
  const result = await service.checkIn({
    sessionDocumentId: 'session-doc-1',
    userId: 5,
    data: { clientEventId: 'duplicate-event' },
  });
  assert.deepEqual(result, { errorCode: 'DUPLICATE_CHECKIN' });
});

test('check-in outside the session window returns SESSION_EXPIRED', async () => {
  const { service, state } = makeService();
  state.session.attendanceSessionState = 'closed';
  state.session.attendanceSessionClosedAt = new Date(Date.now() - 30_000).toISOString();
  const result = await service.checkIn({
    sessionDocumentId: 'session-doc-1',
    userId: 5,
    data: { clientEventId: 'expired-event' },
  });
  assert.deepEqual(result, { errorCode: 'SESSION_EXPIRED' });
});

test('peer check-in over the configured cap returns a distinct error code', async () => {
  const peerRecords = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const { service } = makeService({ peerRecords });
  const result = await service.peerCheckIn({
    sessionDocumentId: 'session-doc-1',
    userId: 5,
    data: {
      clientEventId: 'over-cap-event',
      guestStudentNumber: 'GUEST-1',
    },
  });
  assert.deepEqual(result, { errorCode: 'PEER_CHECKIN_LIMIT' });
});

test('unsubscribed check-in returns a distinct error code', async () => {
  const session = makeService().state.session;
  session.attendanceSessionLecture.lectureCourse.courseStudents = [];
  const { service } = makeService({ session });
  const result = await service.checkIn({
    sessionDocumentId: 'session-doc-1',
    userId: 5,
    data: { clientEventId: 'unsubscribed-event' },
  });
  assert.deepEqual(result, { errorCode: 'STUDENT_NOT_SUBSCRIBED' });
});

test('required GPS without an explicit mock-location result is rejected', async () => {
  const { service } = makeService();
  const result = await service.checkIn({
    sessionDocumentId: 'session-doc-1',
    userId: 5,
    data: { clientEventId: 'missing-gps-evidence', latitude: 0, longitude: 0 },
  });
  assert.deepEqual(result, { errorCode: 'GPS_REQUIRED' });
});

test('with no checks required, a bound authenticated student can check in', async () => {
  const session = makeService().state.session;
  session.attendanceSessionSettingsSnapshot = {
    ...session.attendanceSessionSettingsSnapshot,
    takeAttendanceWithoutGeofencingVenue: true,
    takeAttendanceWithoutBluetooth: true,
    takeAttendanceWithoutImageRecognition: true,
  };
  const { service, state } = makeService({ session });
  const result = await service.checkIn({
    sessionDocumentId: 'session-doc-1',
    userId: 5,
    data: { clientEventId: 'bound-device-event' },
  });
  assert.equal(result.ok, true);
  assert.deepEqual(state.records[0].attendanceRecordChecksRequired, {
    gps: false,
    bluetooth: false,
    face: false,
  });
  assert.equal(state.auditRows[0].auditAction, 'attendance.checkin.accepted');
  assert.equal(state.auditRows[0].auditScopeId, state.records[0].id);
  assert.deepEqual(state.auditRows[0].auditNewValue, {
    method: 'self',
    checkedInAt: state.records[0].attendanceRecordCheckedInAt,
  });
});

test('check-in event failure does not turn the committed attendance record into a failed response', async () => {
  const session = makeService().state.session;
  session.attendanceSessionSettingsSnapshot = {
    ...session.attendanceSessionSettingsSnapshot,
    takeAttendanceWithoutGeofencingVenue: true,
    takeAttendanceWithoutBluetooth: true,
    takeAttendanceWithoutImageRecognition: true,
  };
  const { service, state } = makeService({ session, eventFailure: true });

  const result = await service.checkIn({
    sessionDocumentId: 'session-doc-1',
    userId: 5,
    data: { clientEventId: 'event-failure-does-not-rollback' },
  });

  assert.equal(result.ok, true);
  assert.equal(state.records.length, 1);
  assert.equal(state.auditRows.length, 1);
  assert.equal(state.events.length, 1);
  assert.match(state.events[0][1], /check-in event delivery failed/);
  assert.equal(state.events[0][1].includes('test event transport failure'), false);
});

test('peer check-in creates a distinct audit action without biometric payloads', async () => {
  const session = makeService().state.session;
  session.attendanceSessionSettingsSnapshot = {
    ...session.attendanceSessionSettingsSnapshot,
    takeAttendanceWithoutGeofencingVenue: true,
    takeAttendanceWithoutBluetooth: true,
    takeAttendanceWithoutImageRecognition: true,
  };
  const { service, state } = makeService({ session });
  const result = await service.peerCheckIn({
    sessionDocumentId: 'session-doc-1',
    userId: 5,
    data: {
      clientEventId: 'peer-audit-event',
      guestStudentNumber: 'GUEST-1',
      faceResult: {
        passed: true,
        score: 95,
        modelVersion: 'model-v1',
        sessionId: 'session-doc-1',
        bindingId: '3-12-20240001',
      },
    },
  });
  assert.equal(result.ok, true);
  assert.equal(state.auditRows[0].auditAction, 'attendance.peer-checkin.accepted');
  assert.deepEqual(state.auditRows[0].auditNewValue, {
    method: 'peer',
    checkedInAt: state.records[0].attendanceRecordCheckedInAt,
  });
  assert.equal('faceResult' in state.auditRows[0].auditNewValue, false);
});
