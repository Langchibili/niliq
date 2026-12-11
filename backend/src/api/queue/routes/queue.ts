import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

export default factories.createCoreRouter('api::queue.queue', {
  config: coreRoutePolicies(
    {
      find: ['appAdmin', 'queueAdmin', 'lecturer', 'student'],
      findOne: ['appAdmin', 'queueAdmin', 'lecturer', 'student'],
      create: ['appAdmin', 'queueAdmin', 'lecturer'],
      update: ['appAdmin', 'queueAdmin', 'lecturer'],
      delete: ['appAdmin', 'queueAdmin', 'lecturer'],
    },
    {
      find: ['global::queue-read-scope'],
      findOne: ['global::queue-read-scope'],
      create: ['global::queue-admin-scope'],
      update: ['global::queue-admin-scope'],
      delete: ['global::queue-admin-scope'],
    },
  ),
});
