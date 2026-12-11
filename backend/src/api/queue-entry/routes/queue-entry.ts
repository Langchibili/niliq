import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

export default factories.createCoreRouter('api::queue-entry.queue-entry', {
  config: coreRoutePolicies({
    find: [],
    findOne: [],
    create: [],
    update: [],
    delete: [],
  }),
});
