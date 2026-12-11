import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateOtp,
  hashOtp,
  verifyOtpHash,
  otpExpiry,
  prepareOtpForStorage,
  canAttemptOtp,
  nextOtpAttemptCount,
} from '../src/utils/otp.ts';
import {
  isUserEligibleForSignIn,
  normalizeOtpIdentifier,
  otpChannelForPurpose,
} from '../src/utils/auth-flow.ts';
import messaging from '../src/services/messaging.ts';
import createAuthFlowService from '../src/api/auth-flow/services/auth-flow.ts';
import createAuthFlowController from '../src/api/auth-flow/controllers/auth-flow.ts';

test('OTP is six digits', () => {
  for (let index = 0; index < 100; index += 1) {
    assert.match(generateOtp(), /^\d{6}$/);
  }
});

test('stored OTP hash verifies only the matching code', () => {
  const hash = hashOtp('123456');
  assert.equal(verifyOtpHash('123456', hash), true);
  assert.equal(verifyOtpHash('654321', hash), false);
  assert.notEqual(hash, '123456');
});

test('OTP lifecycle hashes and removes the transient plain code before persistence', async () => {
  const data: Record<string, unknown> = {
    otpCodeChannel: 'email',
    otpCodePurpose: 'student_login',
    otpCodeTarget: 'user@example.com',
    otpCodePlain: '012345',
  };

  prepareOtpForStorage(data, Date.parse('2026-12-04T12:00:00.000Z'));

  assert.equal('otpCodePlain' in data, false);
  assert.equal(typeof data.otpCodeHash, 'string');
  assert.equal(verifyOtpHash('012345', data.otpCodeHash as string), true);
  assert.equal(data.otpCodeAttempts, 0);
  assert.equal(
    (data.otpCodeExpiresAt as Date).toISOString(),
    '2026-12-04T12:10:00.000Z',
  );
});

test('OTP expiry is ten minutes', () => {
  const now = Date.parse('2026-12-04T12:00:00.000Z');
  const expiry = otpExpiry(now);
  assert.equal(expiry.toISOString(), '2026-12-04T12:10:00.000Z');
});

test('three wrong attempts lock the OTP and expired codes cannot be attempted', () => {
  const now = Date.parse('2026-12-04T12:00:00.000Z');
  const expiresAt = otpExpiry(now);
  let attempts = 0;
  for (let index = 0; index < 3; index += 1) {
    assert.equal(canAttemptOtp(expiresAt, attempts, now), true);
    attempts = nextOtpAttemptCount(attempts);
  }
  assert.equal(canAttemptOtp(expiresAt, attempts, now), false);
  assert.equal(canAttemptOtp(expiresAt, 0, expiresAt.getTime()), false);
});

test('OTP identifiers and channels are normalized by purpose', () => {
  assert.equal(normalizeOtpIdentifier('email', '  User@Example.COM '), 'user@example.com');
  assert.equal(normalizeOtpIdentifier('sms', ' +1 555 0100 '), '+1 555 0100');
  assert.equal(otpChannelForPurpose('peer_login'), 'sms');
  assert.equal(otpChannelForPurpose('staff_login'), 'email');
});

test('student sign-in requires the matching student ID', () => {
  const user = { accountType: 'student', studentId: '20240001', status: 'active' };
  assert.equal(
    isUserEligibleForSignIn({
      user,
      purpose: 'student_login',
      studentId: '20240001',
      roles: ['student'],
    }),
    true,
  );
  assert.equal(
    isUserEligibleForSignIn({
      user,
      purpose: 'student_login',
      studentId: '20240002',
      roles: ['student'],
    }),
    false,
  );
});

test('one staff identity can sign in as queue admin only with its stored role and full name', () => {
  const user = { accountType: 'lecturer', status: 'active' };
  const staff = {
    staffMemberIsLecturer: true,
    staffMemberIsQueueAdmin: true,
    staffMemberFullName: 'Ada Lovelace',
  };
  assert.equal(
    isUserEligibleForSignIn({
      user,
      staff,
      purpose: 'staff_login',
      roles: ['queueAdmin'],
      fullName: ' ada lovelace ',
    }),
    true,
  );
  assert.equal(
    isUserEligibleForSignIn({
      user,
      staff,
      purpose: 'staff_login',
      roles: ['queueAdmin'],
      fullName: 'Grace Hopper',
    }),
    false,
  );
  assert.equal(
    isUserEligibleForSignIn({
      user: { accountType: 'queueAdmin', status: 'active' },
      purpose: 'staff_login',
      roles: ['queueAdmin'],
      fullName: 'Ada Lovelace',
    }),
    false,
  );
});

