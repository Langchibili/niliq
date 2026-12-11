import { randomBytes } from 'node:crypto';
import type { Core } from '@strapi/strapi';
import {
  createBluetoothToken,
  createBluetoothTokenWhenRequired,
  validateBluetoothRotationInterval,
} from '../../../utils/bluetooth-token';
import { findStaffMemberAccess } from '../../../utils/staff-member';
import {
  validateAttendanceSessionMaxDurationMinutes,
  validatePeerCheckInCap,
} from '../../../utils/settings-resolver';

type Actor = { userId: number; accountType?: string };
type Failure = { ok: false; error: string };

function isUniqueConstraintViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const details = error as { code?: unknown; errno?: unknown };
  return (
    details.code === 'ER_DUP_ENTRY' ||
    details.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
    details.code === '23505' ||
    details.errno === 1062
  );
}

function idsFromSettings(settings: Record<string, { value: boolean | number }>): Record<string, boolean | number> {
  return Object.fromEntries(
    Object.entries(settings).map(([key, setting]) => [key, setting.value]),
  );
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const lectureQuery = strapi.db.query('api::lecture.lecture');
  const sessionQuery = strapi.db.query('api::attendance-session.attendance-session');
  const settingsService = strapi.service('api::settings.settings');

  async function canManageLecture(
    actor: Actor,
    lectureLecturerId: number,
  ): Promise<boolean> {
    if (actor.accountType === 'appAdmin') return true;
    const staff = await findStaffMemberAccess(strapi, actor.userId);
    return Boolean(
      staff &&
      staff.isLecturer &&
      staff.id === lectureLecturerId,
    );
  }

  async function settingsForLecture(lecture: {
    lectureBranch?: {
      id: number;
      branchUniversity?: {
        id: number;
        universityCountry?: { id: number };
      };
    };
  }) {
    const university = lecture.lectureBranch?.branchUniversity;
    return settingsService.resolveSettings({
      countryId: university?.universityCountry?.id,
      universityId: university?.id,
      branchId: lecture.lectureBranch?.id,
    });
  }

  return {
    async start(input: Actor & { lectureDocumentId: string }) {
      const lecture = await lectureQuery.findOne({
        where: { documentId: input.lectureDocumentId },
        populate: {
          lectureCourse: {
            select: ['id'],
            populate: {
              courseStudents: {
                select: ['id'],
                populate: { studentUser: { select: ['id'] } },
              },
            },
          },
          lectureLecturer: {
            select: ['id'],
            populate: { staffMemberUser: { select: ['id'] } },
          },
          lectureRoom: { select: ['id'] },
          lectureBranch: {
            select: ['id'],
            populate: {
              branchUniversity: {
                select: ['id'],
                populate: { universityCountry: { select: ['id'] } },
              },
            },
          },
        },
      });
      if (!lecture) return { ok: false, error: 'not-found' } satisfies Failure;
      if (!await canManageLecture(input, lecture.lectureLecturer.id)) {
        return { ok: false, error: 'forbidden' } satisfies Failure;
      }
      if (lecture.lectureSessionState !== 'scheduled') {
        return { ok: false, error: 'conflict' } satisfies Failure;
      }

      const [settings, existingSession] = await Promise.all([
        settingsForLecture(lecture),
        sessionQuery.findOne({
          where: {
            attendanceSessionState: 'open',
            attendanceSessionLecturer: { id: lecture.lectureLecturer.id },
            attendanceSessionRoom: { id: lecture.lectureRoom.id },
          },
          select: ['id'],
        }),
      ]);
      if (existingSession) return { ok: false, error: 'conflict' } satisfies Failure;
      if (settings.allowAttendanceTaking.value !== true) {
        return { ok: false, error: 'attendance-disabled' } satisfies Failure;
      }

      const rotationInterval = validateBluetoothRotationInterval(
        settings.bleRotationIntervalSeconds.value,
      );
      const peerCheckInCap = validatePeerCheckInCap(settings.peerCheckInCap.value);
      const maxSessionDuration = validateAttendanceSessionMaxDurationMinutes(
        settings.attendanceSessionMaxDurationMinutes.value,
      );
      if (
        rotationInterval === null ||
        peerCheckInCap === null ||
        maxSessionDuration === null
      ) {
        return { ok: false, error: 'invalid-settings' } satisfies Failure;
      }

      const bluetoothEnabled = settings.takeAttendanceWithoutBluetooth.value !== true;
      const secret = randomBytes(32).toString('base64url');
      const startedAt = new Date().toISOString();
      const snapshot = idsFromSettings(settings);
      const attendanceSessionOpenKey = `${lecture.lectureLecturer.id}:${lecture.lectureRoom.id}`;
      let session;
      try {
        session = await strapi.db.transaction(async () => {
          const created = await sessionQuery.create({
            data: {
              attendanceSessionState: 'open',
              attendanceSessionStartedAt: startedAt,
              attendanceSessionOpenKey,
              attendanceSessionSecret: secret,
              attendanceSessionBluetoothEnabled: bluetoothEnabled,
              attendanceSessionRotationIntervalSeconds: rotationInterval,
              attendanceSessionSettingsSnapshot: snapshot,
              attendanceSessionLecture: lecture.id,
              attendanceSessionLecturer: lecture.lectureLecturer.id,
              attendanceSessionRoom: lecture.lectureRoom.id,
            },
          });
          await lectureQuery.update({
            where: { id: lecture.id },
            data: {
              lectureSessionState: 'attendance_open',
              lectureAttendanceOpenedAt: startedAt,
            },
          });
          return created;
        });
      } catch (error) {
        if (isUniqueConstraintViolation(error)) {
          return { ok: false, error: 'conflict' } satisfies Failure;
        }
        throw error;
      }

      const courseStudents = (lecture.lectureCourse.courseStudents ?? []) as Array<{
        studentUser?: { id?: number } | null;
      }>;
      const studentUserIds = courseStudents
        .map((student) => student.studentUser?.id)
        .filter((id): id is number => id !== undefined && Number.isSafeInteger(id) && id > 0);
      const bluetoothToken = createBluetoothTokenWhenRequired(
        bluetoothEnabled,
        secret,
        Date.now(),
        rotationInterval,
      );
      try {
        strapi.eventHub.emit('attendance.session.started', {
          sessionDocumentId: session.documentId,
          lectureDocumentId: lecture.documentId,
          courseId: lecture.lectureCourse.id,
          studentUserIds,
          bluetoothEnabled,
          rotationIntervalSeconds: rotationInterval,
          ...(bluetoothToken ? { bluetoothToken } : {}),
        });
      } catch (error) {
        const detail = error instanceof Error ? `${error.name}: ${error.message}` : 'Unknown error';
        strapi.log.warn(
          `[attendance-session] start event delivery failed: ${detail.replace(/[\r\n]/g, ' ').slice(0, 200)}`,
        );
      }

      return {
        ok: true,
        data: {
          documentId: session.documentId,
          state: 'open',
          startedAt,
          bluetoothEnabled,
          rotationIntervalSeconds: rotationInterval,
          ...(bluetoothToken ? { bluetoothToken } : {}),
        },
      };
    },

    async close(input: Actor & { sessionDocumentId: string }) {
      const session = await sessionQuery.findOne({
        where: { documentId: input.sessionDocumentId },
        populate: { attendanceSessionLecturer: { select: ['id'] }, attendanceSessionLecture: { select: ['id'] } },
      });
      if (!session) return { ok: false, error: 'not-found' } satisfies Failure;
      if (!await canManageLecture(input, session.attendanceSessionLecturer.id)) {
        return { ok: false, error: 'forbidden' } satisfies Failure;
      }
      if (session.attendanceSessionState !== 'open') {
        return { ok: false, error: 'conflict' } satisfies Failure;
      }

      const closedAt = new Date().toISOString();
      const closed = await strapi.db.transaction(async () => {
        const updated = await sessionQuery.update({
          where: { id: session.id },
          data: {
            attendanceSessionState: 'closed',
            attendanceSessionClosedAt: closedAt,
            attendanceSessionOpenKey: null,
          },
        });
        await lectureQuery.update({
          where: { id: session.attendanceSessionLecture.id },
          data: {
            lectureSessionState: 'closed',
            lectureAttendanceClosedAt: closedAt,
          },
        });
        return updated;
      });
      return {
        ok: true,
        data: { documentId: closed.documentId, state: 'closed', closedAt },
      };
    },

    async bluetoothToken(input: Actor & { sessionDocumentId: string }) {
      const session = await sessionQuery.findOne({
        where: { documentId: input.sessionDocumentId },
        populate: { attendanceSessionLecturer: { select: ['id'] } },
      });
      if (!session) return { ok: false, error: 'not-found' } satisfies Failure;
      if (!await canManageLecture(input, session.attendanceSessionLecturer.id)) {
        return { ok: false, error: 'forbidden' } satisfies Failure;
      }
      if (session.attendanceSessionState !== 'open') {
        return { ok: false, error: 'conflict' } satisfies Failure;
      }
      if (!session.attendanceSessionBluetoothEnabled) {
        return { ok: false, error: 'bluetooth-disabled' } satisfies Failure;
      }

      return {
        ok: true,
        data: {
          token: createBluetoothToken(
            session.attendanceSessionSecret,
            Date.now(),
            session.attendanceSessionRotationIntervalSeconds,
          ),
          rotationIntervalSeconds: session.attendanceSessionRotationIntervalSeconds,
        },
      };
    },
  };
};
