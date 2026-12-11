const readerRoles = ['lecturer', 'appAdmin'];

export default {
  routes: [
    {
      method: 'GET',
      path: '/records',
      handler: 'records.list',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: readerRoles } },
        ],
      },
    },
    {
      method: 'GET',
      path: '/records/print',
      handler: 'records.print',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: readerRoles } },
        ],
      },
    },
    {
      method: 'GET',
      path: '/records/missed-lectures',
      handler: 'records.missedLectures',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['student'] } },
        ],
      },
    },
  ],
};
