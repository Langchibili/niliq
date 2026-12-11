import type { Core } from '@strapi/strapi';
import {
  SETTINGS_DEFAULTS,
  validateAttendanceSessionMaxDurationMinutes,
} from './settings-resolver';

type CronContext = { strapi: Core.Strapi };
type CronCounts = number | Record<string, number>;
type CronHandler = (strapi: Core.Strapi) => Promise<CronCounts>;

const PENDING_ENROLLMENT_UID = 'api::pending-enrollment.pending-enrollment';

function logCounts(counts: CronCounts): string {
  if (typeof counts === 'number') return `count=${counts}`;
  return Object.entries(counts)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join(' ');
}

export function createNonOverlappingCronTask(
  name: string,
  handler: CronHandler,
): (context: CronContext) => Promise<void> {
  let running = false;

  return async ({ strapi }) => {
    if (running) {
      strapi.log.info(`[cron] ${name} status=skipped count=0 reason=overlap`);
      return;
    }

    running = true;
    try {
      const counts = await handler(strapi);
      strapi.log.info(`[cron] ${name} status=complete ${logCounts(counts)}`);
    } catch (error) {
      const detail = error instanceof Error ? `${error.name}: ${error.message}` : 'Unknown error';
      strapi.log.error(`[cron] ${name} status=failed error=${detail.replace(/[\r\n]/g, ' ').slice(0, 240)}`);
    } finally {
      running = false;
    }
  };
}

export async function runQueueNoShowSweep(strapi: Core.Strapi): Promise<number> {
  return strapi.service('api::queue-entry.queue-entry').requeueNoShows();
}

export async function expireOtpCodes(
  strapi: Core.Strapi,
  now = new Date(),
): Promise<number> {
  const result = await strapi.db.query('api::otp-code.otp-code').deleteMany({
    where: { otpCodeExpiresAt: { $lte: now } },
  });
  if (!Number.isSafeInteger(result.count) || result.count < 0) {
    throw new Error('OTP cleanup returned an invalid deletion count');
  }
  return result.count;
}

export async function autoCloseExpiredSessions(
  strapi: Core.Strapi,
  now = new Date(),
): Promise<Record<string, number>> {
  const sessions = strapi.db.query('api::attendance-session.attendance-session');
  const lectures = strapi.db.query('api::lecture.lecture');
  const openSessions = await sessions.findMany({
    where: { attendanceSessionState: 'open' },
    select: [
      'id',
      'attendanceSessionStartedAt',
      'attendanceSessionSettingsSnapshot',
    ],
    populate: {
      attendanceSessionLecture: { select: ['id'] },
    },
    limit: 500,
  });

  let closed = 0;
  let skippedNoLimit = 0;
  for (const session of openSessions) {
    const snapshot = session.attendanceSessionSettingsSnapshot;
    const snapshotDuration =
      snapshot &&
      typeof snapshot === 'object' &&
      !Array.isArray(snapshot) &&
      'attendanceSessionMaxDurationMinutes' in snapshot
        ? snapshot.attendanceSessionMaxDurationMinutes
        : undefined;
    const limitMinutes =
      snapshotDuration ?? SETTINGS_DEFAULTS.attendanceSessionMaxDurationMinutes;
    if (validateAttendanceSessionMaxDurationMinutes(limitMinutes) === null) {
      throw new Error('Attendance session maximum duration is invalid');
    }
    const startedAt = Date.parse(session.attendanceSessionStartedAt);
    if (!Number.isFinite(startedAt)) {
      throw new Error('Attendance session start time is invalid');
    }
    if (now.getTime() - startedAt < limitMinutes * 60_000) continue;

    const didClose = await strapi.db.transaction(async () => {
      const current = await sessions.findOne({
        where: { id: session.id, attendanceSessionState: 'open' },
        select: ['id'],
      });
      if (!current) return false;
      const closedAt = now.toISOString();
      await sessions.update({
        where: { id: current.id, attendanceSessionState: 'open' },
        data: {
          attendanceSessionState: 'closed',
          attendanceSessionClosedAt: closedAt,
          attendanceSessionOpenKey: null,
        },
      });
      const lectureId = session.attendanceSessionLecture?.id;
      if (typeof lectureId !== 'number') {
        throw new Error('Attendance session has no lecture');
      }
      await lectures.update({
        where: { id: lectureId },
        data: {
          lectureSessionState: 'closed',
          lectureAttendanceClosedAt: closedAt,
        },
      });
      return true;
    });
    if (didClose) closed += 1;
  }
  return { closed, skippedNoLimit };
}

export async function deleteStalePendingEnrollments(
  strapi: Core.Strapi,
  now = new Date(),
): Promise<Record<string, number>> {
  if (!Object.keys(strapi.contentTypes).includes(PENDING_ENROLLMENT_UID)) {
    return { deleted: 0, skippedMissingType: 1 };
  }
  const result = await strapi.db.query(PENDING_ENROLLMENT_UID).deleteMany({
    where: { pendingEnrollmentExpiresAt: { $lte: now } },
  });
  if (!Number.isSafeInteger(result.count) || result.count < 0) {
    throw new Error('Pending enrollment cleanup returned an invalid deletion count');
  }
  return { deleted: result.count, skippedMissingType: 0 };
}

export async function purgeRetainedStudentData(strapi: Core.Strapi): Promise<number> {
  return strapi.service('api::student.student').purgeDueSensitiveData();
}
