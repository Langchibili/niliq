import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

export default factories.createCoreRouter('api::otp-code.otp-code', {
  config: coreRoutePolicies({
    find: [],
    findOne: [],
    create: [],
    update: [],
    delete: [],
  }),
});
