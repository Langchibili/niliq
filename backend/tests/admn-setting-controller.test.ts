import assert from 'node:assert/strict';
import test from 'node:test';
import adminSettingController from '../src/api/admn-setting/controllers/admn-setting.ts';

function makeController(settingKey?: string) {
  const queries: Array<Record<string, unknown>> = [];
  const controller = adminSettingController({
    strapi: {
      db: {
        query(uid: string) {
          assert.equal(uid, 'api::admn-setting.admn-setting');
          return {
            findOne: async (query: Record<string, unknown>) => {
              queries.push(query);
              return settingKey ? { admnSettingKey: settingKey } : null;
            },
          };
        },
      },
    },
  });
  return { controller, queries };
}

function makeContext(data: Record<string, unknown>, documentId = 'setting-doc') {
  return {
    params: { documentId },
    request: { body: { data } },
    badRequest: (message: string) => ({ status: 400, message }),
  };
}

test('create accepts the 365-day maximum and rejects values above it', async () => {
  const { controller: validController } = makeController();
  const validContext = makeContext({
    admnSettingKey: 'attendanceSessionMaxDurationMinutes',
    admnSettingValue: 525600,
  });
  assert.deepEqual(await validController.create(validContext), {
    data: validContext.request.body.data,
  });

  const { controller } = makeController();
  assert.deepEqual(
    await controller.create(makeContext({
      admnSettingKey: 'attendanceSessionMaxDurationMinutes',
      admnSettingValue: 525601,
    })),
    {
      status: 400,
      message: 'attendanceSessionMaxDurationMinutes must be an integer between 1 and 525600',
    },
  );
});

test('update resolves the existing key before validating a partial value update', async () => {
  const { controller, queries } = makeController('attendanceSessionMaxDurationMinutes');
  const context = makeContext({ admnSettingValue: 525601 });

  assert.deepEqual(await controller.update(context), {
    status: 400,
    message: 'attendanceSessionMaxDurationMinutes must be an integer between 1 and 525600',
  });
  assert.deepEqual(queries, [{
    where: { documentId: 'setting-doc' },
    select: ['admnSettingKey'],
  }]);
});

test('update accepts null to inherit the parent scope', async () => {
  const { controller } = makeController('attendanceSessionMaxDurationMinutes');
  const context = makeContext({ admnSettingValue: null });

  assert.deepEqual(await controller.update(context), {
    data: { admnSettingValue: null, admnSettingKey: 'attendanceSessionMaxDurationMinutes' },
  });
});
