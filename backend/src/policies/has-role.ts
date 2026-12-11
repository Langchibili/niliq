import { hasRole, type AccountContext } from '../utils/auth-policy';

export default (ctx: { state: { user?: AccountContext } }, config: { roles?: string[] }) => {
  return hasRole(ctx.state.user, config.roles ?? []);
};
