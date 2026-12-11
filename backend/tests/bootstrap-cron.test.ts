import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ensurePlatformDefaults,
  runBackendBootstrap,
} from '../src/utils/backend-bootstrap.ts';
import cronTasks from '../config/cron-tasks.ts';
import {
  autoCloseExpiredSessions,
  createNonOverlappingCronTask,
  deleteStalePendingEnrollments,
  expireOtpCodes,
} from '../src/utils/scheduled-jobs.ts';
import { SETTINGS_DEFAULTS } from '../src/utils/settings-resolver.ts';

function makeBootstrapStrapi() {
  const settingsRows: Array<Record<string, unknown>> = [];
  const roleRows: Array<Record<string, unknown>> = [];
  const settings = {
    findOne: async ({ where }: { where: Record<string, unknown> }) =>
      settingsRows.find(
        (row) =>
          row.admnSettingScope === where.admnSettingScope &&
          row.admnSettingKey === where.admnSettingKey,
      ) ?? null,
    create: async ({ data }: { data: Record<string, unknown> }) => {
      const row = { id: settingsRows.length + 1, ...data };
      settingsRows.push(row);
      return row;
    },
  };
  const roles = {
    findOne: async ({ where }: { where: Record<string, unknown> }) =>
      roleRows.find((row) => row.type === where.type) ?? null,
    create: async ({ data }: { data: Record<string, unknown> }) => {
      const row = { id: roleRows.length + 1, ...data };
      roleRows.push(row);
      return row;
    },
  };
  const strapi = {
    db: {
      query: (uid: string) => {
        if (uid === 'api::admn-setting.admn-setting') return settings;
        if (uid === 'plugin::users-permissions.role') return roles;
        throw new Error(`Unexpected query: ${uid}`);
      },
      transaction: async <T>(callback: () => Promise<T>) => callback(),
    },
    log: { info: () => {}, error: () => {} },
  } as never;
  return { strapi, settingsRows, roleRows };
}

test('bootstrap defaults and domain roles are idempotent and do not grant permissions', async () => {
  const { strapi, settingsRows, roleRows } = makeBootstrapStrapi();
  await ensurePlatformDefaults(strapi);
  await ensurePlatformDefaults(strapi);

  assert.equal(settingsRows.length, Object.keys(SETTINGS_DEFAULTS).length);
  assert.equal(roleRows.length, 6);
  assert.ok(settingsRows.every((row) => row.admnSettingScope === 'platform'));
  assert.ok(roleRows.every((row) => !('permissions' in row)));
});

test('development seed is invoked only for development bootstrap', async () => {
  const { strapi } = makeBootstrapStrapi();
  let seedCalls = 0;
  const seed = async () => {
    seedCalls += 1;
  };
  await runBackendBootstrap(strapi, 'production', seed);
  await runBackendBootstrap(strapi, 'test', seed);
  assert.equal(seedCalls, 0);
  await runBackendBootstrap(strapi, 'development', seed);
  assert.equal(seedCalls, 1);
});

test('expired OTP cleanup deletes rows at or before the current time', async () => {
  let receivedWhere: Record<string, unknown> | undefined;
  const now = new Date('2026-12-06T00:00:00.000Z');
  const strapi = {
    db: {
      query: (uid: string) => {
        assert.equal(uid, 'api::otp-code.otp-code');
        return {
          deleteMany: async ({ where }: { where: Record<string, unknown> }) => {
            receivedWhere = where;
            return { count: 2 };
          },
        };
      },
    },
  } as never;
  assert.equal(await expireOtpCodes(strapi, now), 2);
  assert.deepEqual(receivedWhere, { otpCodeExpiresAt: { $lte: now } });
});

test('stale enrollment cleanup is safe when the enrollment type is not installed', async () => {
  const strapi = { contentTypes: {} } as never;
  assert.deepEqual(await deleteStalePendingEnrollments(strapi), {
    deleted: 0,
    skippedMissingType: 1,
  });
});

