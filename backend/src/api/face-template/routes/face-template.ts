import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

export default factories.createCoreRouter('api::face-template.face-template', {
  config: coreRoutePolicies({
    find: [],
    findOne: [],
    create: [],
    update: [],
    delete: [],
  }),
});
