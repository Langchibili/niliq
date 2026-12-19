import type { Core } from '@strapi/strapi';

type RecordContext = {
  state: { user?: { id: number; accountType?: string } };
  query: {
    programDocumentId?: unknown;
    courseDocumentId?: unknown;
    lectureDocumentId?: unknown;
    studentDocumentId?: unknown;
    page?: unknown;
    pageSize?: unknown;
  };
  params?: { signatureId?: unknown };
  status: number;
  type?: string;
  body?: unknown;
  set?(name: string, value: string): unknown;
  unauthorized(message: string): unknown;
};

function safeRecordQuery(query: RecordContext['query']) {
  return {
    ...(query.programDocumentId !== undefined
      ? { programDocumentId: query.programDocumentId }
      : {}),
    ...(query.courseDocumentId !== undefined
      ? { courseDocumentId: query.courseDocumentId }
      : {}),
    ...(query.lectureDocumentId !== undefined
      ? { lectureDocumentId: query.lectureDocumentId }
      : {}),
    ...(query.page !== undefined ? { page: query.page } : {}),
    ...(query.pageSize !== undefined ? { pageSize: query.pageSize } : {}),
  };
}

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
      query: safeRecordQuery(ctx.query),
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
        query: safeRecordQuery(ctx.query),
      });
      if ('errorCode' in result) return respondError(ctx, result.errorCode);
      return { data: result.data, meta: result.meta };
    },
    async signature(ctx: RecordContext & { params: { signatureId?: unknown }; state: { user: { id: number; accountType?: string } } }) {
      const result = await service.signatureMedia({
        userId: ctx.state.user.id,
        accountType: ctx.state.user.accountType,
        signatureId: ctx.params.signatureId,
        lectureDocumentId: ctx.query.lectureDocumentId,
        studentDocumentId: ctx.query.studentDocumentId,
      });
      if ('errorCode' in result) return respondError(ctx, result.errorCode);
      ctx.status = 200;
      ctx.type = result.mime;
      ctx.set?.('Cache-Control', 'private, no-store');
      ctx.set?.('Content-Disposition', 'inline');
      ctx.body = result.bytes;
      return ctx.body;
    },
  };
};
