import assert from 'node:assert/strict';
import test from 'node:test';
import {
  completeEnrollmentEmailVerification,
  finalizeEnrollment,
  saveEnrollmentDraft,
} from '../src/api/enrollment/services/enrollment.ts';
import { createEnrollmentAuthStrategy } from '../src/utils/enrollment-auth.ts';
import {
  hashEnrollmentCredential,
  issueEnrollmentCredential,
} from '../src/utils/enrollment-credential.ts';

test('enrollment credentials are opaque, stored as hashes, and expire after 24 hours', () => {
  const issued = issueEnrollmentCredential(new Date('2026-12-06T12:00:00.000Z'));

  assert.match(issued.token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(issued.hash, hashEnrollmentCredential(issued.token));
  assert.notEqual(issued.hash, issued.token);
  assert.equal(issued.expiresAt.toISOString(), '2026-12-07T12:00:00.000Z');
});

test('enrollment auth accepts only a valid, unexpired credential and exposes its pending principal', async () => {
  const token = 'A'.repeat(43);
  const expiresAt = new Date(Date.now() + 60_000);
  let where: Record<string, unknown> | undefined;
  let pending: Record<string, unknown> | null = null;
  const strapi = {
    db: {
      query(uid: string) {
        assert.equal(uid, 'api::pending-enrollment.pending-enrollment');
        return {
          findOne: async (query: { where: Record<string, unknown> }) => {
            where = query.where;
            return pending;
          },
        };
      },
    },
  } as never;
  const strategy = createEnrollmentAuthStrategy(strapi);
  const unauthenticated = await strategy.authenticate({ request: { header: {} }, state: {} });
  assert.equal(unauthenticated.authenticated, false);

  const expiredContext = {
    request: { header: { authorization: `Bearer ${token}` } },
    state: {},
  };
  const expired = await strategy.authenticate(expiredContext);
  assert.equal(expired.authenticated, false);
  assert.ok(
    ((where?.pendingEnrollmentExpiresAt as { $gt?: unknown }).$gt as Date).getTime() <=
      Date.now(),
  );

  pending = {
    id: 8,
    documentId: 'pending-doc',
    pendingEnrollmentStudentId: '20240001',
    pendingEnrollmentEmail: 'student@example.test',
    pendingEnrollmentPhone: '+260971234567',
    pendingEnrollmentPhoneVerifiedAt: null,
    pendingEnrollmentExpiresAt: expiresAt,
    pendingEnrollmentData: { fullName: 'Ada Student' },
  };
  const context = { request: { header: { authorization: `Bearer ${token}` } }, state: {} };
  const result = await strategy.authenticate(context);

  assert.equal(result.authenticated, true);
  assert.equal(
    where?.pendingEnrollmentCredentialHash,
    hashEnrollmentCredential(token),
  );
  assert.ok((where?.pendingEnrollmentExpiresAt as { $gt: Date }).$gt instanceof Date);
  assert.deepEqual((context.state as Record<string, unknown>).enrollment, {
    id: 8,
    documentId: 'pending-doc',
    studentId: '20240001',
    email: 'student@example.test',
    phone: '+260971234567',
    phoneVerifiedAt: null,
    expiresAt,
    data: { fullName: 'Ada Student' },
  });
});

test('email OTP verification creates a pending record and persists no bearer token', async () => {
  let pendingData: Record<string, unknown> | undefined;
  let auditData: Record<string, unknown> | undefined;
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::pending-enrollment.pending-enrollment') {
          return {
            findMany: async () => [],
            create: async ({ data }: { data: Record<string, unknown> }) => {
              pendingData = data;
              return { id: 12, ...data };
            },
          };
        }
        if (uid === 'api::otp-code.otp-code') {
          return { update: async () => {} };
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

  const result = await completeEnrollmentEmailVerification(strapi, {
    otpId: 4,
    studentId: '20240001',
    email: 'student@example.test',
    verifiedAt: new Date('2026-12-06T12:00:00.000Z'),
  });

  assert.match(result.token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(pendingData?.pendingEnrollmentCredentialHash, hashEnrollmentCredential(result.token));
  assert.notEqual(pendingData?.pendingEnrollmentCredentialHash, result.token);
  assert.equal(result.enrollment.studentId, '20240001');
  assert.equal(result.enrollment.email, 'student@example.test');
  assert.equal(auditData?.auditAction, 'student.enrollment.otp-verified');
  assert.equal('email' in (auditData ?? {}), false);
  assert.equal('studentId' in (auditData ?? {}), false);
});

test('draft saving merges supported fields and rejects client-controlled identity or biometric fields', async () => {
  let persisted: Record<string, unknown> | undefined;
  const strapi = {
    db: {
      query(uid: string) {
        assert.equal(uid, 'api::pending-enrollment.pending-enrollment');
        return {
          findOne: async () => ({
            id: 12,
            pendingEnrollmentStudentId: '20240001',
            pendingEnrollmentEmail: 'student@example.test',
            pendingEnrollmentPhone: '+260971234567',
            pendingEnrollmentData: { fullName: 'Ada' },
            pendingEnrollmentExpiresAt: new Date('2026-12-07T12:00:00.000Z'),
          }),
          update: async ({ data }: { data: Record<string, unknown> }) => {
            persisted = data;
          },
        };
      },
    },
  } as never;

  const state = await saveEnrollmentDraft(strapi, 12, { branchDocumentId: 'branch-doc' });
  assert.deepEqual(persisted?.pendingEnrollmentData, {
    fullName: 'Ada',
    branchDocumentId: 'branch-doc',
  });
  assert.equal(state.studentId, '20240001');
  await assert.rejects(
    saveEnrollmentDraft(strapi, 12, { studentId: 'attacker-id' }),
    /unsupported fields/,
  );
  await assert.rejects(
    saveEnrollmentDraft(strapi, 12, { faceVector: [0.1] }),
    /unsupported fields/,
  );
});

test('finalization fails before writes if the encryption key is missing', async () => {
  const previousKey = process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
  delete process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
  let transactionCount = 0;
  const strapi = {
    db: {
      query(uid: string) {
        assert.equal(uid, 'api::pending-enrollment.pending-enrollment');
        return {
          findOne: async () => ({
            id: 12,
            pendingEnrollmentPhoneVerifiedAt: new Date(),
            pendingEnrollmentEmail: 'student@example.test',
            pendingEnrollmentStudentId: '20240001',
            pendingEnrollmentData: {
              fullName: 'Ada Student',
              universityDocumentId: 'university-doc',
              branchDocumentId: 'branch-doc',
              programDocumentId: 'program-doc',
              signatureFileId: 2,
            },
          }),
        };
      },
      transaction: async <T>(callback: () => Promise<T>) => {
        transactionCount += 1;
        return callback();
      },
    },
  } as never;

  try {
    await assert.rejects(
      finalizeEnrollment(strapi, {
        pendingId: 12,
        faceVector: [0.1, 0.2],
        faceModel: 'MobileFaceNet',
      }),
      /FACE_TEMPLATE_ENCRYPTION_KEY must be configured/,
    );
    assert.equal(transactionCount, 0);
  } finally {
    if (previousKey === undefined) delete process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
    else process.env.FACE_TEMPLATE_ENCRYPTION_KEY = previousKey;
  }
});

test('finalization rejects a student ID already used by another student at the same university', async () => {
  const previousKey = process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
  process.env.FACE_TEMPLATE_ENCRYPTION_KEY = Buffer.alloc(32, 4).toString('base64');
  let transactionCount = 0;
  const pending = {
    id: 12,
    pendingEnrollmentPhoneVerifiedAt: new Date(),
    pendingEnrollmentEmail: 'student@example.test',
    pendingEnrollmentStudentId: '20240001',
    pendingEnrollmentData: {
      fullName: 'Ada Student',
      universityDocumentId: 'university-doc',
      branchDocumentId: 'branch-doc',
      programDocumentId: 'program-doc',
      signatureFileId: 7,
    },
  };
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::pending-enrollment.pending-enrollment') {
          return { findOne: async () => pending };
        }
        if (uid === 'api::university.university') {
          return { findOne: async () => ({ id: 1 }) };
        }
        if (uid === 'api::branch.branch') {
          return { findOne: async () => ({ id: 2, branchUniversity: { id: 1 } }) };
        }
        if (uid === 'api::program.program') {
          return { findOne: async () => ({ id: 3, programUniversity: { id: 1 } }) };
        }
        if (uid === 'plugin::upload.file') {
          return { findOne: async () => ({ id: 7, mime: 'image/png' }) };
        }
        if (uid === 'plugin::users-permissions.role') {
          return { findOne: async () => ({ id: 6 }) };
        }
        if (uid === 'plugin::users-permissions.user') {
          return { findOne: async () => null };
        }
        if (uid === 'api::student.student') {
          return {
            findOne: async () => ({ id: 19 }),
          };
        }
        throw new Error(`Unexpected query: ${uid}`);
      },
      transaction: async <T>(callback: () => Promise<T>) => {
        transactionCount += 1;
        return callback();
      },
    },
  } as never;

  try {
    await assert.rejects(
      finalizeEnrollment(strapi, {
        pendingId: 12,
        faceVector: [0.1],
        faceModel: 'MobileFaceNet',
      }),
      /Student ID is already enrolled/,
    );
    assert.equal(transactionCount, 0);
  } finally {
    if (previousKey === undefined) delete process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
    else process.env.FACE_TEMPLATE_ENCRYPTION_KEY = previousKey;
  }
});

