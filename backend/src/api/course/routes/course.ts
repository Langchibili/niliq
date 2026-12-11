import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

export default factories.createCoreRouter('api::course.course', {
  config: coreRoutePolicies(
    {
      find: ['appAdmin', 'lecturer'],
      findOne: ['appAdmin', 'lecturer'],
      create: ['appAdmin', 'lecturer'],
      update: ['appAdmin'],
      delete: ['appAdmin'],
    },
    {
      find: ['global::is-lecturer-of-course'],
      findOne: ['global::is-lecturer-of-course'],
      create: ['global::is-lecturer-of-course'],
    },
  ),
});
