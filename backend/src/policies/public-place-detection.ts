export default (ctx: { method: string; path: string }) =>
  ctx.method === 'GET' && ctx.path === '/api/places/detect';
