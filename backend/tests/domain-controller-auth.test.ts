import assert from 'node:assert/strict';
import test from 'node:test';
import createAttendanceSessionController from '../src/api/attendance-session/controllers/attendance-session.ts';
import createRecordsController from '../src/api/records/controllers/records.ts';

test('attendance session controller uses authenticated user instead of a spoofed body userId', async () => {
  let received: Record<string, unknown> | undefined;
  const controller = createAttendanceSessionController({
    strapi: {
      service: () => ({
        start: async (input: Record<string, unknown>) => {
          received = input;
          return { ok: true, data: { documentId: 'session-1' } };
        },
      }),
    },
  } as never);
  const ctx = {
    state: { user: { id: 7, accountType: 'lecturer' } },
    params: {},
    request: { body: { lectureDocumentId: 'lecture-1', userId: 999 } },
    badRequest: (message: string) => ({ status: 400, message }),
    unauthorized: (message: string) => ({ status: 401, message }),
    notFound: (message: string) => ({ status: 404, message }),
    forbidden: (message: string) => ({ status: 403, message }),
    conflict: (message: string) => ({ status: 409, message }),
  };

  const result = await controller.start(ctx);
  assert.deepEqual(received, {
    lectureDocumentId: 'lecture-1',
    userId: 7,
    accountType: 'lecturer',
  });
  assert.deepEqual(result, { data: { documentId: 'session-1' } });
});

test('records controller scopes requests using authenticated user, not query userId', async () => {
  let received: Record<string, unknown> | undefined;
  const controller = createRecordsController({
    strapi: {
      service: () => ({
        listLectureRecords: async (input: Record<string, unknown>) => {
          received = input;
          return { data: [], meta: { page: 1, pageSize: 25, total: 0 } };
        },
      }),
    },
  } as never);
  const ctx = {
    state: { user: { id: 7, accountType: 'student' } },
    query: { userId: '999', page: '1' },
    status: 200,
    unauthorized: (message: string) => ({ status: 401, message }),
  };

  await controller.list(ctx as never);
  assert.deepEqual(received, {
    userId: 7,
    accountType: 'student',
    query: { page: '1' },
  });
});
