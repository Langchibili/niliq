import crypto from 'node:crypto';

export default () => async (
  ctx: {
    state: Record<string, unknown>;
    set: (name: string, value: string) => void;
  },
  next: () => Promise<void>,
) => {
  const requestId = crypto.randomUUID();
  ctx.state.requestId = requestId;
  ctx.set('X-Request-ID', requestId);
  await next();
};
