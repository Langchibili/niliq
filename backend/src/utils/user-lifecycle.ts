import type { Core } from '@strapi/strapi';

export function normalizeEmail(email: unknown): unknown {
  return typeof email === 'string' ? email.trim().toLowerCase() : email;
}

export function createBindingId(
  universityId: number | undefined,
  branchId: number | undefined,
  studentId: string | undefined,
): string | undefined {
  if (!universityId || !branchId || !studentId?.trim()) return undefined;
  return `${universityId}-${branchId}-${studentId.trim()}`;
}

type UserBindingFields = {
  university?: unknown;
  branch?: unknown;
  studentId?: unknown;
};

export function relationId(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return value;
  if (!value || typeof value !== 'object' || !('id' in value)) return undefined;
  const id = (value as { id?: unknown }).id;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function relationDocumentId(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const relation = value as {
    documentId?: unknown;
    connect?: unknown;
    set?: unknown;
  };
  if (typeof relation.documentId === 'string') return relation.documentId;
  for (const candidate of [relation.connect, relation.set]) {
    const connected = Array.isArray(candidate) ? candidate[0] : candidate;
    const documentId = relationDocumentId(connected);
    if (documentId) return documentId;
  }
  return undefined;
}

export async function resolveUserRelationId(
  strapi: Core.Strapi,
  uid: 'api::university.university' | 'api::branch.branch',
  value: unknown,
): Promise<number | undefined> {
  const directId = relationId(value);
  if (directId !== undefined) return directId;
  const documentId = relationDocumentId(value);
  if (!documentId) return undefined;
  const relation = await strapi.db.query(uid).findOne({
    where: { documentId },
    select: ['id'],
  });
  return relation?.id;
}

export function bindingIdForUpdate(
  existing: UserBindingFields,
  update: UserBindingFields,
): string | undefined {
  const value = (key: keyof UserBindingFields) =>
    Object.prototype.hasOwnProperty.call(update, key) ? update[key] : existing[key];
  const studentId = value('studentId');
  return createBindingId(
    relationId(value('university')),
    relationId(value('branch')),
    typeof studentId === 'string' ? studentId : undefined,
  );
}

export function revokedTokenVersion(current: number | undefined): number {
  return (typeof current === 'number' && Number.isFinite(current) ? current : 0) + 1;
}