test('stale enrollment cleanup deletes only expired pending records', async () => {
  const now = new Date('2026-12-06T12:00:00.000Z');
  let receivedWhere: Record<string, unknown> | undefined;
  const uid = 'api::pending-enrollment.pending-enrollment';
  const strapi = {
    contentTypes: { [uid]: {} },
    db: {
      query: (queryUid: string) => {
        assert.equal(queryUid, uid);
        return {
          deleteMany: async ({ where }: { where: Record<string, unknown> }) => {
            receivedWhere = where;
            return { count: 4 };
          },
        };
      },
    },
  } as never;
  assert.deepEqual(await deleteStalePendingEnrollments(strapi, now), {
    deleted: 4,
    skippedMissingType: 0,
  });
  assert.deepEqual(receivedWhere, {
    pendingEnrollmentExpiresAt: { $lte: now },
  });
});

test('auto-close uses the session-snapshotted maximum duration', async () => {
  const updates: Array<{ uid: string; data: Record<string, unknown> }> = [];
  const session = {
    id: 1,
    attendanceSessionStartedAt: '2026-12-05T23:00:00.000Z',
    attendanceSessionSettingsSnapshot: { attendanceSessionMaxDurationMinutes: 60 },
    attendanceSessionLecture: { id: 9 },
  };
  const strapi = {
    db: {
      query: (uid: string) => {
        if (uid === 'api::attendance-session.attendance-session') {
          return {
            findMany: async () => [session],
            findOne: async () => ({ id: 1 }),
            update: async ({ data }: { data: Record<string, unknown> }) => {
              updates.push({ uid, data });
            },
          };
        }
        assert.equal(uid, 'api::lecture.lecture');
        return {
          update: async ({ data }: { data: Record<string, unknown> }) => {
            updates.push({ uid, data });
          },
        };
      },
      transaction: async <T>(callback: () => Promise<T>) => callback(),
    },
  } as never;
  assert.deepEqual(
    await autoCloseExpiredSessions(strapi, new Date('2026-12-06T00:00:00.000Z')),
    { closed: 1, skippedNoLimit: 0 },
  );
  assert.equal(updates.length, 2);
  assert.ok(updates.every(({ data }) => data.attendanceSessionState === 'closed' || data.lectureSessionState === 'closed'));
  assert.equal(updates[0].data.attendanceSessionOpenKey, null);
});

test('auto-close closes a session at the exact 365-day maximum and not before', async () => {
  const updates: Array<Record<string, unknown>> = [];
  const session = {
    id: 1,
    attendanceSessionStartedAt: '2025-12-01T00:00:00.000Z',
    attendanceSessionSettingsSnapshot: { attendanceSessionMaxDurationMinutes: 525600 },
    attendanceSessionLecture: { id: 9 },
  };
  const strapi = {
    db: {
      query: (uid: string) => {
        if (uid === 'api::attendance-session.attendance-session') {
          return {
            findMany: async () => [session],
            findOne: async () => ({ id: 1 }),
            update: async ({ data }: { data: Record<string, unknown> }) => updates.push(data),
          };
        }
        assert.equal(uid, 'api::lecture.lecture');
        return {
          update: async ({ data }: { data: Record<string, unknown> }) => updates.push(data),
        };
      },
      transaction: async <T>(callback: () => Promise<T>) => callback(),
    },
  } as never;

  assert.deepEqual(
    await autoCloseExpiredSessions(strapi, new Date('2026-11-30T23:59:59.000Z')),
    { closed: 0, skippedNoLimit: 0 },
  );
  assert.equal(updates.length, 0);
  assert.deepEqual(
    await autoCloseExpiredSessions(strapi, new Date('2026-12-01T00:00:00.000Z')),
    { closed: 1, skippedNoLimit: 0 },
  );
  assert.equal(updates.length, 2);
});

