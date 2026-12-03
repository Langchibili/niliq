import type { Core } from '@strapi/strapi';
import { seedDevelopmentData } from './seed/development';

export default {
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    if (process.env.NODE_ENV === 'development') {
      await seedDevelopmentData(strapi);
    }
  },
};
