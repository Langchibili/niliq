import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

export default factories.createCoreRouter('api::country.country', {
  config: coreRoutePolicies({
    find: ['appAdmin'],
    findOne: ['appAdmin'],
    create: ['appAdmin'],
    update: ['appAdmin'],
    delete: ['appAdmin'],
  }),
});
