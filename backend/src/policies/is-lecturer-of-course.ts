import type { Core } from '@strapi/strapi';

type PolicyContext = {
  state: { user?: { id: number; accountType?: string } };
  params: Record<string, string>;
  method: string;
  query: { filters?: unknown };
  request: { body?: Record<string, unknown> };
};

function relationIdentifier(value: unknown): string | number | undefined {
  if (typeof value === 'number') return value;
  if (!value || typeof value !== 'object') return undefined;

  const relation = value as {
    id?: unknown;
    documentId?: unknown;
    connect?: unknown;
    set?: unknown;
  };
  if (typeof relation.documentId === 'string') return relation.documentId;
  if (typeof relation.id === 'number') return relation.id;
  for (const candidate of [relation.connect, relation.set]) {
    const connected = Array.isArray(candidate) ? candidate[0] : candidate;
    const identifier = relationIdentifier(connected);
    if (identifier !== undefined) return identifier;
  }
  return undefined;
}

export default async (
  ctx: PolicyContext,
  _config: unknown,
  { strapi }: { strapi: Core.Strapi },
) => {
  const user = ctx.state.user;
  if (!user?.id) return false;
  if (user.accountType === 'appAdmin') return true;

  if (ctx.method === 'GET' && !ctx.params.documentId && !ctx.params.id) {
    const filters =
      ctx.query.filters && typeof ctx.query.filters === 'object' && !Array.isArray(ctx.query.filters)
        ? (ctx.query.filters as Record<string, unknown>)
        : {};
    ctx.query.filters = {
      ...filters,
      courseLecturer: { staffMemberUser: { id: user.id } },
    };
    return true;
  }

  if (ctx.method === 'POST') {
    const body = ctx.request.body ?? {};
    const data =
      body.data && typeof body.data === 'object'
        ? (body.data as Record<string, unknown>)
        : body;
    const lecturerId = relationIdentifier(data.courseLecturer);
    if (lecturerId === undefined) return false;

    const lecturer = await strapi.db.query('api::staff-member.staff-member').findOne({
      where:
        typeof lecturerId === 'number'
          ? { id: lecturerId }
          : { documentId: lecturerId },
      select: ['id'],
      populate: { staffMemberUser: { select: ['id'] } },
    });
    return lecturer?.staffMemberUser?.id === user.id;
  }

  if (ctx.method !== 'GET') return false;
  const documentId = ctx.params.documentId ?? ctx.params.id;
  if (!documentId) return false;

  const course = await strapi.db.query('api::course.course').findOne({
    where: { documentId },
    populate: { courseLecturer: { populate: { staffMemberUser: { select: ['id'] } } } },
  });
  return course?.courseLecturer?.staffMemberUser?.id === user.id;
};
