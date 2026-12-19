import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { Readable } from 'node:stream';
import {
  hasRole,
  scopeMatches,
  stripPrivateFields,
} from '../src/utils/auth-policy.ts';
import { coreRoutePolicies } from '../src/utils/core-route-policies.ts';
import deviceSigned from '../src/policies/device-signed.ts';
import notRevoked from '../src/policies/not-revoked.ts';
import ownsRecord from '../src/policies/owns-record.ts';
import publicOtp from '../src/policies/public-otp.ts';
import publicPlaceDetection from '../src/policies/public-place-detection.ts';
import rateLimit from '../src/middlewares/rate-limit.ts';

test('401-style denial: no user has no role', () => {
  assert.equal(hasRole(undefined, ['appAdmin']), false);
});

test('403-style denial: wrong role is denied', () => {
  assert.equal(hasRole({ id: 1, accountType: 'lecturer' }, ['appAdmin']), false);
});

test('empty role policy is deny-by-default', () => {
  assert.equal(hasRole({ id: 1, accountType: 'appAdmin' }, []), false);
});

test('core CRUD policies require authentication and an explicit role for every action', () => {
  const policies = coreRoutePolicies({
    find: ['student'],
    findOne: ['student'],
    create: [],
    update: [],
    delete: [],
  });

  for (const route of Object.values(policies)) {
    assert.notEqual(route.auth, false);
    assert.equal(route.policies[0], 'global::not-revoked');
    assert.deepEqual(route.policies[1], {
      name: 'global::has-role',
      config: { roles: route === policies.find || route === policies.findOne ? ['student'] : [] },
    });
  }
});

test('not-revoked requires a token version matching the current user version', () => {
  const token = (version: number) =>
    `Bearer header.${Buffer.from(JSON.stringify({ tokenVersion: version })).toString('base64url')}.signature`;
  const context = (authorization: string | undefined, currentVersion = 2) => ({
    state: { user: { id: 4, tokenVersion: currentVersion } },
    request: { header: authorization ? { authorization } : {} },
  });

  assert.equal(notRevoked(context(token(2))), true);
  assert.equal(notRevoked(context(token(1))), false);
  assert.equal(notRevoked(context(undefined)), false);
});

test('public OTP policy only permits allow-listed POST routes', () => {
  assert.equal(publicOtp({ method: 'POST', path: '/api/auth-flow/request-otp' }), true);
  assert.equal(publicOtp({ method: 'GET', path: '/api/auth-flow/request-otp' }), false);
  assert.equal(publicOtp({ method: 'POST', path: '/api/admin/anything' }), false);
});

test('public place detection policy only permits its exact GET endpoint', () => {
  assert.equal(publicPlaceDetection({ method: 'GET', path: '/api/places/detect' }), true);
  assert.equal(publicPlaceDetection({ method: 'POST', path: '/api/places/detect' }), false);
  assert.equal(publicPlaceDetection({ method: 'GET', path: '/api/places/search' }), false);
});

test('owns-record scopes collection filters and checks single-record ownership', async () => {
  const strapi = {
    db: {
      query: () => ({
        findOne: async () => ({
          attendanceRecordStudent: { studentUser: { id: 7 } },
        }),
      }),
    },
  } as never;
  const config = {
    contentType: 'api::attendance-record.attendance-record',
    ownerPath: ['attendanceRecordStudent', 'studentUser'],
  };
  const collectionContext = {
    state: { user: { id: 7, accountType: 'student' } },
    params: {},
    method: 'GET',
    query: { filters: { attendanceRecordStudent: { studentUser: { id: 99 } } } },
  };
  assert.equal(await ownsRecord(collectionContext, config, { strapi }), true);
  assert.deepEqual(collectionContext.query.filters, {
    attendanceRecordStudent: { studentUser: { id: 7 } },
  });

  assert.equal(
    await ownsRecord(
      { ...collectionContext, params: { documentId: 'record-1' } },
      config,
      { strapi },
    ),
    true,
  );
  assert.equal(
    await ownsRecord(
      {
        ...collectionContext,
        state: { user: { id: 8, accountType: 'student' } },
        params: { documentId: 'record-1' },
      },
      config,
      { strapi },
    ),
    false,
  );
});

