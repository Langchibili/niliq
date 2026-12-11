import type { Core } from '@strapi/strapi';
import {
  SETTINGS_DEFAULTS,
  resolveSettingsRows,
  type EffectiveSetting,
  type SettingsRow,
} from './settings-resolver';

type BranchSettingsContext = {
  branchUniversity?: {
    id: number;
    universityCountry?: { id: number } | null;
  } | null;
};

export async function resolveQueueSettings(
  strapi: Core.Strapi,
  branchId?: number,
): Promise<Record<string, EffectiveSetting>> {
  if (branchId === undefined) return resolveSettingsRows([], {});

  const branch = (await strapi.db.query('api::branch.branch').findOne({
    where: { id: branchId },
    select: ['id'],
    populate: {
      branchUniversity: {
        select: ['id'],
        populate: { universityCountry: { select: ['id'] } },
      },
    },
  })) as BranchSettingsContext | null;
  if (!branch?.branchUniversity?.id) {
    throw new Error('Queue branch settings scope could not be resolved');
  }

  const rows = await strapi.db.query('api::admn-setting.admn-setting').findMany({
    limit: 1000,
    populate: {
      admnSettingCountry: { select: ['id'] },
      admnSettingUniversity: { select: ['id'] },
      admnSettingBranch: { select: ['id'] },
    },
  });
  const settings = resolveSettingsRows(rows as SettingsRow[], {
    countryId: branch.branchUniversity.universityCountry?.id,
    universityId: branch.branchUniversity.id,
    branchId,
  });
  return settings;
}

export async function resolveQueueNoShowWait(
  strapi: Core.Strapi,
  branchId?: number,
): Promise<number> {
  const settings = await resolveQueueSettings(strapi, branchId);
  const wait = settings.queueNoShowWaitMinutes?.value ?? SETTINGS_DEFAULTS.queueNoShowWaitMinutes;
  if (typeof wait !== 'number' || !Number.isFinite(wait) || wait < 0) {
    throw new Error('Effective queue no-show wait is invalid');
  }
  return wait;
}