test('a repeated OTP request replaces the active code before creating the next one', async () => {
  const previousEnvironment = process.env.NODE_ENV;
  const originalSend = messaging.send;
  process.env.NODE_ENV = 'development';
  messaging.send = async () => {};
  const operations: string[] = [];
  const createdOtpData: Array<Record<string, unknown>> = [];
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'plugin::users-permissions.user') {
          return {
            findOne: async () => ({
              id: 8,
              accountType: 'student',
              studentId: '20240001',
              status: 'active',
            }),
          };
        }
        assert.equal(uid, 'api::otp-code.otp-code');
        return {
          deleteMany: async () => {
            operations.push('delete');
          },
          create: async ({ data }: { data: Record<string, unknown> }) => {
            operations.push('create');
            createdOtpData.push(data);
          },
        };
      },
    },
  } as never;

  try {
    const authFlow = createAuthFlowService({ strapi });
    await authFlow.requestOtp('email', 'student_login', ' User@Example.com ', '20240001');
    await authFlow.requestOtp('email', 'student_login', 'user@example.com', '20240001');

    assert.deepEqual(operations, ['delete', 'create', 'delete', 'create']);
    assert.equal(createdOtpData.length, 2);
    assert.ok(createdOtpData.every((data) => data.otpCodeTarget === 'user@example.com'));
    assert.ok(createdOtpData.every((data) => /^\d{6}$/.test(String(data.otpCodePlain))));
  } finally {
    messaging.send = originalSend;
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
  }
});

test('successful sign-in issues a token with a 365-day lifetime and current token version', async () => {
  const tokenVersion = 4;
  let issuedPayload: Record<string, unknown> | undefined;
  let issuedOptions: Record<string, unknown> | undefined;
  const strapi = {
    db: {
      query(uid: string) {
        assert.equal(uid, 'api::otp-code.otp-code');
        return {
          findOne: async () => ({
            id: 3,
            otpCodeHash: hashOtp('012345'),
            otpCodeExpiresAt: new Date(Date.now() + 60_000),
            otpCodeAttempts: 0,
          }),
          update: async () => {},
        };
      },
    },
    service(uid: string) {
      assert.equal(uid, 'api::auth-flow.auth-flow');
      return {
        findSignInUser: async () => ({
          id: 11,
          email: 'user@example.com',
          accountType: 'student',
          tokenVersion,
          status: 'active',
        }),
      };
    },
    plugin(name: string) {
      assert.equal(name, 'users-permissions');
      return {
        service(serviceName: string) {
          assert.equal(serviceName, 'jwt');
          return {
            issue(payload: Record<string, unknown>, options: Record<string, unknown>) {
              issuedPayload = payload;
              issuedOptions = options;
              return 'test-jwt';
            },
          };
        },
      };
    },
  } as never;
  const ctx = {
    request: { body: { purpose: 'student_login', identifier: 'user@example.com', code: '012345' } },
    params: {},
    state: {},
    badRequest: (message: string) => ({ status: 400, message }),
    unauthorized: (message: string) => ({ status: 401, message }),
  };

  const response = await createAuthFlowController({ strapi }).verifyOtp(ctx);

  assert.deepEqual(issuedPayload, { id: 11, tokenVersion });
  assert.deepEqual(issuedOptions, { expiresIn: '365d' });
  assert.deepEqual(response, {
    data: {
      jwt: 'test-jwt',
      user: {
        id: 11,
        email: 'user@example.com',
        username: undefined,
        accountType: 'student',
        fullName: undefined,
        studentId: undefined,
      },
    },
  });
});

test('enrollment email OTP creates a resumable pending state and audits without the identifier or code', async () => {
  let auditData: Record<string, unknown> | undefined;
  let consumedAt: Date | undefined;
  let pendingData: Record<string, unknown> | undefined;
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::pending-enrollment.pending-enrollment') {
          return {
            findMany: async () => [],
            create: async ({ data }: { data: Record<string, unknown> }) => {
              pendingData = data;
              return { id: 21, ...data };
            },
          };
        }
        if (uid === 'api::otp-code.otp-code') {
          return {
            findOne: async () => ({
              id: 8,
              otpCodeHash: hashOtp('012345'),
              otpCodeExpiresAt: new Date(Date.now() + 60_000),
              otpCodeAttempts: 0,
            }),
            update: async ({ data }: { data: { otpCodeConsumedAt: Date } }) => {
              consumedAt = data.otpCodeConsumedAt;
            },
          };
        }
        assert.equal(uid, 'api::audit-log.audit-log');
        return {
          create: async ({ data }: { data: Record<string, unknown> }) => {
            auditData = data;
          },
        };
      },
      transaction: async <T>(callback: () => Promise<T>) => callback(),
    },
  } as never;
  const response = await createAuthFlowController({ strapi }).verifyOtp({
    request: {
      body: {
        purpose: 'enrollment',
        identifier: 'student@example.com',
        code: '012345',
        studentId: '20240001',
      },
    },
    params: {},
    state: {},
    badRequest: (message: string) => ({ status: 400, message }),
    unauthorized: (message: string) => ({ status: 401, message }),
  });

  const responseData = (response as { data: Record<string, unknown> }).data;
  assert.match(String(responseData.token), /^[A-Za-z0-9_-]{43}$/);
  assert.equal((responseData.enrollment as { studentId: string }).studentId, '20240001');
  assert.equal(pendingData?.pendingEnrollmentStudentId, '20240001');
  assert.ok(pendingData?.pendingEnrollmentCredentialHash);
  assert.equal(pendingData?.pendingEnrollmentCredentialHash === responseData.token, false);
  assert.ok(consumedAt instanceof Date);
  assert.equal(auditData?.auditAction, 'student.enrollment.otp-verified');
  assert.equal(auditData?.auditScope, 'enrollment');
  const auditNewValue = auditData?.auditNewValue as Record<string, unknown>;
  assert.equal(auditNewValue.otpVerified, true);
  assert.equal(typeof auditNewValue.verifiedAt, 'string');
  assert.equal('identifier' in (auditData ?? {}), false);
  assert.equal('code' in (auditData ?? {}), false);
});