test('finalization uses one transaction and rolls back user and student writes on template failure', async () => {
  const previousKey = process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
  process.env.FACE_TEMPLATE_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString('base64');
  const writes: string[] = [];
  const pending = {
    id: 12,
    pendingEnrollmentPhone: '+260971234567',
    pendingEnrollmentPhoneVerifiedAt: new Date(),
    pendingEnrollmentEmail: 'student@example.test',
    pendingEnrollmentStudentId: '20240001',
    pendingEnrollmentData: {
      fullName: 'Ada Student',
      universityDocumentId: 'university-doc',
      branchDocumentId: 'branch-doc',
      programDocumentId: 'program-doc',
      courseDocumentIds: [],
      signatureFileId: 7,
    },
  };
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::pending-enrollment.pending-enrollment') {
          return {
            findOne: async () => pending,
            delete: async () => writes.push('pending-delete'),
          };
        }
        if (uid === 'api::university.university') {
          return { findOne: async () => ({ id: 1 }) };
        }
        if (uid === 'api::branch.branch') {
          return { findOne: async () => ({ id: 2, branchUniversity: { id: 1 } }) };
        }
        if (uid === 'api::program.program') {
          return { findOne: async () => ({ id: 3, programUniversity: { id: 1 } }) };
        }
        if (uid === 'plugin::upload.file') {
          return { findOne: async () => ({ id: 7, mime: 'image/png' }) };
        }
        if (uid === 'plugin::users-permissions.role') {
          return { findOne: async () => ({ id: 6 }) };
        }
        if (uid === 'plugin::users-permissions.user') {
          return { findOne: async () => null };
        }
        if (uid === 'api::student.student') {
          return {
            findOne: async () => null,
            create: async () => {
              writes.push('student');
              return { id: 15, documentId: 'student-doc' };
            },
          };
        }
        if (uid === 'api::course.course') {
          return { findMany: async () => [] };
        }
        if (uid === 'api::face-template.face-template') {
          return {
            create: async () => {
              writes.push('face-template');
              throw new Error('forced template failure');
            },
          };
        }
        if (uid === 'api::audit-log.audit-log') {
          return { create: async () => writes.push('audit') };
        }
        throw new Error(`Unexpected query: ${uid}`);
      },
      transaction: async <T>(callback: () => Promise<T>) => {
        const before = [...writes];
        try {
          return await callback();
        } catch (error) {
          writes.splice(0, writes.length, ...before);
          throw error;
        }
      },
    },
    plugin(name: string) {
      assert.equal(name, 'users-permissions');
      return {
        service(serviceName: string) {
          assert.equal(serviceName, 'user');
          return {
            add: async () => {
              writes.push('user');
              return { id: 11 };
            },
          };
        },
      };
    },
  } as never;

  try {
    await assert.rejects(
      finalizeEnrollment(strapi, {
        pendingId: 12,
        faceVector: [0.1, 0.2],
        faceModel: 'MobileFaceNet',
      }),
      /forced template failure/,
    );
    assert.deepEqual(writes, []);
  } finally {
    if (previousKey === undefined) delete process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
    else process.env.FACE_TEMPLATE_ENCRYPTION_KEY = previousKey;
  }
});

