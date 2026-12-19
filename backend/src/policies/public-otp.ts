const publicOtpRoutes = new Set([
  '/api/auth-flow/request-otp',
  '/api/auth-flow/verify-otp',
  '/api/auth-flow/sign-in/student',
  '/api/auth-flow/sign-in/staff',
  '/api/auth-flow/sign-in/queue-admin',
  '/api/auth-flow/sign-in/borrowed-phone',
]);

export default (ctx: {
  method?: string;
  path?: string;
  request?: { method?: string; path?: string; url?: string };
  route?: { path?: string };
}) => {
  if ((ctx.request?.method ?? ctx.method) !== 'POST') return false;
  const candidates = [
    ctx.path,
    ctx.request?.path,
    ctx.request?.url?.split('?')[0],
    ctx.route?.path,
  ].filter((value): value is string => typeof value === 'string');
  return candidates.some((candidate) => {
    const path = candidate.replace(/\/+$/, '') || '/';
    return (
      publicOtpRoutes.has(path) ||
      publicOtpRoutes.has(path.replace(/^\/api(?=\/)/, '')) ||
      publicOtpRoutes.has(`/api${path.startsWith('/') ? path : `/${path}`}`)
    );
  });
};
