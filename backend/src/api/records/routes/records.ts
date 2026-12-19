const readerRoles = ['lecturer', 'appAdmin'];

export default {
  routes: [
    {
      method: 'GET',
      path: '/records',
      handler: 'records.list',
      config: {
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
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['student'] } },
        ],
      },
    },
    {
      method: 'GET',
      path: '/records/signatures/:signatureId',
      handler: 'records.signature',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: readerRoles } },
        ],
      },
    },
  ],
};
