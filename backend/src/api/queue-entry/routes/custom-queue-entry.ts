export default {
  routes: [
    {
      method: 'POST',
      path: '/queues/:documentId/join',
      handler: 'queue-entry.join',
      config: {
        auth: true,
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
        auth: true,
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
        auth: true,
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
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['queueAdmin', 'appAdmin'] } },
        ],
      },
    },
  ],
};
