"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const queue_access_1 = require("../../../utils/queue-access");
function respond(ctx, result) {
    if (result.ok)
        return { data: result.data };
    if (result.error === 'not-found')
        return ctx.notFound('Student account not found');
    return ctx.forbidden('Verify the account email before requesting data deletion');
}
exports.default = strapi_1.factories.createCoreController('api::student.student', ({ strapi }) => {
    const service = strapi.service('api::student.student');
    return {
        async requestSensitiveDataDeletion(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            return respond(ctx, await service.requestSensitiveDataDeletion(user.id));
        },
        async withdraw(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            const documentId = ctx.params?.documentId?.trim();
            if (!documentId)
                return ctx.badRequest('A valid student documentId is required');
            const [student, actor] = await Promise.all([
                strapi.db.query('api::student.student').findOne({
                    where: { documentId },
                    select: ['id'],
                    populate: {
                        studentBranch: { select: ['id'] },
                        studentUniversity: { select: ['id'] },
                    },
                }),
                strapi.db.query('plugin::users-permissions.user').findOne({
                    where: { id: user.id },
                    select: ['accountType'],
                    populate: {
                        branch: { select: ['id'] },
                        university: { select: ['id'] },
                    },
                }),
            ]);
            if (!student)
                return ctx.notFound('Student account not found');
            const allowed = actor?.accountType === 'appAdmin' ||
                (actor?.accountType === 'universityAdmin' &&
                    (0, queue_access_1.relationId)(actor.university) === (0, queue_access_1.relationId)(student.studentUniversity)) ||
                (actor?.accountType === 'branchAdmin' &&
                    (0, queue_access_1.relationId)(actor.branch) === (0, queue_access_1.relationId)(student.studentBranch));
            if (!allowed)
                return ctx.forbidden('Administrator scope does not include this student');
            return respond(ctx, await service.markStudentWithdrawn({ documentId, actorId: user.id }));
        },
    };
});
