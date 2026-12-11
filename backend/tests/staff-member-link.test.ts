import assert from 'node:assert/strict';
import test from 'node:test';
import createStaffMemberController from '../src/api/staff-member/controllers/staff-member.ts';

function makeController(input: {
  user?: { id: number; documentId: string; email: string };
  existing?: { staffMemberEmail: string; staffMemberUser?: { id: number } | null };
} = {}) {
  const lookups: Array<{ uid: string; where: Record<string, unknown> }> = [];
  const strapi = {
    db: {
      query(uid: string) {
        return {
          findOne: async (options: { where: Record<string, unknown> }) => {
            lookups.push({ uid, where: options.where });
            if (uid === 'plugin::users-permissions.user') {
              return input.user?.email === options.where.email ? input.user : null;
            }
            if (uid === 'api::staff-member.staff-member') return input.existing ?? null;
            throw new Error(`Unexpected query: ${uid}`);
          },
        };
      },
    },
  };
  return {
    controller: createStaffMemberController({ strapi } as never),
    lookups,
  };
}

test('staff-member creation links the user whose normalized email matches', async () => {
  const { controller, lookups } = makeController({
    user: { id: 8, documentId: 'user-doc', email: 'lecturer@example.edu' },
  });
  const data: Record<string, unknown> = {
    staffMemberEmail: ' Lecturer@Example.edu ',
  };
  const ctx = { request: { body: { data } } };

  const result = await controller.create(ctx as never);

  assert.deepEqual(data.staffMemberUser, {
    connect: [{ documentId: 'user-doc' }],
  });
  assert.equal(data.staffMemberEmail, 'lecturer@example.edu');
  assert.equal(lookups[0]?.where.email, 'lecturer@example.edu');
  assert.deepEqual(result.data.staffMemberUser, {
    connect: [{ documentId: 'user-doc' }],
  });
});

test('staff-member update links an existing unlinked profile after matching user exists', async () => {
  const { controller } = makeController({
    user: { id: 8, documentId: 'user-doc', email: 'lecturer@example.edu' },
    existing: { staffMemberEmail: 'lecturer@example.edu', staffMemberUser: null },
  });
  const data: Record<string, unknown> = { staffMemberFullName: 'Lecturer Name' };
  const ctx = {
    params: { documentId: 'staff-doc' },
    request: { body: { data } },
  };

  await controller.update(ctx as never);

  assert.deepEqual(data.staffMemberUser, {
    connect: [{ documentId: 'user-doc' }],
  });
});

test('staff-member creation does not replace an explicitly selected user', async () => {
  const { controller, lookups } = makeController({
    user: { id: 8, documentId: 'matched-user', email: 'lecturer@example.edu' },
  });
  const selectedRelation = { connect: [{ documentId: 'other-user' }] };
  const data: Record<string, unknown> = {
    staffMemberEmail: 'lecturer@example.edu',
    staffMemberUser: selectedRelation,
  };
  const ctx = { request: { body: { data } } };

  await controller.create(ctx as never);

  assert.equal(lookups.length, 0);
  assert.equal(data.staffMemberUser, selectedRelation);
});
