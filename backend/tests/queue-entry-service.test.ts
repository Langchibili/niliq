import assert from 'node:assert/strict';
import test from 'node:test';
import createQueueController from '../src/api/queue/controllers/queue.ts';
import createQueueEntryController from '../src/api/queue-entry/controllers/queue-entry.ts';
import createQueueEntryService from '../src/api/queue-entry/services/queue-entry.ts';
import {
  calculateQueueEtaMinutes,
  completedServiceMinutes,
  normalizeQueueSpeed,
} from '../src/utils/queue-timing.ts';

test('queue ETA is unavailable below threshold or without speed', () => {
  assert.equal(calculateQueueEtaMinutes(3, null, 5), null);
  assert.equal(calculateQueueEtaMinutes(3, 4, 4), null);
  assert.equal(calculateQueueEtaMinutes(1, 4, 5), 0);
  assert.equal(calculateQueueEtaMinutes(4, 4, 5), 12);
  assert.equal(normalizeQueueSpeed(0), 0);
});

test('completed queue service time is measured from called through Done', () => {
  assert.equal(
    completedServiceMinutes(
      '2026-01-01T00:00:00.000Z',
      '2026-01-01T00:02:30.000Z',
    ),
    2.5,
  );
  assert.equal(completedServiceMinutes('not-a-date', '2026-01-01T00:02:30.000Z'), null);
});

function controllerContext(userId: number, body: Record<string, unknown>, documentId?: string) {
  return {
    state: { user: { id: userId } },
    params: documentId ? { documentId } : {},
    request: { body },
    query: {},
    badRequest: (message: string) => ({ status: 400, message }),
    unauthorized: (message: string) => ({ status: 401, message }),
    notFound: (message: string) => ({ status: 404, message }),
    forbidden: (message: string) => ({ status: 403, message }),
    conflict: (message: string) => ({ status: 409, message }),
  };
}

function createService(waitMinutes: number) {
  const calledAt = new Date('2026-01-01T00:00:00.000Z');
  const events: Array<[string, Record<string, unknown>]> = [];
  const calledEntry = {
    id: 1,
    documentId: 'entry-called',
    queueEntryPosition: 2,
    queueEntryState: 'called',
    queueEntryCalledAt: calledAt,
    queueEntryRequeueCount: 0,
    queueEntryQueue: {
      id: 4,
      documentId: 'queue-1',
      queueState: 'open',
      queueTitle: 'Queue title',
      queueRequirements: [{ text: 'NRC', order: 0 }],
      queueNoShowMinutes: waitMinutes,
      queueBranch: { id: 11 },
    },
  };
  const waitingEntry = {
    id: 2,
    documentId: 'entry-waiting',
    queueEntryPosition: 5,
    queueEntryState: 'waiting',
  };

  const entryQuery = {
    async findMany(params: Record<string, unknown>) {
      const where = params.where as Record<string, unknown>;
      if (where.queueEntryState === 'called') {
        return calledEntry.queueEntryState === 'called' ? [calledEntry] : [];
      }
      if (where.queueEntryState && typeof where.queueEntryState === 'object') {
        return [calledEntry, waitingEntry]
          .filter((entry) => ['called', 'waiting'].includes(entry.queueEntryState))
          .sort((left, right) => right.queueEntryPosition - left.queueEntryPosition)
          .map((entry) => ({ queueEntryPosition: entry.queueEntryPosition }));
      }
      return [];
    },
    async findOne() {
      return calledEntry.queueEntryState === 'called' ? calledEntry : null;
    },
    async update(params: Record<string, unknown>) {
      const data = params.data as Record<string, unknown>;
      Object.assign(calledEntry, data);
      return calledEntry;
    },
  };
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::queue-entry.queue-entry') return entryQuery;
        if (uid === 'api::queue.queue') return { findOne: async () => null };
        throw new Error(`Unexpected query: ${uid}`);
      },
      async transaction<T>(callback: () => Promise<T>) {
        return callback();
      },
    },
    eventHub: { emit: (name: string, payload: Record<string, unknown>) => events.push([name, payload]) },
    log: { warn: () => {} },
  } as never;

  return { service: createQueueEntryService({ strapi }), calledAt, calledEntry, events };
}

