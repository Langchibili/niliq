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
      method: 'POST',
      path: '/auth-flow/request-otp',
      handler: 'auth-flow.requestOtp',
      config: { auth: false, policies: ['global::public-otp'] },
    },
    {
      method: 'POST',
      path: '/auth-flow/verify-otp',
      handler: 'auth-flow.verifyOtp',
      config: { auth: false, policies: ['global::public-otp'] },
    },
    {
      method: 'POST',
      path: '/auth-flow/sign-in/student',
      handler: 'auth-flow.studentSignIn',
      config: { auth: false, policies: ['global::public-otp'] },
    },
    {
      method: 'POST',
      path: '/auth-flow/sign-in/staff',
      handler: 'auth-flow.staffSignIn',
      config: { auth: false, policies: ['global::public-otp'] },
    },
    {
      method: 'POST',
      path: '/auth-flow/sign-in/queue-admin',
      handler: 'auth-flow.queueAdminSignIn',
      config: { auth: false, policies: ['global::public-otp'] },
    },
    {
      method: 'POST',
      path: '/auth-flow/sign-in/borrowed-phone',
      handler: 'auth-flow.borrowedPhoneSignIn',
      config: { auth: false, policies: ['global::public-otp'] },
    },
    {
      method: 'GET',
      path: '/auth-flow/me',
      handler: 'auth-flow.me',
      config: {
        auth: true,
        policies: [
          'global::not-revoked',
          { name: 'global::has-role', config: { roles: accountRoles } },
        ],
      },
    },
    {
      method: 'POST',
      path: '/auth-flow/sign-out',
      handler: 'auth-flow.signOut',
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
