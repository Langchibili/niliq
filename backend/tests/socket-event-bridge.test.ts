import assert from 'node:assert/strict';
import test from 'node:test';
import { registerSocketEventBridge } from '../src/utils/socket-event-bridge.ts';

function makeBridge(fetcher: typeof fetch, secret = 'test-secret') {
  const listeners = new Map<string, (payload: unknown) => void>();
  const logs: string[] = [];
  registerSocketEventBridge(
    {
      eventHub: {
        on(eventName, listener) {
          listeners.set(eventName, listener);
        },
      },
      log: {
        info: (message) => logs.push(message),
        warn: (message) => logs.push(message),
      },
    } as never,
    { endpoint: 'http://127.0.0.1:3005/internal/events', secret, fetcher },
  );
  return { listeners, logs };
}

test('bridge forwards allow-listed attendance payloads and excludes internal secrets', async () => {
  const requests: Array<{ body: string; secret: string | null }> = [];
  let healthChecks = 0;
  const { listeners } = makeBridge(async (_input, init) => {
    if (init?.method === 'GET') {
      healthChecks += 1;
      return new Response(null, { status: 200 });
    }
    requests.push({
      body: String(init?.body),
      secret: new Headers(init?.headers).get('x-niliq-socket-secret'),
    });
    return new Response(null, { status: 202 });
  });

  listeners.get('attendance.session.started')?.({
    sessionDocumentId: 'session-doc',
    lectureDocumentId: 'lecture-doc',
    courseId: 7,
    studentUserIds: [9, 'invalid', -1],
    bluetoothToken: 'must-not-leak',
  });
  listeners.get('attendance.checkin.accepted')?.({
    sessionDocumentId: 'session-doc',
    lectureDocumentId: 'lecture-doc',
    studentUserId: 9,
    attendanceRecordDocumentId: 'internal-record',
  });
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(requests.length, 2);
  assert.equal(healthChecks, 1);
  assert.equal(requests[0].secret, 'test-secret');
  assert.deepEqual(JSON.parse(requests[0].body), {
    event: 'attendance:session:started',
    payload: {
      sessionDocumentId: 'session-doc',
      lectureDocumentId: 'lecture-doc',
      courseId: 7,
      studentUserIds: [9],
    },
  });
  assert.deepEqual(JSON.parse(requests[1].body), {
    event: 'attendance:checkin:accepted',
    payload: {
      sessionDocumentId: 'session-doc',
      lectureDocumentId: 'lecture-doc',
      studentUserId: 9,
    },
  });
});

test('queue bridge strips unknown fields and requires an entry for up-next', async () => {
  const requests: string[] = [];
  const { listeners, logs } = makeBridge(async (_input, init) => {
    if (init?.method === 'GET') return new Response(null, { status: 200 });
    requests.push(String(init?.body));
    return new Response(null, { status: 202 });
  });

  listeners.get('queue:updated')?.({
    queueDocumentId: 'queue-doc',
    queueTitle: ' Registry ',
    queueRequirements: [
      { text: 'Photo', order: 2 },
      { text: ' ID card ', order: 1, privateNote: 'must-not-leak' },
    ],
    internalId: 18,
  });
  listeners.get('queue:up-next')?.({
    queueDocumentId: 'queue-doc',
    queueTitle: 'Registry',
    queueRequirements: [],
    entry: { documentId: 'entry-doc', position: 2, state: 'called', userId: 9 },
  });
  listeners.get('queue:up-next')?.({
    queueDocumentId: 'queue-doc',
    queueTitle: 'Registry',
    queueRequirements: [],
  });
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(requests.length, 2);
  assert.deepEqual(JSON.parse(requests[0]), {
    event: 'queue:updated',
    payload: {
      queueDocumentId: 'queue-doc',
      queueTitle: 'Registry',
      queueRequirements: [
        { text: 'ID card', order: 1 },
        { text: 'Photo', order: 2 },
      ],
    },
  });
  assert.deepEqual(JSON.parse(requests[1]), {
    event: 'queue:up-next',
    payload: {
      queueDocumentId: 'queue-doc',
      queueTitle: 'Registry',
      queueRequirements: [],
      entry: { documentId: 'entry-doc', position: 2, state: 'called' },
    },
  });
  assert.equal(logs.includes('[socket-bridge] connected to main socket'), true);
});

test('missing secret disables registration and transport failures are logged without secret details', async () => {
  const missingSecret = makeBridge(async () => new Response(null, { status: 202 }), '');
  assert.equal(missingSecret.listeners.size, 0);
  assert.match(missingSecret.logs[0], /SOCKET_BACKEND_SECRET is not configured/);

  const { listeners, logs } = makeBridge(async () => {
    throw new Error('test-secret must not be logged');
  });
  listeners.get('queue:updated')?.({
    queueDocumentId: 'queue-doc',
    queueTitle: 'Registry',
    queueRequirements: [],
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(logs.some((message) => /delivery failed for queue:updated: Error/.test(message)), true);
  assert.doesNotMatch(logs.join('\n'), /test-secret/);
});

test('socket delivery latency does not block the event-hub listener', async () => {
  let resolveResponse!: (response: Response) => void;
  const pendingResponse = new Promise<Response>((resolve) => {
    resolveResponse = resolve;
  });
  const { listeners } = makeBridge(() => pendingResponse);
  const listenerResult = listeners.get('queue:updated')?.({
    queueDocumentId: 'queue-doc',
    queueTitle: 'Registry',
    queueRequirements: [],
  });

  assert.equal(listenerResult instanceof Promise, true);
  assert.equal(
    await Promise.race([
      Promise.resolve(listenerResult).then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 50)),
    ]),
    true,
  );
  resolveResponse(new Response(null, { status: 202 }));
  await new Promise((resolve) => setTimeout(resolve, 0));
});
