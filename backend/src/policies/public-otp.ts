const publicOtpRoutes = new Set([
  '/api/auth-flow/request-otp',
  '/api/auth-flow/verify-otp',
  '/api/auth-flow/sign-in/student',
  '/api/auth-flow/sign-in/staff',
  '/api/auth-flow/sign-in/queue-admin',
  '/api/auth-flow/sign-in/borrowed-phone',
]);

export default (ctx: { method: string; path: string }) =>
  ctx.method === 'POST' && publicOtpRoutes.has(ctx.path);
