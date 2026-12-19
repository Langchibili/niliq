import test from 'node:test';
import assert from 'node:assert/strict';
import { appendLecturerHistory, resolveStaffMemberId } from '../src/utils/course-lifecycle.ts';
import {
  applySharedAccountIdentity,
  bindingIdForUpdate,
  createBindingId,
  linkSharedStaffAccount,
  normalizeFullName,
  normalizePhoneNumber,
  normalizeStudentId,
  normalizeEmail,
  resolveUserRelationId,
  revokedTokenVersion,
} from '../src/utils/user-lifecycle.ts';

test('email is trimmed and normalized', () => {
  assert.equal(normalizeEmail('  Staff.User@Example.COM '), 'staff.user@example.com');
});

test('account identity fields are normalized', () => {
  assert.equal(normalizeFullName('  Ada   Lovelace  '), 'Ada Lovelace');
  assert.equal(normalizeStudentId(' 2024 0001 '), '20240001');
  assert.equal(normalizePhoneNumber(' +27 (12) 345-6789 '), '+27123456789');
});

test('binding id has the required format', () => {
  assert.equal(createBindingId(3, 12, '20240001'), '3-12-20240001');
  assert.equal(createBindingId(3, undefined, '20240001'), undefined);
});

test('binding id recalculates from existing values when an update is partial', () => {
  const existing = {
    university: { id: 3 },
    branch: { id: 12 },
    studentId: '20240001',
  };
  assert.equal(bindingIdForUpdate(existing, { branch: { id: 4 } }), '3-4-20240001');
  assert.equal(bindingIdForUpdate(existing, { branch: null }), undefined);
});

test('binding relations can be resolved from Strapi document identifiers', async () => {
  const strapi = {
    db: {
      query: (uid: string) => ({
        findOne: async ({ where }: { where: Record<string, unknown> }) => {
          assert.equal(uid, 'api::university.university');
          assert.deepEqual(where, { documentId: 'university-1' });
          return { id: 3 };
        },
      }),
    },
  } as never;
  assert.equal(
    await resolveUserRelationId(strapi, 'api::university.university', {
      connect: [{ documentId: 'university-1' }],
    }),
    3,
  );
});

test('token revoke increments the version', () => {
  assert.equal(revokedTokenVersion(undefined), 1);
  assert.equal(revokedTokenVersion(4), 5);
});

test('shared lecturer and queue-admin identity resolves one staff account', () => {
  const data: Record<string, unknown> = {
    email: 'lecturer@example.com',
    accountType: 'queueAdmin',
  };
  applySharedAccountIdentity(data, {
    staffMemberId: 9,
    userId: 21,
    isLecturer: true,
    isQueueAdmin: true,
    isAppAdmin: false,
    fullName: 'Lecturer Queue Admin',
  });
  assert.equal(data.accountType, 'lecturer');
  assert.equal(data.fullName, 'Lecturer Queue Admin');
});

test('shared staff account is linked to a newly created user once', async () => {
  let updatePayload: unknown;
  let linkedUserId: number | undefined;
  const strapi = {
    db: {
      query: (uid: string) => ({
        findOne: async () => {
          assert.equal(uid, 'api::staff-member.staff-member');
          return { id: 9, staffMemberUser: linkedUserId ? { id: linkedUserId } : null };
        },
        update: async ({ data }: { data: unknown }) => {
          assert.equal(uid, 'api::staff-member.staff-member');
          updatePayload = data;
          linkedUserId = (data as { staffMemberUser: number }).staffMemberUser;
          return { id: 9 };
        },
      }),
    },
  } as never;

  assert.equal(
    await linkSharedStaffAccount(strapi, ' Lecturer@Example.COM ', 21),
    'linked',
  );
  assert.deepEqual(updatePayload, { staffMemberUser: 21 });
  assert.equal(
    await linkSharedStaffAccount(strapi, 'lecturer@example.com', 21),
    'already-linked',
  );
});

test('course lecturer history appends a transition without rewriting past lecture records', () => {
  const previous = [{ fromStaffMemberId: 2, toStaffMemberId: 3, changedAt: '2026-01-01T00:00:00.000Z' }];
  const history = appendLecturerHistory(previous, 3, 4, '2026-02-01T00:00:00.000Z');

  assert.deepEqual(history, [
    ...previous,
    { fromStaffMemberId: 3, toStaffMemberId: 4, changedAt: '2026-02-01T00:00:00.000Z' },
  ]);
});

test('course lecturer relation accepts Strapi document identifiers', async () => {
  const strapi = {
    db: {
      query: (uid: string) => ({
        findOne: async ({ where }: { where: Record<string, unknown> }) => {
          assert.equal(uid, 'api::staff-member.staff-member');
          assert.deepEqual(where, { documentId: 'staff-2' });
          return { id: 2 };
        },
      }),
    },
  } as never;

  assert.equal(
    await resolveStaffMemberId(strapi, { connect: [{ documentId: 'staff-2' }] }),
    2,
  );
  assert.equal(await resolveStaffMemberId(strapi, { connect: [{ id: 4 }] }), 4);
});
