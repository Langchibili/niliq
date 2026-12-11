import { stripPrivateFields } from '../utils/auth-policy';

export default () => async (ctx: { body?: unknown }, next: () => Promise<void>) => {
  await next();
  if (ctx.body !== undefined) ctx.body = stripPrivateFields(ctx.body);
};