test('no-show is requeued at the snapshotted half-minute wait', async () => {
  const { service, calledAt, calledEntry, events } = createService(0.5);
  assert.equal(await service.requeueNoShows(new Date(calledAt.getTime() + 29_999)), 0);
  assert.equal(calledEntry.queueEntryState, 'called');

  assert.equal(await service.requeueNoShows(new Date(calledAt.getTime() + 30_000)), 1);
  assert.equal(calledEntry.queueEntryState, 'waiting');
  assert.equal(calledEntry.queueEntryPosition, 6);
  assert.equal(calledEntry.queueEntryRequeueCount, 1);
  assert.equal(calledEntry.queueEntryCalledAt, null);
  assert.deepEqual(events, [
    [
      'queue:updated',
      {
        queueDocumentId: 'queue-1',
        queueTitle: 'Queue title',
        queueRequirements: [{ text: 'NRC', order: 0 }],
        entry: { documentId: 'entry-called', position: 6, state: 'waiting' },
      },
    ],
  ]);
});

test('no-show requeue honors the queue snapshotted branch override', async () => {
  const { service, calledAt, calledEntry } = createService(2);
  assert.equal(await service.requeueNoShows(new Date(calledAt.getTime() + 119_999)), 0);
  assert.equal(calledEntry.queueEntryState, 'called');

  assert.equal(await service.requeueNoShows(new Date(calledAt.getTime() + 120_000)), 1);
  assert.equal(calledEntry.queueEntryState, 'waiting');
  assert.equal(calledEntry.queueEntryPosition, 6);
});

test('entries returns only display-safe active student fields', async () => {
  const queue = {
    id: 4,
    documentId: 'queue-1',
    queueState: 'open',
  };
  const activeEntries = [
    {
      documentId: 'entry-1',
      queueEntryPosition: 1,
      queueEntryState: 'called',
      queueEntryCalledAt: '2026-01-01T00:00:00.000Z',
      queueEntryStudent: {
        studentNumber: '20240001',
        studentFullName: 'Test Student',
        studentEmail: 'private@example.test',
      },
    },
  ];
  const entries = {
    async findMany(params: Record<string, unknown>) {
      if (params.limit === 100) {
        assert.equal(params.offset, 0);
        return activeEntries;
      }
      assert.equal(params.limit, 1000);
      return activeEntries;
    },
  };
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::queue.queue') return { findOne: async () => queue };
        if (uid === 'api::queue-entry.queue-entry') return entries;
        throw new Error(`Unexpected query: ${uid}`);
      },
      async transaction<T>(callback: () => Promise<T>) {
        return callback();
      },
    },
  } as never;
  const service = createQueueEntryService({ strapi });

  assert.deepEqual(await service.entries({ queueDocumentId: 'queue-1' }), {
    ok: true,
    data: [
      {
        documentId: 'entry-1',
        position: 1,
        state: 'called',
        calledAt: '2026-01-01T00:00:00.000Z',
        studentName: 'Test Student',
        studentNumber: '20240001',
      },
    ],
  });
});

test('student join assigns a position and returns the existing active entry on retry', async () => {
  let created: Record<string, unknown> | undefined;
  let createCount = 0;
  const queue = {
    id: 4,
    documentId: 'queue-1',
    queueState: 'open',
    queueBranch: null,
  };
  const entries = {
    async findOne() {
      return created;
    },
    async findMany() {
      return [{ queueEntryPosition: 5 }];
    },
    async create(params: Record<string, unknown>) {
      createCount += 1;
      const data = params.data as Record<string, unknown>;
      created = {
        documentId: 'entry-new',
        queueEntryPosition: data.queueEntryPosition,
        queueEntryState: data.queueEntryState,
      };
      return created;
    },
  };
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::queue.queue') return { findOne: async () => queue };
        if (uid === 'api::queue-entry.queue-entry') return entries;
        if (uid === 'api::student.student') return { findOne: async () => ({ id: 9 }) };
        throw new Error(`Unexpected query: ${uid}`);
      },
      async transaction<T>(callback: () => Promise<T>) {
        return callback();
      },
    },
  } as never;
  const service = createQueueEntryService({ strapi });

  assert.deepEqual(await service.join({ queueDocumentId: 'queue-1', userId: 7 }), {
    ok: true,
    data: { documentId: 'entry-new', position: 6, state: 'waiting', queueLength: 1 },
  });
  assert.deepEqual(await service.join({ queueDocumentId: 'queue-1', userId: 7 }), {
    ok: true,
    data: { documentId: 'entry-new', position: 6, state: 'waiting', queueLength: 1 },
  });
  assert.deepEqual(await service.position({ queueDocumentId: 'queue-1', userId: 7 }), {
    ok: true,
    data: { documentId: 'entry-new', position: 6, state: 'waiting', queueLength: 1 },
  });
  assert.equal(createCount, 1);
});

