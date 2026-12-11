import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

export default factories.createCoreRouter('api::admn-setting.admn-setting', {
  config: coreRoutePolicies({
    find: ['appAdmin'],
    findOne: ['appAdmin'],
    create: ['appAdmin'],
    update: ['appAdmin'],
    delete: ['appAdmin'],
  }),
});
