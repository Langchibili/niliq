"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const geometry_1 = require("../../../utils/geometry");
const checkin_policy_1 = require("../../../utils/checkin-policy");
const bluetooth_token_1 = require("../../../utils/bluetooth-token");
const settings_resolver_1 = require("../../../utils/settings-resolver");
function isRecord(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
function numericValue(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}
function isDuplicateKeyError(error) {
    if (!error || typeof error !== 'object')
        return false;
    const databaseError = error;
    return (databaseError.code === 'ER_DUP_ENTRY' ||
        databaseError.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
        databaseError.errno === 1062);
}
function timestampFromInput(value) {
    if (typeof value !== 'string' || value.length > 40)
        return undefined;
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) ? timestamp : undefined;
}
function eventId(value) {
    return typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 128
        ? value.trim()
        : undefined;
}
function publicRecord(record) {
    return {
        documentId: record.documentId,
        checkedInAt: record.attendanceRecordCheckedInAt,
    };
}
exports.default = strapi_1.factories.createCoreService('api::attendance-record.attendance-record', ({ strapi }) => {
    const sessionQuery = strapi.db.query('api::attendance-session.attendance-session');
    const recordQuery = strapi.db.query('api::attendance-record.attendance-record');
    const studentQuery = strapi.db.query('api::student.student');
    const userQuery = strapi.db.query('plugin::users-permissions.user');
    const auditLogs = strapi.db.query('api::audit-log.audit-log');
    async function processCheckIn(input) {
        const clientEventId = eventId(input.data.clientEventId);
        if (!clientEventId)
            return { errorCode: 'INVALID_EVENT_ID' };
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
        if (!session)
            return { errorCode: 'SESSION_NOT_FOUND' };
        if (!student || student.studentEnrollmentState !== 'complete') {
            return { errorCode: 'STUDENT_NOT_FOUND' };
        }
        if (typeof user?.bindingId !== 'string' || user.bindingId.length === 0) {
            return { errorCode: 'DEVICE_BINDING_REQUIRED' };
        }
        const lecture = session.attendanceSessionLecture;
        const course = lecture?.lectureCourse;
        if (!lecture || !course)
            return { errorCode: 'SESSION_NOT_FOUND' };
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
        const subscribedStudents = (course.courseStudents ?? []);
        const hostIsSubscribed = subscribedStudents.some((courseStudent) => courseStudent.id === student.id);
        if (!hostIsSubscribed)
            return { errorCode: 'STUDENT_NOT_SUBSCRIBED' };
        if (input.peer &&
            !subscribedStudents.some((courseStudent) => courseStudent.id === targetStudent.id)) {
            return { errorCode: 'STUDENT_NOT_SUBSCRIBED' };
        }
        const existingRecord = await recordQuery.findOne({
            where: {
                attendanceRecordLecture: { id: lecture.id },
                attendanceRecordStudent: { id: targetStudent.id },
            },
            select: ['id'],
        });
        if (existingRecord)
            return { errorCode: 'DUPLICATE_CHECKIN' };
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
            if (!hostRecord ||
                !(0, checkin_policy_1.hasPassedRequiredChecks)(hostRecord.attendanceRecordChecksRequired, hostRecord.attendanceRecordChecksPassed)) {
                return { errorCode: 'HOST_CHECKS_REQUIRED' };
            }
            const peerCap = (0, settings_resolver_1.validatePeerCheckInCap)(isRecord(session.attendanceSessionSettingsSnapshot)
                ? session.attendanceSessionSettingsSnapshot.peerCheckInCap
                : undefined);
            if (peerCap === null) {
                return { errorCode: 'INVALID_SETTINGS' };
            }
            if (peerRecords.length >= peerCap)
                return { errorCode: 'PEER_CHECKIN_LIMIT' };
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
        if (!Number.isFinite(startedAt) ||
            (hasClosedAt && !Number.isFinite(closedAt)) ||
            capturedAt === undefined ||
            capturedAt < startedAt ||
            capturedAt > Math.min(closedAt, now + 30_000) ||
            !['open', 'closed'].includes(session.attendanceSessionState) ||
            (session.attendanceSessionState !== 'open' && !input.offline)) {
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
        const mockLocation = typeof input.data.mockLocation === 'boolean' ? input.data.mockLocation : undefined;
        const gps = latitude !== undefined &&
            longitude !== undefined &&
            mockLocation !== undefined &&
            margin !== undefined &&
            margin >= 50 &&
            margin <= 100
            ? {
                inGeofence: (0, geometry_1.isPointInGeoJsonPolygon)(session.attendanceSessionRoom?.roomGeofence, longitude, latitude, margin),
                mockLocation,
            }
            : undefined;
        const bluetoothToken = typeof input.data.bluetoothToken === 'string' ? input.data.bluetoothToken : '';
        const bluetoothTokenValid = session.attendanceSessionBluetoothEnabled === true &&
            (0, bluetooth_token_1.verifyBluetoothToken)(bluetoothToken, session.attendanceSessionSecret, capturedAt, session.attendanceSessionRotationIntervalSeconds);
        const faceResult = isRecord(input.data.faceResult)
            ? {
                passed: input.data.faceResult.passed,
                score: input.data.faceResult.score,
                modelVersion: input.data.faceResult.modelVersion,
                sessionId: input.data.faceResult.sessionId,
                bindingId: input.data.faceResult.bindingId,
            }
            : undefined;
        const evaluation = (0, checkin_policy_1.evaluateCheckin)({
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
        if (!evaluation.accepted)
            return { errorCode: evaluation.errorCode };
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
                        attendanceRecordFaceScore: faceResult && typeof faceResult.score === 'number' ? faceResult.score : null,
                        attendanceRecordFaceModelVersion: faceResult && typeof faceResult.modelVersion === 'string'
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
        }
        catch (error) {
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
                if (duplicateStudentRecord)
                    return { errorCode: 'DUPLICATE_CHECKIN' };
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
        }
        catch (error) {
            const errorType = error instanceof Error ? error.name : 'Unknown error';
            strapi.log.warn(`[attendance-record] check-in event delivery failed (${errorType})`);
        }
        return { ok: true, replayed: false, data: publicRecord(record) };
    }
    return {
        checkIn(input) {
            return processCheckIn(input);
        },
        peerCheckIn(input) {
            return processCheckIn({ ...input, peer: true });
        },
        async syncCheckIns(input) {
            if (input.events.length === 0 || input.events.length > 100) {
                return { errorCode: 'INVALID_EVENT_BATCH' };
            }
            const results = [];
            for (const event of input.events) {
                if (!isRecord(event)) {
                    results.push({ errorCode: 'INVALID_EVENT' });
                    continue;
                }
                results.push(await processCheckIn({
                    sessionDocumentId: input.sessionDocumentId,
                    userId: input.userId,
                    data: event,
                    offline: true,
                }));
            }
            return { results };
        },
    };
});
