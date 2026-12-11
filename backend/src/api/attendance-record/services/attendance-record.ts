import { factories } from '@strapi/strapi';
import { isPointInGeoJsonPolygon } from '../../../utils/geometry';
import {
  evaluateCheckin,
  hasPassedRequiredChecks,
} from '../../../utils/checkin-policy';
import { verifyBluetoothToken } from '../../../utils/bluetooth-token';
import { validatePeerCheckInCap } from '../../../utils/settings-resolver';

type CheckinInput = {
  sessionDocumentId: string;
  userId: number;
  data: Record<string, unknown>;
  offline?: boolean;
  peer?: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function numericValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function isDuplicateKeyError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const databaseError = error as { code?: unknown; errno?: unknown };
  return (
    databaseError.code === 'ER_DUP_ENTRY' ||
    databaseError.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
    databaseError.errno === 1062
  );
}

function timestampFromInput(value: unknown): number | undefined {
  if (typeof value !== 'string' || value.length > 40) return undefined;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : undefined;
}

function eventId(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 128
    ? value.trim()
    : undefined;
}

function publicRecord(record: { documentId?: string; attendanceRecordCheckedInAt?: string }) {
  return {
    documentId: record.documentId,
    checkedInAt: record.attendanceRecordCheckedInAt,
  };
}

