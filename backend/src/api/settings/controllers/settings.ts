import type { Core } from '@strapi/strapi';

type SettingsContext = {
  state: { user?: { id: number } };
  params: Record<string, string>;
  unauthorized: (message: string) => unknown;
  badRequest: (message: string) => unknown;
  notFound: (message: string) => unknown;
};

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async effectiveForBranch(ctx: SettingsContext) {
    if (!ctx.state.user) return ctx.unauthorized('Authentication required');

    const branchId = Number(ctx.params.branchId);
    if (!Number.isInteger(branchId) || branchId <= 0) {
      return ctx.badRequest('A valid branchId is required');
    }

    const branch = await strapi.db.query('api::branch.branch').findOne({
      where: { id: branchId },
      select: ['id'],
      populate: {
        branchUniversity: { select: ['id'], populate: { universityCountry: { select: ['id'] } } },
        branchTown: { select: ['id'] },
      },
    });
    if (!branch) return ctx.notFound('Branch not found');

    const universityId = branch.branchUniversity?.id;
    const countryId = branch.branchUniversity?.universityCountry?.id;
    const townId = branch.branchTown?.id;
    const settings = await strapi
      .service('api::settings.settings')
      .resolveSettings({ countryId, townId, universityId, branchId });

    return { data: settings };
  },

  async effectiveForUniversity(ctx: SettingsContext) {
    if (!ctx.state.user) return ctx.unauthorized('Authentication required');

    const universityId = Number(ctx.params.universityId);
    if (!Number.isInteger(universityId) || universityId <= 0) {
      return ctx.badRequest('A valid universityId is required');
    }

    const university = await strapi.db.query('api::university.university').findOne({
      where: { id: universityId },
      select: ['id'],
      populate: { universityCountry: { select: ['id'] } },
    });
    if (!university) return ctx.notFound('University not found');

    const countryId = university.universityCountry?.id;
    const settings = await strapi
      .service('api::settings.settings')
      .resolveSettings({ countryId, universityId });

    return { data: settings };
  },
});
