import type { Core } from '@strapi/strapi';
import { findQueueEditorAccess, relationId } from '../utils/queue-access';

type QueueReadContext = {
  state: { user?: { id: number; accountType?: string } };
  params: Record<string, string>;
  method: string;
  query: { filters?: unknown };
};

async function readerBranchId(strapi: Core.Strapi, userId: number, accountType?: string) {
  if (accountType === 'student') {
    const user = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { id: userId },
      select: ['id'],
      populate: { branch: { select: ['id'] } },
    });
    return relationId(user?.branch);
  }

  if (accountType === 'queueAdmin' || accountType === 'lecturer') {
    const access = await findQueueEditorAccess(strapi, userId);
    return access.isQueueAdmin ? access.branchId : undefined;
  }

  return undefined;
}

export default async (
  ctx: QueueReadContext,
  _config: unknown,
  { strapi }: { strapi: Core.Strapi },
) => {
  const user = ctx.state.user;
  if (!user?.id) return false;
  if (user.accountType === 'appAdmin') return true;

  const branchId = await readerBranchId(strapi, user.id, user.accountType);
  if (branchId === undefined) return false;

  const documentId = ctx.params.documentId;
  if (documentId) {
    const queue = await strapi.db.query('api::queue.queue').findOne({
      where: { documentId },
      select: ['id'],
      populate: { queueBranch: { select: ['id'] } },
    });
    return queue?.queueBranch?.id === branchId;
  }

  if (ctx.method !== 'GET') return false;
  const filters =
    ctx.query.filters && typeof ctx.query.filters === 'object' && !Array.isArray(ctx.query.filters)
      ? (ctx.query.filters as Record<string, unknown>)
      : {};
  ctx.query.filters = { ...filters, queueBranch: { id: branchId } };
  return true;
};
