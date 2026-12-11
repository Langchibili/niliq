export default {
  routes: [
    {
      method: 'POST',
      path: '/devices/register',
      handler: 'device.register',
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
      path: '/devices/:userId/rebind',
      handler: 'device.rebind',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['appAdmin'] } },
        ],
      },
    },
  ],
};