test('successful enrollment completion writes a minimal audit row inside the finalization transaction', async () => {
  const previousKey = process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
  process.env.FACE_TEMPLATE_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
  const writes: string[] = [];
  let auditData: Record<string, unknown> | undefined;
  const pending = {
    id: 12,
    pendingEnrollmentPhone: '+260971234567',
    pendingEnrollmentPhoneVerifiedAt: new Date(),
    pendingEnrollmentEmail: 'student@example.test',
    pendingEnrollmentStudentId: '20240001',
    pendingEnrollmentData: {
      fullName: 'Ada Student',
      universityDocumentId: 'university-doc',
      branchDocumentId: 'branch-doc',
      programDocumentId: 'program-doc',
      courseDocumentIds: [],
      signatureFileId: 7,
    },
  };
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::pending-enrollment.pending-enrollment') {
          return {
            findOne: async () => pending,
            delete: async () => {
              writes.push('pending-delete');
            },
          };
        }
        if (uid === 'api::university.university') {
          return { findOne: async () => ({ id: 1 }) };
        }
        if (uid === 'api::branch.branch') {
          return { findOne: async () => ({ id: 2, branchUniversity: { id: 1 } }) };
        }
        if (uid === 'api::program.program') {
          return { findOne: async () => ({ id: 3, programUniversity: { id: 1 } }) };
        }
        if (uid === 'plugin::upload.file') {
          return { findOne: async () => ({ id: 7, mime: 'image/png' }) };
        }
        if (uid === 'plugin::users-permissions.role') {
          return { findOne: async () => ({ id: 6 }) };
        }
        if (uid === 'plugin::users-permissions.user') {
          return { findOne: async () => null };
        }
        if (uid === 'api::student.student') {
          return {
            findOne: async () => null,
            create: async () => {
              writes.push('student');
              return { id: 15, documentId: 'student-doc' };
            },
          };
        }
        if (uid === 'api::course.course') return { findMany: async () => [] };
        if (uid === 'api::face-template.face-template') {
          return {
            create: async () => {
              writes.push('face-template');
              return { id: 31 };
            },
          };
        }
        if (uid === 'api::audit-log.audit-log') {
          return {
            create: async ({ data }: { data: Record<string, unknown> }) => {
              writes.push('audit');
              auditData = data;
            },
          };
        }
        throw new Error(`Unexpected query: ${uid}`);
      },
      transaction: async <T>(callback: () => Promise<T>) => callback(),
    },
    plugin() {
      return {
        service() {
          return {
            add: async () => {
              writes.push('user');
              return { id: 11 };
            },
          };
        },
      };
    },
  } as never;

  try {
    const result = await finalizeEnrollment(strapi, {
      pendingId: 12,
      faceVector: [0.1, 0.2],
      faceModel: 'MobileFaceNet',
    });

    assert.deepEqual(result, { documentId: 'student-doc' });
    assert.deepEqual(writes, ['user', 'student', 'face-template', 'audit', 'pending-delete']);
    assert.deepEqual(auditData, {
      auditAction: 'student.enrollment.completed',
      auditScope: 'student',
      auditScopeId: 15,
      auditActor: 11,
      auditOldValue: { enrollmentState: 'pending' },
      auditNewValue: {
        enrollmentState: 'complete',
        phoneVerified: true,
        faceTemplateStored: true,
      },
    });
  } finally {
    if (previousKey === undefined) delete process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
    else process.env.FACE_TEMPLATE_ENCRYPTION_KEY = previousKey;
  }
});
