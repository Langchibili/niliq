import { factories } from '@strapi/strapi';
import { normalizeEmail } from '../../../utils/user-lifecycle';

export default factories.createCoreController('api::staff-member.staff-member', ({ strapi }) => {
  async function connectMatchingUser(
    data: Record<string, unknown>,
    email: unknown,
  ): Promise<void> {
    if ('staffMemberUser' in data || typeof email !== 'string') return;
    const normalizedEmail = normalizeEmail(email);
    if (typeof normalizedEmail !== 'string' || !normalizedEmail) return;
    if (typeof data.staffMemberEmail === 'string') {
      data.staffMemberEmail = normalizedEmail;
    }

    const user = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { email: normalizedEmail },
      select: ['id', 'documentId'],
    });
    if (typeof user?.documentId === 'string') {
      data.staffMemberUser = { connect: [{ documentId: user.documentId }] };
    }
  }

  async function requestData(ctx: {
    request: { body?: Record<string, unknown> };
  }): Promise<void> {
    const body = ctx.request.body ?? {};
    const data = (body.data ?? body) as Record<string, unknown>;
    await connectMatchingUser(data, data.staffMemberEmail);
    ctx.request.body = { data };
  }

  return {
    async create(ctx) {
      await requestData(ctx);
      return super.create(ctx);
    },

    async update(ctx) {
      const body = ctx.request.body ?? {};
      const data = (body.data ?? body) as Record<string, unknown>;
      if (!('staffMemberUser' in data)) {
        const existing = await strapi.db.query('api::staff-member.staff-member').findOne({
          where: { documentId: ctx.params.documentId },
          select: ['staffMemberEmail'],
          populate: { staffMemberUser: { select: ['id'] } },
        });
        if (!existing?.staffMemberUser) {
          await connectMatchingUser(data, data.staffMemberEmail ?? existing?.staffMemberEmail);
        }
      }
      ctx.request.body = { data };
      return super.update(ctx);
    },
  };
});