test('enrollment phone OTP routes reject callers without the pending-enrollment credential', async () => {
  let databaseQueries = 0;
  const strapi = {
    db: {
      query() {
        databaseQueries += 1;
        throw new Error('OTP should not be queried before enrollment authentication');
      },
    },
  } as never;
  const controller = createAuthFlowController({ strapi });
  const unauthorized = (message: string) => ({ status: 401, message });

  const request = await controller.requestOtp({
    request: {
      body: {
        purpose: 'enrollment_phone',
        identifier: '+260971234567',
      },
    },
    params: {},
    state: {},
    badRequest: (message: string) => ({ status: 400, message }),
    unauthorized,
  });
  const verification = await controller.verifyOtp({
    request: {
      body: {
        purpose: 'enrollment_phone',
        identifier: '+260971234567',
        code: '012345',
      },
    },
    params: {},
    state: {},
    badRequest: (message: string) => ({ status: 400, message }),
    unauthorized,
  });

  assert.equal((request as { status: number }).status, 401);
  assert.equal((verification as { status: number }).status, 401);
  assert.equal(databaseQueries, 0);
});

test('enrollment phone OTP verifies only the phone bound to its pending credential', async () => {
  const updates: Array<{ uid: string; data: Record<string, unknown> }> = [];
  const auditRows: Array<Record<string, unknown>> = [];
  const token = 'B'.repeat(43);
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::pending-enrollment.pending-enrollment') {
          return {
            findOne: async () => ({
              id: 21,
              pendingEnrollmentPhone: '+260971234567',
            }),
            update: async ({ data }: { data: Record<string, unknown> }) => {
              updates.push({ uid, data });
            },
          };
        }
        if (uid === 'api::otp-code.otp-code') {
          return {
            findOne: async () => ({
              id: 9,
              otpCodeHash: hashOtp('012345'),
              otpCodeExpiresAt: new Date(Date.now() + 60_000),
              otpCodeAttempts: 0,
            }),
            update: async ({ data }: { data: Record<string, unknown> }) => {
              updates.push({ uid, data });
            },
          };
        }
        assert.equal(uid, 'api::audit-log.audit-log');
        return {
          create: async ({ data }: { data: Record<string, unknown> }) => {
            auditRows.push(data);
          },
        };
      },
      transaction: async <T>(callback: () => Promise<T>) => callback(),
    },
  } as never;
  const response = await createAuthFlowController({ strapi }).verifyOtp({
    request: {
      header: { authorization: `Bearer ${token}` },
      body: {
        purpose: 'enrollment_phone',
        identifier: '+260971234567',
        code: '012345',
      },
    },
    params: {},
    state: {},
    badRequest: (message: string) => ({ status: 400, message }),
    unauthorized: (message: string) => ({ status: 401, message }),
  });

  assert.deepEqual(response, { data: { verified: true } });
  assert.equal(updates.length, 2);
  assert.ok(updates.some((update) => 'pendingEnrollmentPhoneVerifiedAt' in update.data));
  assert.ok(updates.some((update) => 'otpCodeConsumedAt' in update.data));
  assert.equal(auditRows[0].auditAction, 'student.enrollment.phone-verified');
  assert.equal('phone' in auditRows[0], false);
  assert.equal('identifier' in auditRows[0], false);
});

test('production messaging never reports delivery without a provider implementation', async () => {
  const previousEnvironment = process.env.NODE_ENV;
  const previousEmailSetting = process.env.EMAIL_PROVIDER_CONFIGURED;
  process.env.NODE_ENV = 'production';
  process.env.EMAIL_PROVIDER_CONFIGURED = 'true';
  try {
    assert.throws(
      () => messaging.assertAvailable('email'),
      /provider integration is not implemented/,
    );
    await assert.rejects(
      messaging.send({ channel: 'email', target: 'user@example.com', text: 'code' }),
      /provider integration is not implemented/,
    );
  } finally {
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
    if (previousEmailSetting === undefined) delete process.env.EMAIL_PROVIDER_CONFIGURED;
    else process.env.EMAIL_PROVIDER_CONFIGURED = previousEmailSetting;
  }
});
