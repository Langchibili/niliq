const institutionRoles = ['appAdmin', 'universityAdmin', 'branchAdmin'];

export default {
  routes: [
    {
      method: 'GET',
      path: '/settings/effective/:branchId',
      handler: 'settings.effectiveForBranch',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: institutionRoles } },
          {
            name: 'global::scoped-to-institution',
            config: { universityParam: 'universityId', branchParam: 'branchId' },
          },
        ],
      },
    },
    {
      method: 'GET',
      path: '/settings/effective/university/:universityId',
      handler: 'settings.effectiveForUniversity',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: institutionRoles } },
          {
            name: 'global::scoped-to-institution',
            config: { universityParam: 'universityId' },
          },
        ],
      },
    },
    {
      method: 'PUT',
      path: '/settings/university/:universityId/strictness',
      handler: 'strictness.updateUniversity',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: institutionRoles } },
          'global::scoped-to-institution',
        ],
      },
    },
    {
      method: 'PUT',
      path: '/settings/branch/:branchId/strictness',
      handler: 'strictness.updateBranch',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: institutionRoles } },
          'global::scoped-to-institution',
        ],
      },
    },
  ],
};
