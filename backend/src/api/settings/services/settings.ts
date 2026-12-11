import type { Core } from '@strapi/strapi';
import {
  resolveSettingsRows,
  type SettingsRow,
  type EffectiveSetting,
} from '../../../utils/settings-resolver';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async resolveSettings(ids: {
    countryId?: number;
    universityId?: number;
    branchId?: number;
  }): Promise<Record<string, EffectiveSetting>> {
    const rows = await strapi.db.query('api::admn-setting.admn-setting').findMany({
      limit: 1000,
    });

    return resolveSettingsRows(rows as SettingsRow[], ids);
  },
});
