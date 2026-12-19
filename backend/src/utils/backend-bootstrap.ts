import type { Core } from '@strapi/strapi';
import { SETTINGS_DEFAULTS } from './settings-resolver';
import { seedDevelopmentData } from '../seed/development';

const domainRoles = [
  { name: 'NILIQ Student', type: 'niliq-student' },
  { name: 'NILIQ Lecturer', type: 'niliq-lecturer' },
  { name: 'NILIQ Queue Admin', type: 'niliq-queue-admin' },
  { name: 'NILIQ University Admin', type: 'niliq-university-admin' },
  { name: 'NILIQ Branch Admin', type: 'niliq-branch-admin' },
  { name: 'NILIQ App Admin', type: 'niliq-app-admin' },
] as const;

export async function ensurePlatformDefaults(strapi: Core.Strapi): Promise<void> {
  const settings = strapi.db.query('api::admn-setting.admn-setting');
  const roles = strapi.db.query('plugin::users-permissions.role');

  await strapi.db.transaction(async () => {
    for (const [key, value] of Object.entries(SETTINGS_DEFAULTS)) {
      const existing = await settings.findOne({
        where: { admnSettingScope: 'platform', admnSettingKey: key },
        select: ['id'],
      });
      if (!existing) {
        await settings.create({
          data: {
            admnSettingScope: 'platform',
            admnSettingKey: key,
            admnSettingValue: JSON.stringify(value),
          },
        });
      }
    }

    for (const role of domainRoles) {
      const existing = await roles.findOne({
        where: { type: role.type },
        select: ['id'],
      });
      if (!existing) {
        await roles.create({
          data: {
            ...role,
            description: `${role.name} account role`,
          },
        });
      }
    }
  });
}

export async function runBackendBootstrap(
  strapi: Core.Strapi,
  environment: string,
  seed: (strapi: Core.Strapi) => Promise<void> = seedDevelopmentData,
): Promise<void> {
  strapi.log.info('[startup] platform-defaults-and-roles:enter');
  try {
    await ensurePlatformDefaults(strapi);
  } finally {
    strapi.log.info('[startup] platform-defaults-and-roles:exit');
  }
  if (environment === 'development') {
    strapi.log.info('[startup] development-seed:enter');
    try {
      await seed(strapi);
    } finally {
      strapi.log.info('[startup] development-seed:exit');
    }
  }
}