test('device-signed accepts the bound key and rejects a different key or changed body', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const bindingId = '3-12-20240001';
  const body = { z: 1, a: 2 };
  const message = [
    'POST',
    '/api/sessions/session-1/check-ins',
    '{}',
    bindingId,
    '{"a":2,"z":1}',
  ].join('\n');
  const signature = sign(null, Buffer.from(message), privateKey).toString('base64');
  const strapi = {
    db: {
      query: () => ({
        findOne: async ({ where }: { where: Record<string, unknown> }) => {
          assert.deepEqual(where, { id: 5, bindingId });
          return { devicePublicKey: publicKey.export({ type: 'spki', format: 'pem' }).toString() };
        },
      }),
    },
  } as never;
  const context = {
    state: { user: { id: 5 } },
    request: {
      header: {
        'x-device-signature': signature,
        'x-device-binding-id': bindingId,
      },
      body,
    },
    method: 'POST',
    path: '/api/sessions/session-1/check-ins',
    query: {},
  };

  assert.equal(await deviceSigned(context, {}, { strapi }), true);
  const { privateKey: otherPrivateKey } = generateKeyPairSync('ed25519');
  const otherSignature = sign(null, Buffer.from(message), otherPrivateKey).toString('base64');
  assert.equal(
    await deviceSigned(
      { ...context, request: { ...context.request, header: { ...context.request.header, 'x-device-signature': otherSignature } } },
      {},
      { strapi },
    ),
    false,
  );
  assert.equal(await deviceSigned({ ...context, request: { ...context.request, body: { z: 2, a: 2 } } }, {}, { strapi }), false);
});

test('branch admin is scoped only to its branch', () => {
  const user = { id: 1, accountType: 'branchAdmin', branch: { id: 3 } };
  assert.equal(scopeMatches(user, { branchId: 3 }), true);
  assert.equal(scopeMatches(user, { branchId: 4 }), false);
});

test('university admin is scoped only to its university', () => {
  const user = { id: 1, accountType: 'universityAdmin', university: { id: 2 } };
  assert.equal(scopeMatches(user, { universityId: 2 }), true);
  assert.equal(scopeMatches(user, { universityId: 9 }), false);
});

test('app admin scope is accepted anywhere', () => {
  assert.equal(scopeMatches({ id: 1, accountType: 'appAdmin' }, { branchId: 99 }), true);
});

test('private fields are removed recursively', () => {
  const cleaned = stripPrivateFields({
    id: 1,
    faceTemplateVector: [0.1, 0.2],
    nested: { otpCodeHash: 'secret-hash', name: 'safe' },
  });
  assert.deepEqual(cleaned, { id: 1, nested: { name: 'safe' } });
});

test('private-field stripping preserves Node streams used for HTML responses', () => {
  const stream = Readable.from(['<html></html>']);
  assert.equal(stripPrivateFields(stream), stream);
});

test('OTP place routes are rate limited after ten requests', async () => {
  const middleware = rateLimit();
  let lastStatus: number | undefined;

  for (let index = 0; index < 11; index += 1) {
    const ctx: {
      request: { url: string };
      ip: string;
      status?: number;
      body?: unknown;
    } = {
      request: { url: '/api/auth-flow/request-otp' },
      ip: '127.0.0.1',
    };
    await middleware(ctx, async () => {});
    lastStatus = ctx.status;
  }

  assert.equal(lastStatus, 429);
});

test('sign-in aliases are also rate limited', async () => {
  const middleware = rateLimit();
  let lastStatus: number | undefined;

  for (let index = 0; index < 11; index += 1) {
    const ctx: {
      request: { url: string };
      ip: string;
      status?: number;
      body?: unknown;
    } = {
      request: { url: '/api/auth-flow/sign-in/student' },
      ip: '127.0.0.2',
    };
    await middleware(ctx, async () => {});
    lastStatus = ctx.status;
  }

  assert.equal(lastStatus, 429);
});

test('public place detection is rate limited after ten requests', async () => {
  const middleware = rateLimit();
  let lastStatus: number | undefined;

  for (let index = 0; index < 11; index += 1) {
    const ctx: {
      request: { url: string };
      ip: string;
      status?: number;
      body?: unknown;
    } = {
      request: { url: '/api/places/detect?lat=0&lng=0' },
      ip: '127.0.0.3',
    };
    await middleware(ctx, async () => {});
    lastStatus = ctx.status;
  }

  assert.equal(lastStatus, 429);
});

