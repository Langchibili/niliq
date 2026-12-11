import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

export default factories.createCoreRouter('api::lecture.lecture', {
  config: coreRoutePolicies({
    find: ['appAdmin'],
    findOne: ['appAdmin'],
    create: ['appAdmin'],
    update: ['appAdmin'],
    delete: ['appAdmin'],
  }),
});
