import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

export default factories.createCoreRouter('api::town.town', {
  config: coreRoutePolicies({
    find: ['appAdmin'],
    findOne: ['appAdmin'],
    create: ['appAdmin'],
    update: ['appAdmin'],
    delete: ['appAdmin'],
  }),
});
