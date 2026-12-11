import type { Core } from '@strapi/strapi';

type QueueEditorAccess = {
  isAppAdmin: boolean;
  isQueueAdmin: boolean;
  branchId?: number;
};

export async function findQueueEditorAccess(
  strapi: Core.Strapi,
  userId: number,
): Promise<QueueEditorAccess> {
  const staff = await strapi.db.query('api::staff-member.staff-member').findOne({
    where: { staffMemberUser: { id: userId } },
    select: ['staffMemberIsQueueAdmin', 'staffMemberIsAppAdmin'],
    populate: { staffMemberBranch: { select: ['id'] } },
  });

  return {
    isAppAdmin: staff?.staffMemberIsAppAdmin === true,
    isQueueAdmin: staff?.staffMemberIsQueueAdmin === true,
    branchId: staff?.staffMemberBranch?.id,
  };
}

export function canManageQueue(
  access: QueueEditorAccess,
  targetBranchId: number | undefined,
): boolean {
  if (access.isAppAdmin) return true;
  return access.isQueueAdmin && targetBranchId !== undefined && access.branchId === targetBranchId;
}

export function relationId(value: unknown): number | undefined {
  if (typeof value === 'number') return value;
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id;
    return typeof id === 'number' ? id : undefined;
  }
  return undefined;
}

export async function resolveRelationId(
  strapi: Core.Strapi,
  uid: 'api::branch.branch',
  value: unknown,
): Promise<number | undefined> {
  const directId = relationId(value);
  if (directId !== undefined) return directId;
  if (!value || typeof value !== 'object') return undefined;

  const relation = value as {
    documentId?: string;
    connect?: Array<{ documentId?: string }> | { documentId?: string };
  };
  const firstConnected = Array.isArray(relation.connect)
    ? relation.connect[0]
    : relation.connect;
  const documentId = relation.documentId ?? firstConnected?.documentId;
  if (!documentId) return undefined;

  const branch = await strapi.db.query(uid).findOne({
    where: { documentId },
    select: ['id'],
  });
  return branch?.id;
}