test('next calls the head of the line and Done advances atomically', async () => {
  const events: Array<[string, Record<string, unknown>]> = [];
  const eventWarnings: string[] = [];
  const queue = {
    id: 4,
    documentId: 'queue-1',
    queueState: 'open',
    queueTitle: 'Queue title',
    queueRequirements: [{ text: 'NRC', order: 0 }],
    queueBranch: null,
  };
  const rows = [
    {
      id: 1,
      documentId: 'entry-1',
      queueEntryPosition: 1,
      queueEntryState: 'waiting',
    },
    {
      id: 2,
      documentId: 'entry-2',
      queueEntryPosition: 2,
      queueEntryState: 'waiting',
    },
  ];
  const entries = {
    async findOne(params: Record<string, unknown>) {
      const where = params.where as Record<string, unknown>;
      if (where.queueEntryState === 'called') {
        return rows.find((row) => row.queueEntryState === 'called') ?? null;
      }
      if (typeof where.documentId === 'string') {
        return rows.find((row) => row.documentId === where.documentId) ?? null;
      }
      return null;
    },
    async findMany(params: Record<string, unknown>) {
      const where = params.where as Record<string, unknown>;
      const wantedState = where.queueEntryState;
      const matching = rows.filter((row) => {
        if (typeof wantedState === 'string') return row.queueEntryState === wantedState;
        if (wantedState && typeof wantedState === 'object') {
          const states = (wantedState as { $in?: string[] }).$in ?? [];
          return states.includes(row.queueEntryState);
        }
        return true;
      });
      const ordering = params.orderBy as Record<string, 'asc' | 'desc'> | undefined;
      const direction = ordering?.queueEntryPosition === 'desc' ? -1 : 1;
      matching.sort((left, right) => direction * (left.queueEntryPosition - right.queueEntryPosition));
      const limit = params.limit;
      return typeof limit === 'number' ? matching.slice(0, limit) : matching;
    },
    async update(params: Record<string, unknown>) {
      const where = params.where as { id: number; queueEntryState: string };
      const row = rows.find(
        (candidate) =>
          candidate.id === where.id && candidate.queueEntryState === where.queueEntryState,
      );
      if (!row) throw new Error('Queue entry state changed before update');
      Object.assign(row, params.data);
      return row;
    },
  };
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::queue.queue') return { findOne: async () => queue };
        if (uid === 'api::queue-entry.queue-entry') return entries;
        throw new Error(`Unexpected query: ${uid}`);
      },
      async transaction<T>(callback: () => Promise<T>) {
        return callback();
      },
    },
    eventHub: {
      emit: (name: string, payload: Record<string, unknown>) => {
        events.push([name, payload]);
        if (events.length === 1) throw new Error('test transport unavailable');
      },
    },
    log: { warn: (message: string) => eventWarnings.push(message) },
  } as never;
  const service = createQueueEntryService({ strapi });

  assert.deepEqual(await service.next({ queueDocumentId: 'queue-1' }), {
    ok: true,
    data: { documentId: 'entry-1', position: 1, state: 'called' },
  });
  assert.deepEqual(await service.next({ queueDocumentId: 'queue-1' }), {
    ok: false,
    error: 'conflict',
  });
  assert.deepEqual(
    await service.done({
      queueDocumentId: 'queue-1',
      entryDocumentId: 'entry-1',
      servedById: 31,
    }),
    {
      ok: true,
      data: {
        documentId: 'entry-1',
        position: 1,
        state: 'done',
        next: { documentId: 'entry-2', position: 2, state: 'called' },
      },
    },
  );
  assert.equal(rows[0].queueEntryState, 'done');
  assert.equal(rows[1].queueEntryState, 'called');
  assert.deepEqual(events.map(([name]) => name), ['queue:up-next', 'queue:updated', 'queue:up-next']);
  assert.deepEqual(events[0][1], {
    queueDocumentId: 'queue-1',
    queueTitle: 'Queue title',
    queueRequirements: [{ text: 'NRC', order: 0 }],
    entry: { documentId: 'entry-1', position: 1, state: 'called' },
  });
  assert.deepEqual(events[2][1].entry, {
    documentId: 'entry-2',
    position: 2,
    state: 'called',
  });
  assert.match(eventWarnings[0], /queue:up-next delivery failed/);
});

