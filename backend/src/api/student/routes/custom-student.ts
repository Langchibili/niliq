export default {
  routes: [
    {
      method: 'POST',
      path: '/students/me/sensitive-data-deletion-request',
      handler: 'student.requestSensitiveDataDeletion',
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
      path: '/students/:documentId/withdraw',
      handler: 'student.withdraw',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          {
            name: 'global::has-role',
            config: { roles: ['appAdmin', 'universityAdmin', 'branchAdmin'] },
          },
        ],
      },
    },
  ],
};