export default factories.createCoreService(
  'api::attendance-record.attendance-record',
  ({ strapi }) => {
    const sessionQuery = strapi.db.query('api::attendance-session.attendance-session');
    const recordQuery = strapi.db.query('api::attendance-record.attendance-record');
    const studentQuery = strapi.db.query('api::student.student');
    const userQuery = strapi.db.query('plugin::users-permissions.user');
    const auditLogs = strapi.db.query('api::audit-log.audit-log');

    async function processCheckIn(input: CheckinInput) {
      const clientEventId = eventId(input.data.clientEventId);
      if (!clientEventId) return { errorCode: 'INVALID_EVENT_ID' };

      const [session, student, user] = await Promise.all([
        sessionQuery.findOne({
          where: { documentId: input.sessionDocumentId },
          populate: {
            attendanceSessionLecture: {
              select: ['id', 'documentId'],
              populate: {
                lectureCourse: {
                  select: ['id'],
                  populate: { courseStudents: { select: ['id'] } },
                },
              },
            },
            attendanceSessionRoom: { select: ['id', 'roomGeofence'] },
          },
        }),
        studentQuery.findOne({
          where: { studentUser: { id: input.userId } },
          select: ['id', 'studentEnrollmentState'],
        }),
        userQuery.findOne({
          where: { id: input.userId },
          select: ['bindingId'],
        }),
      ]);
      if (!session) return { errorCode: 'SESSION_NOT_FOUND' };
      if (!student || student.studentEnrollmentState !== 'complete') {
        return { errorCode: 'STUDENT_NOT_FOUND' };
      }
      if (typeof user?.bindingId !== 'string' || user.bindingId.length === 0) {
        return { errorCode: 'DEVICE_BINDING_REQUIRED' };
      }

      const lecture = session.attendanceSessionLecture;
      const course = lecture?.lectureCourse;
      if (!lecture || !course) return { errorCode: 'SESSION_NOT_FOUND' };
      const targetStudent = input.peer
        ? typeof input.data.guestStudentNumber === 'string'
          ? await studentQuery.findOne({
              where: { studentNumber: input.data.guestStudentNumber.trim() },
              select: ['id', 'studentEnrollmentState'],
              populate: { studentUser: { select: ['id'] } },
            })
          : null
        : student;
      if (!targetStudent || targetStudent.studentEnrollmentState !== 'complete') {
        return { errorCode: input.peer ? 'GUEST_STUDENT_NOT_FOUND' : 'STUDENT_NOT_FOUND' };
      }
      if (input.peer && targetStudent.id === student.id) {
        return { errorCode: 'GUEST_MUST_DIFFER_FROM_HOST' };
      }

      const idempotencyKey = `${session.id}:${targetStudent.id}:${student.id}:${clientEventId}`;
      const previousEvent = await recordQuery.findOne({
        where: { attendanceRecordIdempotencyKey: idempotencyKey },
        select: ['id', 'documentId', 'attendanceRecordCheckedInAt'],
      });
      if (previousEvent) {
        return {
          ok: true,
          replayed: true,
          data: publicRecord(previousEvent),
        };
      }

      const subscribedStudents = (course.courseStudents ?? []) as Array<{ id: number }>;
      const hostIsSubscribed = subscribedStudents.some(
        (courseStudent: { id: number }) => courseStudent.id === student.id,
      );
      if (!hostIsSubscribed) return { errorCode: 'STUDENT_NOT_SUBSCRIBED' };
      if (
        input.peer &&
        !subscribedStudents.some((courseStudent) => courseStudent.id === targetStudent.id)
      ) {
        return { errorCode: 'STUDENT_NOT_SUBSCRIBED' };
      }

      const existingRecord = await recordQuery.findOne({
        where: {
          attendanceRecordLecture: { id: lecture.id },
          attendanceRecordStudent: { id: targetStudent.id },
        },
        select: ['id'],
      });
      if (existingRecord) return { errorCode: 'DUPLICATE_CHECKIN' };

      let peerSlotIndex = 0;
      if (input.peer) {
        if (session.attendanceSessionState !== 'open') {
          return { errorCode: 'SESSION_EXPIRED' };
        }
        const [hostRecord, peerRecords] = await Promise.all([
          recordQuery.findOne({
            where: {
              attendanceRecordSession: { id: session.id },
              attendanceRecordStudent: { id: student.id },
              attendanceRecordMethod: 'self',
              attendanceRecordOutcome: 'present',
            },
            select: ['attendanceRecordChecksRequired', 'attendanceRecordChecksPassed'],
          }),
          recordQuery.findMany({
            where: {
              attendanceRecordSession: { id: session.id },
              attendanceRecordHostStudent: { id: student.id },
              attendanceRecordMethod: 'peer',
            },
            select: ['id'],
            limit: 101,
          }),
        ]);
        if (
          !hostRecord ||
          !hasPassedRequiredChecks(
            hostRecord.attendanceRecordChecksRequired,
            hostRecord.attendanceRecordChecksPassed,
          )
        ) {
          return { errorCode: 'HOST_CHECKS_REQUIRED' };
        }

        const peerCap = validatePeerCheckInCap(
          isRecord(session.attendanceSessionSettingsSnapshot)
            ? session.attendanceSessionSettingsSnapshot.peerCheckInCap
            : undefined,
        );
        if (peerCap === null) {
          return { errorCode: 'INVALID_SETTINGS' };
        }
        if (peerRecords.length >= peerCap) return { errorCode: 'PEER_CHECKIN_LIMIT' };
        peerSlotIndex = peerRecords.length;
      }

      const startedAt = Date.parse(session.attendanceSessionStartedAt);
      const hasClosedAt = Boolean(session.attendanceSessionClosedAt);
      const closedAt = session.attendanceSessionClosedAt
        ? Date.parse(session.attendanceSessionClosedAt)
        : Number.POSITIVE_INFINITY;
      const now = Date.now();
      const capturedAt = input.offline
        ? timestampFromInput(input.data.capturedAt)
        : now;
      if (
        !Number.isFinite(startedAt) ||
        (hasClosedAt && !Number.isFinite(closedAt)) ||
        capturedAt === undefined ||
        capturedAt < startedAt ||
        capturedAt > Math.min(closedAt, now + 30_000) ||
        !['open', 'closed'].includes(session.attendanceSessionState) ||
        (session.attendanceSessionState !== 'open' && !input.offline)
      ) {
        return { errorCode: 'SESSION_EXPIRED' };
      }
      if (session.attendanceSessionState === 'closed' && capturedAt > closedAt) {
        return { errorCode: 'SESSION_EXPIRED' };
      }

      const snapshot = isRecord(session.attendanceSessionSettingsSnapshot)
        ? session.attendanceSessionSettingsSnapshot
        : {};
      const margin = numericValue(snapshot.geofenceMarginMeters);
      const latitude = numericValue(input.data.latitude);
      const longitude = numericValue(input.data.longitude);
      const mockLocation =
        typeof input.data.mockLocation === 'boolean' ? input.data.mockLocation : undefined;
      const gps =
        latitude !== undefined &&
        longitude !== undefined &&
        mockLocation !== undefined &&
        margin !== undefined &&
        margin >= 50 &&
        margin <= 100
          ? {
              inGeofence: isPointInGeoJsonPolygon(
                session.attendanceSessionRoom?.roomGeofence,
                longitude,
                latitude,
                margin,
              ),
              mockLocation,
            }
          : undefined;
      const bluetoothToken =
        typeof input.data.bluetoothToken === 'string' ? input.data.bluetoothToken : '';
      const bluetoothTokenValid =
        session.attendanceSessionBluetoothEnabled === true &&
        verifyBluetoothToken(
          bluetoothToken,
          session.attendanceSessionSecret,
          capturedAt,
          session.attendanceSessionRotationIntervalSeconds,
        );
      const faceResult = isRecord(input.data.faceResult)
        ? {
            passed: input.data.faceResult.passed,
            score: input.data.faceResult.score,
            modelVersion: input.data.faceResult.modelVersion,
            sessionId: input.data.faceResult.sessionId,
            bindingId: input.data.faceResult.bindingId,
          }
        : undefined;
      const evaluation = evaluateCheckin({
        isPeerCheckin: input.peer,
        settings: {
          allowAttendanceTaking: snapshot.allowAttendanceTaking,
          takeAttendanceWithoutGeofencingVenue: snapshot.takeAttendanceWithoutGeofencingVenue,
          takeAttendanceWithoutBluetooth: snapshot.takeAttendanceWithoutBluetooth,
          takeAttendanceWithoutImageRecognition: snapshot.takeAttendanceWithoutImageRecognition,
          faceSimilarityThresholdPercent: snapshot.faceSimilarityThresholdPercent,
        },
        gps,
        bluetoothTokenValid,
        faceResult,
        sessionId: input.sessionDocumentId,
        bindingId: user.bindingId,
      });
      if (!evaluation.accepted) return { errorCode: evaluation.errorCode };

      const uniqueKey = `${lecture.id}:${targetStudent.id}`;
      const peerSlotKey = input.peer
        ? `${session.id}:${student.id}:${peerSlotIndex}`
        : null;
      let record;
      try {
        record = await strapi.db.transaction(async () => {
          const createdRecord = await recordQuery.create({
            data: {
              attendanceRecordOutcome: 'present',
              attendanceRecordMethod: input.peer ? 'peer' : 'self',
              attendanceRecordCheckedInAt: new Date(capturedAt).toISOString(),
              attendanceRecordFaceScore:
                faceResult && typeof faceResult.score === 'number' ? faceResult.score : null,
              attendanceRecordFaceModelVersion:
                faceResult && typeof faceResult.modelVersion === 'string'
                  ? faceResult.modelVersion
                  : null,
              attendanceRecordLatitude: latitude ?? null,
              attendanceRecordLongitude: longitude ?? null,
              attendanceRecordLocationMocked: mockLocation ?? null,
              attendanceRecordBleVerified: evaluation.passed.bluetooth,
              attendanceRecordDeviceId: user.bindingId,
              attendanceRecordBindingId: user.bindingId,
              attendanceRecordChecksRequired: evaluation.required,
              attendanceRecordChecksPassed: evaluation.passed,
              attendanceRecordIdempotencyKey: idempotencyKey,
              attendanceRecordLectureStudentKey: uniqueKey,
              attendanceRecordPeerSlotKey: peerSlotKey,
              attendanceRecordLecture: lecture.id,
              attendanceRecordSession: session.id,
              attendanceRecordStudent: targetStudent.id,
              ...(input.peer ? { attendanceRecordHostStudent: student.id } : {}),
            },
          });
          await auditLogs.create({
            data: {
              auditAction: input.peer
                ? 'attendance.peer-checkin.accepted'
                : 'attendance.checkin.accepted',
              auditScope: 'attendance-record',
              auditScopeId: createdRecord.id,
              auditActor: input.userId,
              auditNewValue: {
                method: input.peer ? 'peer' : 'self',
                checkedInAt: createdRecord.attendanceRecordCheckedInAt,
              },
            },
          });
          return createdRecord;
        });
      } catch (error) {
        if (isDuplicateKeyError(error)) {
          const previousEvent = await recordQuery.findOne({
            where: { attendanceRecordIdempotencyKey: idempotencyKey },
            select: ['id', 'documentId', 'attendanceRecordCheckedInAt'],
          });
          if (previousEvent) {
            return {
              ok: true,
              replayed: true,
              data: publicRecord(previousEvent),
            };
          }
          const duplicateStudentRecord = await recordQuery.findOne({
            where: {
              attendanceRecordLecture: { id: lecture.id },
              attendanceRecordStudent: { id: targetStudent.id },
            },
            select: ['id'],
          });
          if (duplicateStudentRecord) return { errorCode: 'DUPLICATE_CHECKIN' };
          return {
            errorCode: input.peer ? 'PEER_CHECKIN_LIMIT' : 'DUPLICATE_CHECKIN',
          };
        }
        throw error;
      }

      try {
        strapi.eventHub.emit('attendance.checkin.accepted', {
          sessionDocumentId: input.sessionDocumentId,
          lectureDocumentId: lecture.documentId,
          courseId: course.id,
          studentUserId: input.peer
            ? targetStudent.studentUser?.id
            : input.userId,
          attendanceRecordDocumentId: record.documentId,
        });
      } catch (error) {
        const errorType = error instanceof Error ? error.name : 'Unknown error';
        strapi.log.warn(
          `[attendance-record] check-in event delivery failed (${errorType})`,
        );
      }
      return { ok: true, replayed: false, data: publicRecord(record) };
    }

    return {
      checkIn(input: Omit<CheckinInput, 'offline'>) {
        return processCheckIn(input);
      },

      peerCheckIn(input: Omit<CheckinInput, 'offline' | 'peer'>) {
        return processCheckIn({ ...input, peer: true });
      },

      async syncCheckIns(input: {
        sessionDocumentId: string;
        userId: number;
        events: unknown[];
      }) {
        if (input.events.length === 0 || input.events.length > 100) {
          return { errorCode: 'INVALID_EVENT_BATCH' };
        }
        const results: unknown[] = [];
        for (const event of input.events) {
          if (!isRecord(event)) {
            results.push({ errorCode: 'INVALID_EVENT' });
            continue;
          }
          results.push(
            await processCheckIn({
              sessionDocumentId: input.sessionDocumentId,
              userId: input.userId,
              data: event,
              offline: true,
            }),
          );
        }
        return { results };
      },
    };
  },
);
