import type { Core } from '@strapi/strapi';
import { scopeMatches, type AccountContext } from '../utils/auth-policy';

export default async (
  ctx: {
    state: { user?: AccountContext };
    params: Record<string, string>;
  },
  config: { universityParam?: string; branchParam?: string },
  { strapi }: { strapi: Core.Strapi },
) => {
  const user = ctx.state.user;
  if (!user) return false;
  let universityId = Number(ctx.params[config.universityParam ?? 'universityId']);
  const branchId = Number(ctx.params[config.branchParam ?? 'branchId']);
  if (
    Number.isFinite(branchId) &&
    !Number.isFinite(universityId) &&
    user.accountType === 'universityAdmin'
  ) {
    const branch = await strapi.db.query('api::branch.branch').findOne({
      where: { id: branchId },
      select: ['id'],
      populate: { branchUniversity: { select: ['id'] } },
    });
    universityId = branch?.branchUniversity?.id ?? Number.NaN;
  }

  return scopeMatches(user, {
    universityId: Number.isFinite(universityId) ? universityId : undefined,
    branchId: Number.isFinite(branchId) ? branchId : undefined,
  });
};
