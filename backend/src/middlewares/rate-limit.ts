const buckets = new Map<string, { count: number; resetAt: number }>();

export default () => async (
  ctx: { request: { url?: string }; ip?: string; status?: number; body?: unknown },
  next: () => Promise<void>,
) => {
  const path = (ctx.request.url ?? '').split('?')[0];
  const shouldLimit =
    path === '/api/auth-flow/request-otp' ||
    path === '/api/auth-flow/verify-otp' ||
    path.startsWith('/api/auth-flow/sign-in/') ||
    path === '/api/places/detect';
  if (!shouldLimit) return next();

  const key = `${ctx.ip ?? 'unknown'}:${path}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  if (bucket.count >= 10) {
    ctx.status = 429;
    ctx.body = {
      error: {
        status: 429,
        name: 'TooManyRequests',
        message: 'Too many requests',
      },
    };
    return;
  }
  bucket.count += 1;
  await next();
};
