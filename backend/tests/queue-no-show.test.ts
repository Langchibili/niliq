import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveQueueNoShowWait } from '../src/utils/queue-no-show.ts';

test('queue no-show wait defaults to half a minute for a campus queue', async () => {
  const strapi = {} as never;
  assert.equal(await resolveQueueNoShowWait(strapi), 0.5);
});

test('queue no-show wait uses the most specific branch override', async () => {
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::branch.branch') {
          return {
            findOne: async () => ({
              branchUniversity: {
                id: 8,
                universityCountry: { id: 2 },
              },
            }),
          };
        }
        assert.equal(uid, 'api::admn-setting.admn-setting');
        return {
          findMany: async (params: Record<string, unknown>) => {
            assert.deepEqual(params.populate, {
              admnSettingCountry: { select: ['id'] },
              admnSettingUniversity: { select: ['id'] },
              admnSettingBranch: { select: ['id'] },
            });
            return [
              {
                admnSettingScope: 'platform',
                admnSettingKey: 'queueNoShowWaitMinutes',
                admnSettingValue: 0.5,
              },
              {
                admnSettingScope: 'university',
                admnSettingKey: 'queueNoShowWaitMinutes',
                admnSettingValue: 4,
                admnSettingUniversity: { id: 8 },
              },
              {
                admnSettingScope: 'branch',
                admnSettingKey: 'queueNoShowWaitMinutes',
                admnSettingValue: 1.25,
                admnSettingBranch: { id: 11 },
              },
            ];
          },
        };
      },
    },
  } as never;

  assert.equal(await resolveQueueNoShowWait(strapi, 11), 1.25);
});

test('a zero branch wait remains an explicit override', async () => {
  const strapi = {
    db: {
      query(uid: string) {
        if (uid === 'api::branch.branch') {
          return {
            findOne: async () => ({
              branchUniversity: { id: 8, universityCountry: { id: 2 } },
            }),
          };
        }
        return {
          findMany: async () => [
            {
              admnSettingScope: 'platform',
              admnSettingKey: 'queueNoShowWaitMinutes',
              admnSettingValue: 0.5,
            },
            {
              admnSettingScope: 'branch',
              admnSettingKey: 'queueNoShowWaitMinutes',
              admnSettingValue: 0,
              admnSettingBranch: { id: 11 },
            },
          ],
        };
      },
    },
  } as never;

  assert.equal(await resolveQueueNoShowWait(strapi, 11), 0);
});
