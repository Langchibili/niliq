import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

const ownerPolicy = {
  name: 'global::owns-record',
  config: {
    contentType: 'api::staff-member.staff-member',
    ownerPath: ['staffMemberUser'],
  },
};

export default factories.createCoreRouter('api::staff-member.staff-member', {
  config: coreRoutePolicies(
    {
      find: ['appAdmin', 'lecturer', 'queueAdmin', 'universityAdmin', 'branchAdmin'],
      findOne: ['appAdmin', 'lecturer', 'queueAdmin', 'universityAdmin', 'branchAdmin'],
      create: ['appAdmin'],
      update: ['appAdmin'],
      delete: ['appAdmin'],
    },
    { find: [ownerPolicy], findOne: [ownerPolicy] },
  ),
});
