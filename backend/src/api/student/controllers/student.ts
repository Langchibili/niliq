import { factories } from '@strapi/strapi';
import { relationId } from '../../../utils/queue-access';

type RetentionContext = {
  state: { user?: { id: number } };
  params?: Record<string, string>;
  unauthorized(message: string): unknown;
  forbidden(message: string): unknown;
  notFound(message: string): unknown;
  badRequest(message: string): unknown;
};

function respond(
  ctx: RetentionContext,
  result: { ok: true; data: unknown } | { ok: false; error: 'not-found' | 'unverified' },
) {
  if (result.ok) return { data: result.data };
  if (result.error === 'not-found') return ctx.notFound('Student account not found');
  return ctx.forbidden('Verify the account email before requesting data deletion');
}

export default factories.createCoreController('api::student.student', ({ strapi }) => {
  const service = strapi.service('api::student.student');

  return {
    async requestSensitiveDataDeletion(ctx: RetentionContext) {
      const user = ctx.state.user;
      if (!user) return ctx.unauthorized('Authentication required');
      return respond(ctx, await service.requestSensitiveDataDeletion(user.id));
    },

    async withdraw(ctx: RetentionContext) {
      const user = ctx.state.user;
      if (!user) return ctx.unauthorized('Authentication required');
      const documentId = ctx.params?.documentId?.trim();
      if (!documentId) return ctx.badRequest('A valid student documentId is required');

      const [student, actor] = await Promise.all([
        strapi.db.query('api::student.student').findOne({
          where: { documentId },
          select: ['id'],
          populate: {
            studentBranch: { select: ['id'] },
            studentUniversity: { select: ['id'] },
          },
        }),
        strapi.db.query('plugin::users-permissions.user').findOne({
          where: { id: user.id },
          select: ['accountType'],
          populate: {
            branch: { select: ['id'] },
            university: { select: ['id'] },
          },
        }),
      ]);
      if (!student) return ctx.notFound('Student account not found');

      const allowed =
        actor?.accountType === 'appAdmin' ||
        (actor?.accountType === 'universityAdmin' &&
          relationId(actor.university) === relationId(student.studentUniversity)) ||
        (actor?.accountType === 'branchAdmin' &&
          relationId(actor.branch) === relationId(student.studentBranch));
      if (!allowed) return ctx.forbidden('Administrator scope does not include this student');

      return respond(
        ctx,
        await service.markStudentWithdrawn({ documentId, actorId: user.id }),
      );
    },
  };
});
