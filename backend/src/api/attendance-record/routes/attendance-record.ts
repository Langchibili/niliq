import { factories } from '@strapi/strapi';
import { coreRoutePolicies } from '../../../utils/core-route-policies';

const ownerPolicy = {
  name: 'global::owns-record',
  config: {
    contentType: 'api::attendance-record.attendance-record',
    ownerPath: ['attendanceRecordStudent', 'studentUser'],
  },
};

export default factories.createCoreRouter('api::attendance-record.attendance-record', {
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