test('join controller derives student identity from the authenticated user', async () => {
  let received: Record<string, unknown> | undefined;
  const controller = createQueueEntryController({
    strapi: {
      service: () => ({
        join: async (input: Record<string, unknown>) => {
          received = input;
          return { ok: true, data: { documentId: 'entry-1', position: 1, state: 'waiting' } };
        },
      }),
    },
  } as never);
  const ctx = {
    state: { user: { id: 7 } },
    params: { documentId: 'queue-1' },
    request: { body: { userId: 999 } },
    badRequest: (message: string) => ({ status: 400, message }),
    unauthorized: (message: string) => ({ status: 401, message }),
    notFound: (message: string) => ({ status: 404, message }),
    forbidden: (message: string) => ({ status: 403, message }),
    conflict: (message: string) => ({ status: 409, message }),
  };

  await controller.join(ctx as never);
  assert.deepEqual(received, { queueDocumentId: 'queue-1', userId: 7 });
});

test('queue create returns ordered requirements and defaults missing requirements to empty', async () => {
  const strapi = {
    db: {
      query(uid: string) {
        assert.equal(uid, 'api::staff-member.staff-member');
        return {
          findOne: async () => ({ staffMemberIsAppAdmin: true }),
        };
      },
    },
  } as never;
  const controller = createQueueController({ strapi });
  const threeRequirements = controllerContext(7, {
    data: {
      queueTitle: '  Admission help  ',
      queueRequirements: [{ text: 'NRC' }, { text: 'Result slip' }, { text: 'Letter' }],
    },
  });
  const created = await controller.create(threeRequirements as never);
  assert.deepEqual(created, {
    data: {
      queueTitle: 'Admission help',
      queueRequirements: [
        { text: 'NRC', order: 0 },
        { text: 'Result slip', order: 1 },
        { text: 'Letter', order: 2 },
      ],
      queueNoShowMinutes: 0.5,
    },
  });

  const withoutRequirements = controllerContext(7, {
    data: { queueTitle: 'Registration support' },
  });
  const createdWithoutRequirements = await controller.create(withoutRequirements as never);
  assert.deepEqual(
    (createdWithoutRequirements as { data: Record<string, unknown> }).data.queueRequirements,
    [],
  );
});

test('lecturer-only and student accounts cannot edit a queue', async () => {
  for (const actor of [
    { id: 8, staff: { staffMemberIsLecturer: true, staffMemberBranch: { id: 7 } } },
    { id: 9, staff: null },
  ]) {
    const strapi = {
      db: {
        query(uid: string) {
          if (uid === 'api::queue.queue') {
            return {
              findOne: async () => ({
                id: 4,
                queueTitle: 'Registration support',
                queueBranch: { id: 7 },
                queueRequirements: [],
              }),
            };
          }
          assert.equal(uid, 'api::staff-member.staff-member');
          return { findOne: async () => actor.staff };
        },
      },
    } as never;
    const controller = createQueueController({ strapi });
    const ctx = controllerContext(actor.id, { data: { queueTitle: 'Updated title' } }, 'queue-1');
    const result = await controller.update(ctx as never);
    assert.deepEqual(result, {
      status: 403,
      message: 'Only the queue admin for this branch or an app admin may edit a queue',
    });
  }
});

test('queue edits emit only the canonical title and ordered requirements payload', async () => {
  const events: Array<[string, Record<string, unknown>]> = [];
  const queue = {
    id: 4,
    documentId: 'queue-1',
    queueTitle: 'Registration support',
    queueBranch: { id: 7 },
    queueRequirements: [{ text: 'NRC', order: 0 }],
  };
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::queue.queue') return { findOne: async () => queue };
        assert.equal(uid, 'api::staff-member.staff-member');
        return { findOne: async () => ({ staffMemberIsAppAdmin: true }) };
      },
    },
    eventHub: { emit: (name: string, payload: Record<string, unknown>) => events.push([name, payload]) },
    log: { warn: () => {} },
  } as never;
  const controller = createQueueController({ strapi });
  const ctx = controllerContext(
    7,
    { data: { queueTitle: '  Updated queue  ', queueRequirements: [{ text: 'Result slip' }] } },
    'queue-1',
  );
  await controller.update(ctx as never);

  assert.deepEqual(events, [
    [
      'queue:updated',
      {
        queueDocumentId: 'queue-1',
        queueTitle: 'Updated queue',
        queueRequirements: [{ text: 'Result slip', order: 0 }],
      },
    ],
  ]);
});
