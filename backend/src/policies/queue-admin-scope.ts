import type { Core } from '@strapi/strapi';
import { canManageQueue, findQueueEditorAccess, resolveRelationId } from '../utils/queue-access';

type QueuePolicyContext = {
  state: { user?: { id: number; accountType?: string } };
  params: Record<string, string>;
  request: { body?: Record<string, unknown> };
  method: string;
};

export default async (
  ctx: QueuePolicyContext,
  _config: unknown,
  { strapi }: { strapi: Core.Strapi },
) => {
  const user = ctx.state.user;
  const userId = user?.id;
  if (!userId) return false;
  if (user.accountType === 'appAdmin') return true;
  const access = await findQueueEditorAccess(strapi, userId);

  let branchId: number | undefined;
  if (ctx.method === 'POST') {
    const body = ctx.request.body ?? {};
    const data = (body.data ?? body) as Record<string, unknown>;
    branchId = await resolveRelationId(strapi, 'api::branch.branch', data.queueBranch);
  } else {
    const queue = await strapi.db.query('api::queue.queue').findOne({
      where: { documentId: ctx.params.documentId },
      select: ['id'],
      populate: { queueBranch: { select: ['id'] } },
    });
    branchId = queue?.queueBranch?.id;
  }

  return canManageQueue(access, branchId);
};
