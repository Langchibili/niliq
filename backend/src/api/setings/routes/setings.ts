export default {
  routes: [
    {
      method: 'GET',
      path: '/setings',
      handler: 'setings.find',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['appAdmin'] } },
        ],
      },
    },
    {
      method: 'PUT',
      path: '/setings',
      handler: 'setings.update',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['appAdmin'] } },
        ],
      },
    },
  ],
};
