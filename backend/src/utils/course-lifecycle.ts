import type { Core } from '@strapi/strapi';

export function appendLecturerHistory(
  history: unknown,
  previousStaffMemberId: number,
  nextStaffMemberId: number,
  changedAt: string,
): Array<Record<string, unknown>> {
  if (history !== null && history !== undefined && !Array.isArray(history)) {
    throw new Error('courseLecturesByLecturer must be an array');
  }
  if (previousStaffMemberId === nextStaffMemberId) {
    return history as Array<Record<string, unknown>> | null | undefined ?? [];
  }

  return [
    ...(history as Array<Record<string, unknown>> | null | undefined ?? []),
    {
      fromStaffMemberId: previousStaffMemberId,
      toStaffMemberId: nextStaffMemberId,
      changedAt,
    },
  ];
}

function documentIdFromRelation(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return undefined;
  const relation = value as { documentId?: unknown; connect?: unknown; set?: unknown };
  if (typeof relation.documentId === 'string') return relation.documentId;
  for (const candidate of [relation.connect, relation.set]) {
    const connected = Array.isArray(candidate) ? candidate[0] : candidate;
    const documentId = documentIdFromRelation(connected);
    if (documentId) return documentId;
  }
  return undefined;
}

function relationIdFromValue(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return value;
  if (!value || typeof value !== 'object') return undefined;
  const relation = value as { id?: unknown; connect?: unknown; set?: unknown };
  if (typeof relation.id === 'number' && Number.isSafeInteger(relation.id) && relation.id > 0) {
    return relation.id;
  }
  for (const candidate of [relation.connect, relation.set]) {
    const connected = Array.isArray(candidate) ? candidate[0] : candidate;
    const id = relationIdFromValue(connected);
    if (id) return id;
  }
  return undefined;
}

export async function resolveStaffMemberId(
  strapi: Core.Strapi,
  value: unknown,
): Promise<number | undefined> {
  const directId = relationIdFromValue(value);
  if (directId !== undefined) return directId;

  const documentId = documentIdFromRelation(value);
  if (!documentId) return undefined;
  const staffMember = await strapi.db.query('api::staff-member.staff-member').findOne({
    where: { documentId },
    select: ['id'],
  });
  return staffMember?.id;
}
