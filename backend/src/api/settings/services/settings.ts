import type { Core } from '@strapi/strapi';
import {
  SETTINGS_DEFAULTS,
  resolveSettingsRows,
  type SettingsRow,
  type EffectiveSetting,
} from '../../../utils/settings-resolver';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async resolveSettings(ids: {
    countryId?: number;
    townId?: number;
    universityId?: number;
    branchId?: number;
  }): Promise<Record<string, EffectiveSetting>> {
    const rows = await strapi.db.query('api::admn-setting.admn-setting').findMany({
      limit: 1000,
    });
    const resolvedRows: SettingsRow[] = (rows as SettingsRow[]).map((row) => ({
      ...row,
      admnSettingSource: 'compatibility' as const,
    }));
    const keys = Object.keys(SETTINGS_DEFAULTS) as Array<keyof typeof SETTINGS_DEFAULTS>;

    const setings = await strapi.db.query('api::setings.setings').findOne({
      select: keys,
    });
    if (setings) {
      for (const key of keys) {
        const value = setings[key];
        if (typeof value === 'boolean' || typeof value === 'number') {
          resolvedRows.push({
            admnSettingScope: 'platform',
            admnSettingKey: key,
            admnSettingValue: value,
            admnSettingSource: 'mirror',
          });
        }
      }
    }

    if (ids.countryId !== undefined) {
      const country = await strapi.db.query('api::country.country').findOne({
        where: { id: ids.countryId },
        select: keys,
      });
      if (country) {
        for (const key of keys) {
          const value = country[key];
          if (typeof value === 'boolean' || typeof value === 'number') {
            resolvedRows.push({
              admnSettingScope: 'country',
              admnSettingKey: key,
              admnSettingValue: value,
              admnSettingSource: 'mirror',
              admnSettingCountry: ids.countryId,
            });
          }
        }
      }
    }

    if (ids.townId !== undefined) {
      const town = await strapi.db.query('api::town.town').findOne({
        where: { id: ids.townId },
        select: keys,
      });
      if (town) {
        for (const key of keys) {
          const value = town[key];
          if (typeof value === 'boolean' || typeof value === 'number') {
            resolvedRows.push({
              admnSettingScope: 'town',
              admnSettingKey: key,
              admnSettingValue: value,
              admnSettingSource: 'mirror',
              admnSettingTown: ids.townId,
            });
          }
        }
      }
    }

    if (ids.universityId !== undefined) {
      const university = await strapi.db.query('api::university.university').findOne({
        where: { id: ids.universityId },
        select: keys,
      });
      if (university) {
        for (const key of keys) {
          const value = university[key];
          if (typeof value === 'boolean' || typeof value === 'number') {
            resolvedRows.push({
              admnSettingScope: 'university',
              admnSettingKey: key,
              admnSettingValue: value,
              admnSettingSource: 'mirror',
              admnSettingUniversity: ids.universityId,
            });
          }
        }
      }
    }

    if (ids.branchId !== undefined) {
      const branch = await strapi.db.query('api::branch.branch').findOne({
        where: { id: ids.branchId },
        select: keys,
      });
      if (branch) {
        for (const key of keys) {
          const value = branch[key];
          if (typeof value === 'boolean' || typeof value === 'number') {
            resolvedRows.push({
              admnSettingScope: 'branch',
              admnSettingKey: key,
              admnSettingValue: value,
              admnSettingSource: 'mirror',
              admnSettingBranch: ids.branchId,
            });
          }
        }
      }
    }

    return resolveSettingsRows(resolvedRows, ids);
  },
});
