import assert from 'node:assert/strict';
import test from 'node:test';
import createStudentService from '../src/api/student/services/student.ts';
import {
  SENSITIVE_DATA_RETENTION_MS,
  sensitiveDataPurgeDue,
} from '../src/utils/student-retention.ts';

test('sensitive data becomes purgeable exactly 30 days after the earliest trigger', () => {
  const requestAt = new Date('2026-01-15T12:00:00.000Z');
  const withdrawnAt = new Date('2026-01-20T12:00:00.000Z');
  assert.equal(SENSITIVE_DATA_RETENTION_MS, 30 * 24 * 60 * 60 * 1000);
  assert.equal(
    sensitiveDataPurgeDue(
      { studentDataDeletionRequestedAt: requestAt, studentWithdrawnAt: withdrawnAt },
      new Date(requestAt.getTime() + SENSITIVE_DATA_RETENTION_MS - 1),
    ),
    false,
  );
  assert.equal(
    sensitiveDataPurgeDue(
      { studentDataDeletionRequestedAt: requestAt, studentWithdrawnAt: withdrawnAt },
      new Date(requestAt.getTime() + SENSITIVE_DATA_RETENTION_MS),
    ),
    true,
  );
  assert.equal(
    sensitiveDataPurgeDue(
      {
        studentDataDeletionRequestedAt: requestAt,
        studentSensitiveDataDeletedAt: new Date(),
      },
      new Date(requestAt.getTime() + SENSITIVE_DATA_RETENTION_MS),
    ),
    false,
  );
});

test('deletion requests require verified email and are idempotently audited', async () => {
  const student = {
    id: 4,
    studentDataDeletionRequestedAt: null as Date | null,
    studentSensitiveDataDeletedAt: null,
  };
  let auditCount = 0;
  let emailVerified = true;
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::student.student') {
          return {
            findOne: async () => student,
            update: async ({ data }: { data: Record<string, unknown> }) => {
              Object.assign(student, data);
            },
          };
        }
        if (uid === 'plugin::users-permissions.user') {
          return { findOne: async () => ({ emailVerified }) };
        }
        if (uid === 'api::face-template.face-template') {
          return { delete: async () => undefined };
        }
        if (uid === 'api::audit-log.audit-log') {
          return {
            create: async () => {
              auditCount += 1;
            },
          };
        }
        throw new Error(`Unexpected query: ${uid}`);
      },
      async transaction<T>(callback: () => Promise<T>) {
        return callback();
      },
    },
    plugin() {
      return { service: () => ({ remove: async () => undefined }) };
    },
  } as never;
  const service = createStudentService({ strapi });

  const first = await service.requestSensitiveDataDeletion(12);
  const retry = await service.requestSensitiveDataDeletion(12);
  assert.equal(first.ok, true);
  assert.deepEqual(retry, first);
  assert.equal(auditCount, 1);
  emailVerified = false;
  assert.deepEqual(await service.requestSensitiveDataDeletion(12), {
    ok: false,
    error: 'unverified',
  });
});

test('expired retention purges face template and unshared signature, then audits', async () => {
  const retentionStart = new Date('2026-01-01T00:00:00.000Z');
  const purgedAt = new Date(retentionStart.getTime() + SENSITIVE_DATA_RETENTION_MS);
  const student = {
    id: 5,
    documentId: 'student-5',
    studentDataDeletionRequestedAt: retentionStart,
    studentWithdrawnAt: null,
    studentSensitiveDataDeletedAt: null,
    studentUser: { id: 12 },
    studentFaceTemplate: { id: 31 },
    studentSignature: { id: 41 },
  };
  const studentUpdates: Record<string, unknown>[] = [];
  const userUpdates: Record<string, unknown>[] = [];
  const deletedTemplates: number[] = [];
  const removedFiles: number[] = [];
  const auditRows: Array<Record<string, unknown>> = [];
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::student.student') {
          return {
            findMany: async ({ where }: { where: Record<string, unknown> }) => {
              if ('studentSensitiveDataDeletedAt' in where) return [student];
              return [];
            },
            update: async ({ data }: { data: Record<string, unknown> }) => {
              studentUpdates.push(data);
            },
          };
        }
        if (uid === 'plugin::users-permissions.user') {
          return {
            findOne: async () => ({ id: 12, signatureReference: { id: 41 } }),
            findMany: async () => [],
            update: async ({ data }: { data: Record<string, unknown> }) => {
              userUpdates.push(data);
            },
          };
        }
        if (uid === 'api::face-template.face-template') {
          return {
            delete: async ({ where }: { where: { id: number } }) => {
              deletedTemplates.push(where.id);
            },
          };
        }
        if (uid === 'api::audit-log.audit-log') {
          return {
            create: async ({ data }: { data: Record<string, unknown> }) => {
              auditRows.push(data);
            },
          };
        }
        if (uid === 'plugin::upload.file') {
          return { findOne: async ({ where }: { where: { id: number } }) => ({ id: where.id }) };
        }
        throw new Error(`Unexpected query: ${uid}`);
      },
      async transaction<T>(callback: () => Promise<T>) {
        return callback();
      },
    },
    plugin() {
      return {
        service: () => ({
          remove: async (file: { id: number }) => {
            removedFiles.push(file.id);
          },
        }),
      };
    },
  } as never;
  const service = createStudentService({ strapi });

  assert.equal(await service.purgeDueSensitiveData(purgedAt), 1);
  assert.deepEqual(deletedTemplates, [31]);
  assert.deepEqual(removedFiles, [41]);
  assert.deepEqual(studentUpdates, [
    { studentSignature: null, studentSensitiveDataDeletedAt: purgedAt.toISOString() },
  ]);
  assert.deepEqual(userUpdates, [{ signature: null, signatureReference: null }]);
  assert.equal(auditRows.length, 1);
  assert.equal(auditRows[0].auditAction, 'student.sensitive-data.deleted');
  assert.equal(auditRows[0].auditNewValue && 'faceTemplateDeleted' in (auditRows[0].auditNewValue as object), true);
});