test('auto-close rejects a duration greater than one year', async () => {
  const strapi = {
    db: {
      query: () => ({
        findMany: async () => [{
          id: 1,
          attendanceSessionStartedAt: '2025-12-01T00:00:00.000Z',
          attendanceSessionSettingsSnapshot: { attendanceSessionMaxDurationMinutes: 525601 },
        }],
      }),
    },
  } as never;

  await assert.rejects(
    autoCloseExpiredSessions(strapi, new Date('2026-12-01T00:00:00.000Z')),
    /maximum duration is invalid/,
  );
});

test('auto-close uses the platform maximum for legacy sessions without a snapshot value', async () => {
  const updates: Array<Record<string, unknown>> = [];
  const strapi = {
    db: {
      query: (uid: string) => {
        if (uid === 'api::attendance-session.attendance-session') {
          return {
            findMany: async () => [
              {
                id: 1,
                attendanceSessionStartedAt: '2025-12-01T00:00:00.000Z',
                attendanceSessionSettingsSnapshot: {},
                attendanceSessionLecture: { id: 9 },
              },
              {
                id: 2,
                attendanceSessionStartedAt: '2025-12-01T00:00:00.000Z',
                attendanceSessionSettingsSnapshot: {
                  attendanceSessionMaxDurationMinutes: null,
                },
                attendanceSessionLecture: { id: 10 },
              },
            ],
            findOne: async ({ where }: { where: { id: number } }) => ({
              id: where.id,
            }),
            update: async ({ data }: { data: Record<string, unknown> }) => updates.push(data),
          };
        }
        assert.equal(uid, 'api::lecture.lecture');
        return {
          update: async ({ data }: { data: Record<string, unknown> }) => updates.push(data),
        };
      },
      transaction: async <T>(callback: () => Promise<T>) => callback(),
    },
  } as never;

  assert.deepEqual(
    await autoCloseExpiredSessions(strapi, new Date('2026-12-01T00:00:00.000Z')),
    { closed: 2, skippedNoLimit: 0 },
  );
  assert.equal(updates.length, 4);
});

test('cron jobs log errors and release the overlap guard for the next run', async () => {
  const logs: string[] = [];
  let calls = 0;
  const strapi = {
    log: {
      info: (message: string) => logs.push(message),
      error: (message: string) => logs.push(message),
    },
  } as never;
  const task = createNonOverlappingCronTask('unit-job', async () => {
    calls += 1;
    if (calls === 1) throw new Error('expected failure');
    return 3;
  });

  await task({ strapi });
  await task({ strapi });
  assert.equal(calls, 2);
  assert.match(logs[0], /status=failed/);
  assert.match(logs[1], /status=complete count=3/);
});

test('cron overlap is skipped while the previous run is still active', async () => {
  const logs: string[] = [];
  let release!: () => void;
  let calls = 0;
  const strapi = {
    log: {
      info: (message: string) => logs.push(message),
      error: (message: string) => logs.push(message),
    },
  } as never;
  const task = createNonOverlappingCronTask('overlap-job', async () => {
    calls += 1;
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    return 1;
  });

  const firstRun = task({ strapi });
  await Promise.resolve();
  await task({ strapi });
  assert.equal(calls, 1);
  assert.match(logs[0], /status=skipped count=0 reason=overlap/);
  release();
  await firstRun;
});

test('scheduled retention task invokes the purge service on the configured cadence', async () => {
  const task = cronTasks['purge-retained-student-data'];
  assert.equal(task.options.rule, '0 */15 * * * *');
  let purges = 0;
  const logs: string[] = [];
  const strapi = {
    service(uid: string) {
      assert.equal(uid, 'api::student.student');
      return {
        purgeDueSensitiveData: async () => {
          purges += 1;
          return 2;
        },
      };
    },
    log: {
      info: (message: string) => logs.push(message),
      error: (message: string) => logs.push(message),
    },
  } as never;

  await task.task({ strapi });

  assert.equal(purges, 1);
  assert.match(logs[0], /status=complete count=2/);
});
