export default {
  routes: [
    {
      method: 'GET',
      path: '/queues/:documentId/entries',
      handler: 'queue-entry.entries',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['queueAdmin', 'appAdmin'] } },
          { name: 'global::queue-admin-scope', config: {} },
        ],
      },
    },
    {
      method: 'POST',
      path: '/queues/:documentId/join',
      handler: 'queue-entry.join',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['student'] } },
        ],
      },
    },
    {
      method: 'GET',
      path: '/queues/:documentId/position',
      handler: 'queue-entry.position',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['student'] } },
        ],
      },
    },
    {
      method: 'POST',
      path: '/queues/:documentId/next',
      handler: 'queue-entry.next',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['queueAdmin', 'appAdmin'] } },
          { name: 'global::queue-admin-scope', config: {} },
        ],
      },
    },
    {
      method: 'POST',
      path: '/queue-entries/:documentId/done',
      handler: 'queue-entry.done',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['queueAdmin', 'appAdmin'] } },
        ],
      },
    },
  ],
};
