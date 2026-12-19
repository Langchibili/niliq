export default {
  routes: [
    {
      method: 'POST',
      path: '/attendance-sessions/:documentId/check-ins',
      handler: 'attendance-record.selfCheckIn',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['student'] } },
          'global::device-signed',
        ],
      },
    },
    {
      method: 'POST',
      path: '/attendance-sessions/:documentId/check-ins/sync',
      handler: 'attendance-record.syncCheckIns',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['student'] } },
          'global::device-signed',
        ],
      },
    },
    {
      method: 'POST',
      path: '/attendance-sessions/:documentId/peer-check-ins',
      handler: 'attendance-record.peerCheckIn',
      config: {
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: ['student'] } },
          'global::device-signed',
        ],
      },
    },
  ],
};
