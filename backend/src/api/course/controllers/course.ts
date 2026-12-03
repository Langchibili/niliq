import { factories } from '@strapi/strapi';
import { findStaffMemberAccess } from '../../../utils/staff-member';

export default factories.createCoreController('api::course.course', ({ strapi }) => ({
  async create(ctx) {
    const userId = ctx.state.user?.id;
    if (!userId) {
      return ctx.unauthorized('Authentication required');
    }

    const staffMember = await findStaffMemberAccess(strapi, userId);
    if (!staffMember || (!staffMember.isAppAdmin && !staffMember.isLecturer)) {
      return ctx.forbidden('Only an app admin or lecturer can create a course');
    }

    const body = ctx.request.body ?? {};
    const data = body.data ?? {};
    const courseProgramInput = data.courseProgram;
    const connectedPrograms = courseProgramInput?.connect;
    const firstConnectedProgram = Array.isArray(connectedPrograms)
      ? connectedPrograms[0]
      : connectedPrograms;
    const courseProgramRelationDocumentId =
      typeof firstConnectedProgram === 'string'
        ? firstConnectedProgram
        : firstConnectedProgram?.documentId;
    const courseProgramId =
      typeof courseProgramInput === 'number' ? courseProgramInput : undefined;
    const courseProgramDocumentId =
      typeof courseProgramInput === 'string'
        ? courseProgramInput
        : courseProgramInput?.documentId ?? courseProgramRelationDocumentId;
    const courseProgram = courseProgramId
      ? { id: courseProgramId }
      : courseProgramDocumentId
        ? await strapi.db.query('api::program.program').findOne({
            where: { documentId: courseProgramDocumentId },
            select: ['id'],
          })
        : null;

    if (!data.courseCode || !data.courseYear || !courseProgram) {
      return super.create(ctx);
    }

    const duplicate = await strapi.db.query('api::course.course').findOne({
      where: {
        courseCode: data.courseCode,
        courseYear: data.courseYear,
        courseProgram: { id: courseProgram.id },
      },
      select: ['id'],
    });

    if (duplicate) {
      return ctx.badRequest('A course with this code, year, and program already exists');
    }

    return super.create(ctx);
  },

  async update(ctx) {
    const userId = ctx.state.user?.id;
    if (!userId) {
      return ctx.unauthorized('Authentication required');
    }

    const staffMember = await findStaffMemberAccess(strapi, userId);
    if (!staffMember?.isAppAdmin) {
      return ctx.forbidden('Only an app admin can edit a course');
    }

    return super.update(ctx);
  },

  async delete(ctx) {
    const userId = ctx.state.user?.id;
    if (!userId) {
      return ctx.unauthorized('Authentication required');
    }

    const staffMember = await findStaffMemberAccess(strapi, userId);
    if (!staffMember?.isAppAdmin) {
      return ctx.forbidden('Only an app admin can delete a course');
    }

    return super.delete(ctx);
  },
}));
