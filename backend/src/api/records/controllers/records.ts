import type { Core } from '@strapi/strapi';

type RecordContext = {
  state: { user?: { id: number; accountType?: string } };
  query: {
    programDocumentId?: unknown;
    courseDocumentId?: unknown;
    lectureDocumentId?: unknown;
    page?: unknown;
    pageSize?: unknown;
  };
  status: number;
  unauthorized(message: string): unknown;
};

function respondError(ctx: RecordContext, errorCode: string) {
  const status =
    errorCode === 'FORBIDDEN' ? 403 :
    errorCode === 'STUDENT_NOT_FOUND' ? 404 :
    400;
  ctx.status = status;
  return {
    error: {
      status,
      code: errorCode,
      message: errorCode.replaceAll('_', ' ').toLowerCase(),
    },
  };
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const service = strapi.service('api::records.records');

  async function lectureRecords(ctx: RecordContext, printable: boolean) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized('Authentication required');
    const input = {
      userId: user.id,
      accountType: user.accountType,
      query: ctx.query,
    };
    const result = printable
      ? await service.printableLectureRecords(input)
      : await service.listLectureRecords(input);
    if ('errorCode' in result) return respondError(ctx, result.errorCode);
    return { data: result.data, meta: result.meta };
  }

  return {
    async list(ctx: RecordContext) {
      return lectureRecords(ctx, false);
    },

    async print(ctx: RecordContext) {
      return lectureRecords(ctx, true);
    },

    async missedLectures(ctx: RecordContext) {
      const user = ctx.state.user;
      if (!user) return ctx.unauthorized('Authentication required');
      const result = await service.missedLectures({
        userId: user.id,
        accountType: user.accountType,
        query: ctx.query,
      });
      if ('errorCode' in result) return respondError(ctx, result.errorCode);
      return { data: result.data, meta: result.meta };
    },
  };
};
