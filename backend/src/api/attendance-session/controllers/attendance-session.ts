import type { Core } from '@strapi/strapi';

type SessionContext = {
  state: { user?: { id: number; accountType?: string } };
  params: Record<string, string>;
  request: { body?: Record<string, unknown> };
  badRequest: (message: string) => unknown;
  unauthorized: (message: string) => unknown;
  notFound: (message: string) => unknown;
  forbidden: (message: string) => unknown;
  conflict: (message: string) => unknown;
};

function documentId(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function respond(ctx: SessionContext, result: { ok: true; data: unknown } | { ok: false; error: string }) {
  if (result.ok) return { data: result.data };
  if (result.error === 'not-found') return ctx.notFound('Lecture or attendance session not found');
  if (result.error === 'forbidden') return ctx.forbidden('You cannot manage this lecture attendance session');
  if (result.error === 'conflict') return ctx.conflict('The attendance session cannot be changed in its current state');
  if (result.error === 'bluetooth-disabled') return ctx.badRequest('Bluetooth verification is not required for this session');
  if (result.error === 'attendance-disabled') return ctx.conflict('Attendance taking is disabled by the effective settings');
  return ctx.badRequest('Effective attendance settings are invalid');
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const service = strapi.service('api::attendance-session.attendance-session');

  return {
    async start(ctx: SessionContext) {
      const user = ctx.state.user;
      if (!user) return ctx.unauthorized('Authentication required');
      const lectureDocumentId = documentId(ctx.request.body?.lectureDocumentId);
      if (!lectureDocumentId) return ctx.badRequest('lectureDocumentId is required');

      const result = await service.start({
        lectureDocumentId,
        userId: user.id,
        accountType: user.accountType,
      });
      return respond(ctx, result);
    },

    async close(ctx: SessionContext) {
      const user = ctx.state.user;
      if (!user) return ctx.unauthorized('Authentication required');
      const sessionDocumentId = documentId(ctx.params.documentId);
      if (!sessionDocumentId) return ctx.badRequest('A valid session documentId is required');

      const result = await service.close({
        sessionDocumentId,
        userId: user.id,
        accountType: user.accountType,
      });
      return respond(ctx, result);
    },

    async bluetoothToken(ctx: SessionContext) {
      const user = ctx.state.user;
      if (!user) return ctx.unauthorized('Authentication required');
      const sessionDocumentId = documentId(ctx.params.documentId);
      if (!sessionDocumentId) return ctx.badRequest('A valid session documentId is required');

      const result = await service.bluetoothToken({
        sessionDocumentId,
        userId: user.id,
        accountType: user.accountType,
      });
      return respond(ctx, result);
    },
  };
};
