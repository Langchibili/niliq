import type { Core } from '@strapi/strapi';
import {
  persistStrictnessUpdate,
  scopedChangeAllowed,
  validateStrictnessUpdate,
} from '../../../utils/strictness';

type StrictnessContext = {
  state: {
    user?: {
      id: number;
      accountType?: string;
      university?: number | { id: number };
      branch?: number | { id: number };
    };
  };
  params: Record<string, string>;
  request: { body?: Record<string, unknown> & { data?: unknown } };
  unauthorized: (message: string) => unknown;
  forbidden: (message: string) => unknown;
  badRequest: (message: string) => unknown;
  notFound: (message: string) => unknown;
};

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async updateUniversity(ctx: StrictnessContext) {
    if (!ctx.state.user) return ctx.unauthorized('Authentication required');
    const universityId = Number(ctx.params.universityId);
    if (!Number.isSafeInteger(universityId) || universityId <= 0) {
      return ctx.badRequest('A valid universityId is required');
    }
    const update = validateStrictnessUpdate(ctx.request.body?.data ?? ctx.request.body);
    if (!update) return ctx.badRequest('All strictness values must be boolean');

    const university = await strapi.db.query('api::university.university').findOne({
      where: { id: universityId },
      select: ['id'],
    });
    if (!university) return ctx.notFound('University not found');

    const universityRelation = ctx.state.user.university;
    const accountUniversityId =
      typeof universityRelation === 'number' ? universityRelation : universityRelation?.id;
    if (!scopedChangeAllowed(
      ctx.state.user.accountType,
      accountUniversityId,
      undefined,
      'university',
      universityId,
    )) {
      return ctx.forbidden('Cannot change another university strictness');
    }

    await persistStrictnessUpdate({
      transaction: (callback) => strapi.db.transaction(callback),
      findSetting: (where) =>
        strapi.db.query('api::admn-setting.admn-setting').findOne({ where }),
      updateSetting: (id, data) =>
        strapi.db.query('api::admn-setting.admn-setting').update({ where: { id }, data }),
      createSetting: (data) =>
        strapi.db.query('api::admn-setting.admn-setting').create({ data }),
      updateMirror: (_level, id, data) =>
        strapi.db.query('api::university.university').update({
          where: { id },
          data,
        }),
      createAudit: (data) => strapi.db.query('api::audit-log.audit-log').create({ data }),
    }, 'university', universityId, ctx.state.user.id, update);
    return { data: update };
  },

  async updateBranch(ctx: StrictnessContext) {
    if (!ctx.state.user) return ctx.unauthorized('Authentication required');
    const branchId = Number(ctx.params.branchId);
    if (!Number.isSafeInteger(branchId) || branchId <= 0) {
      return ctx.badRequest('A valid branchId is required');
    }
    const update = validateStrictnessUpdate(ctx.request.body?.data ?? ctx.request.body);
    if (!update) return ctx.badRequest('All strictness values must be boolean');

    const branch = await strapi.db.query('api::branch.branch').findOne({
      where: { id: branchId },
      select: ['id'],
      populate: { branchUniversity: { select: ['id'] } },
    });
    if (!branch) return ctx.notFound('Branch not found');

    const branchRelation = ctx.state.user.branch;
    const accountBranchId =
      typeof branchRelation === 'number' ? branchRelation : branchRelation?.id;
    const universityRelation = ctx.state.user.university;
    const accountUniversityId =
      typeof universityRelation === 'number' ? universityRelation : universityRelation?.id;
    const targetUniversityId = branch.branchUniversity?.id;
    if (!scopedChangeAllowed(
      ctx.state.user.accountType,
      accountUniversityId,
      accountBranchId,
      'branch',
      targetUniversityId ?? Number.NaN,
      branchId,
    )) {
      return ctx.forbidden('Cannot change another branch strictness');
    }

    await persistStrictnessUpdate({
      transaction: (callback) => strapi.db.transaction(callback),
      findSetting: (where) =>
        strapi.db.query('api::admn-setting.admn-setting').findOne({ where }),
      updateSetting: (id, data) =>
        strapi.db.query('api::admn-setting.admn-setting').update({ where: { id }, data }),
      createSetting: (data) =>
        strapi.db.query('api::admn-setting.admn-setting').create({ data }),
      updateMirror: (_level, id, data) =>
        strapi.db.query('api::branch.branch').update({
          where: { id },
          data,
        }),
      createAudit: (data) => strapi.db.query('api::audit-log.audit-log').create({ data }),
    }, 'branch', branchId, ctx.state.user.id, update);
    return { data: update };
  },
});
