import test from 'node:test';
import assert from 'node:assert/strict';
import { appendLecturerHistory, resolveStaffMemberId } from '../src/utils/course-lifecycle.ts';
import {
  bindingIdForUpdate,
  createBindingId,
  normalizeEmail,
  resolveUserRelationId,
  revokedTokenVersion,
} from '../src/utils/user-lifecycle.ts';

test('email is trimmed and normalized', () => {
  assert.equal(normalizeEmail('  Staff.User@Example.COM '), 'staff.user@example.com');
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
