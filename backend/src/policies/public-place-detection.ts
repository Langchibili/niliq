export default (ctx: {
  method?: string;
  path?: string;
  request?: { method?: string; path?: string; url?: string };
}) => {
  if ((ctx.request?.method ?? ctx.method) !== 'GET') return false;
  const candidates = [
    ctx.path,
    ctx.request?.path,
    ctx.request?.url?.split('?')[0],
  ].filter((value): value is string => typeof value === 'string');
  return candidates.some((candidate) => {
    const path = candidate.replace(/\/+$/, '') || '/';
    return (
      path === '/api/places/detect' ||
      path === '/places/detect' ||
      path.endsWith('/places/detect')
    );
  });
};
