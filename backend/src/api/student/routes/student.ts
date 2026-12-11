import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

const ownerPolicy = {
  name: 'global::owns-record',
  config: {
    contentType: 'api::student.student',
    ownerPath: ['studentUser'],
  },
};

export default factories.createCoreRouter('api::student.student', {
  config: coreRoutePolicies(
    {
      find: ['appAdmin', 'student'],
      findOne: ['appAdmin', 'student'],
      create: [],
      update: [],
      delete: [],
    },
    { find: [ownerPolicy], findOne: [ownerPolicy] },
  ),
});
