import assert from 'node:assert/strict';
import test from 'node:test';
import courseController from '../src/api/course/controllers/course.ts';

function makeController(isAppAdmin: boolean) {
  const controller = courseController({
    strapi: {
      db: {
        query(uid: string) {
          assert.equal(uid, 'api::staff-member.staff-member');
          return {
            findOne: async () => ({
              id: 8,
              staffMemberIsAppAdmin: isAppAdmin,
              staffMemberIsLecturer: true,
            }),
          };
        },
      },
    },
  } as never);
  return { controller };
}

test('lecturer receives 403 when attempting to edit a course', async () => {
  const { controller } = makeController(false);
  let superUpdateReached = false;
  const context = {
    state: { user: { id: 7, accountType: 'lecturer' } },
    forbidden: (message: string) => ({ status: 403, message }),
    request: {
      get body() {
        superUpdateReached = true;
        return { data: { courseTitle: 'Changed' } };
      },
    },
  };

  assert.deepEqual(await controller.update(context), {
    status: 403,
    message: 'Only an app admin can edit a course',
  });
  assert.equal(superUpdateReached, false);
});

test('app admin can proceed to update a course', async () => {
  const { controller } = makeController(true);
  let superUpdateReached = false;
  const context = {
    state: { user: { id: 7, accountType: 'appAdmin' } },
    request: {
      get body() {
        superUpdateReached = true;
        return { data: { courseTitle: 'Changed' } };
      },
    },
  };

  assert.deepEqual(await controller.update(context), {
    data: { courseTitle: 'Changed' },
  });
  assert.equal(superUpdateReached, true);
});
