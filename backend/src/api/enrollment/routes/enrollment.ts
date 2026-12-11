import { ENROLLMENT_AUTH_STRATEGY } from '../../../utils/enrollment-credential';

export default {
  routes: [
    {
      method: 'GET',
      path: '/enrollments/me',
      handler: 'enrollment.me',
      config: {
        auth: { strategies: [ENROLLMENT_AUTH_STRATEGY] },
        policies: ['global::enrollment-token'],
      },
    },
    {
      method: 'PUT',
      path: '/enrollments/me',
      handler: 'enrollment.save',
      config: {
        auth: { strategies: [ENROLLMENT_AUTH_STRATEGY] },
        policies: ['global::enrollment-token'],
      },
    },
    {
      method: 'POST',
      path: '/enrollments/me/finalize',
      handler: 'enrollment.finalize',
      config: {
        auth: { strategies: [ENROLLMENT_AUTH_STRATEGY] },
        policies: ['global::enrollment-token'],
      },
    },
  ],
};
