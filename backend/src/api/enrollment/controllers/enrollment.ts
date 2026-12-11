import type { Core } from '@strapi/strapi';
import {
  EnrollmentError,
  finalizeEnrollment,
  getEnrollmentDraft,
  saveEnrollmentDraft,
} from '../services/enrollment';
import type { EnrollmentPrincipal } from '../../../utils/enrollment-auth';

type EnrollmentContext = {
  request: { body?: Record<string, unknown> };
  state: { enrollment?: EnrollmentPrincipal };
  badRequest: (message: string) => unknown;
  unauthorized: (message: string) => unknown;
};

function principal(ctx: EnrollmentContext) {
  if (!ctx.state.enrollment) throw new EnrollmentError('Enrollment authentication is required', 'not-found');
  return ctx.state.enrollment;
}

function errorResponse(ctx: EnrollmentContext, error: unknown) {
  if (!(error instanceof EnrollmentError)) throw error;
  if (error.code === 'not-found') return ctx.unauthorized(error.message);
  return ctx.badRequest(error.message);
}

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async me(ctx: EnrollmentContext) {
    try {
      return { data: await getEnrollmentDraft(strapi, principal(ctx).id) };
    } catch (error) {
      return errorResponse(ctx, error);
    }
  },

  async save(ctx: EnrollmentContext) {
    try {
      const body = ctx.request.body ?? {};
      return {
        data: await saveEnrollmentDraft(strapi, principal(ctx).id, body.data),
      };
    } catch (error) {
      return errorResponse(ctx, error);
    }
  },

  async finalize(ctx: EnrollmentContext) {
    try {
      const body = ctx.request.body ?? {};
      return {
        data: await finalizeEnrollment(strapi, {
          pendingId: principal(ctx).id,
          faceVector: body.faceVector,
          faceModel: body.faceModel,
        }),
      };
    } catch (error) {
      return errorResponse(ctx, error);
    }
  },
});
