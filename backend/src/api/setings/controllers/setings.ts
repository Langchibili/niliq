import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async find() {
    const data = await strapi.db.query('api::setings.setings' as never).findOne();
    return { data: data ?? {} };
  },

  async update(ctx: {
    request: { body?: { data?: Record<string, unknown> } };
    badRequest: (message: string) => unknown;
  }) {
    const data = ctx.request.body?.data;
    if (!data || typeof data !== 'object') return ctx.badRequest('A settings data object is required');
    const query = strapi.db.query('api::setings.setings' as never);
    const current = await query.findOne();
    const saved = current
      ? await query.update({ where: { id: current.id }, data })
      : await query.create({ data });
    return { data: saved };
  },
});
