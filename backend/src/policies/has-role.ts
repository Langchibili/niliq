import { hasRole, type AccountContext } from '../utils/auth-policy';

export default (ctx: { state: { user?: AccountContext } }, config?: { roles?: string[] }) => {
  const roles = Array.isArray(config?.roles) ? config.roles : [];
  return hasRole(ctx.state.user, roles);
};
