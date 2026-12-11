const accountRoles = [
  'student',
  'lecturer',
  'queueAdmin',
  'appAdmin',
  'universityAdmin',
  'branchAdmin',
];

export default {
  routes: [
    {
      method: 'GET',
      path: '/places/detect',
      handler: 'places.detect',
      config: { auth: false, policies: ['global::public-place-detection'] },
    },
    {
      method: 'GET',
      path: '/places/in-bounds',
      handler: 'places.inBoundsUniversities',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: accountRoles } },
        ],
      },
    },
    {
      method: 'GET',
      path: '/places/search',
      handler: 'places.search',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: accountRoles } },
        ],
      },
    },
  ],
};
