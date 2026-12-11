const attendanceRoles = ['lecturer', 'appAdmin'];

export default {
  routes: [
    {
      method: 'POST',
      path: '/attendance-sessions/start',
      handler: 'attendance-session.start',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: attendanceRoles } },
        ],
      },
    },
    {
      method: 'POST',
      path: '/attendance-sessions/:documentId/close',
      handler: 'attendance-session.close',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: attendanceRoles } },
        ],
      },
    },
    {
      method: 'GET',
      path: '/attendance-sessions/:documentId/bluetooth-token',
      handler: 'attendance-session.bluetoothToken',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: attendanceRoles } },
        ],
      },
    },
  ],
};
