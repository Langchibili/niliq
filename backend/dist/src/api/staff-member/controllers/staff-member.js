"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const user_lifecycle_1 = require("../../../utils/user-lifecycle");
exports.default = strapi_1.factories.createCoreController('api::staff-member.staff-member', ({ strapi }) => {
    async function connectMatchingUser(data, email) {
        if ('staffMemberUser' in data || typeof email !== 'string')
            return;
        const normalizedEmail = (0, user_lifecycle_1.normalizeEmail)(email);
        if (typeof normalizedEmail !== 'string' || !normalizedEmail)
            return;
        if (typeof data.staffMemberEmail === 'string') {
            data.staffMemberEmail = normalizedEmail;
        }
        const user = await strapi.db.query('plugin::users-permissions.user').findOne({
            where: { email: normalizedEmail },
            select: ['id', 'documentId'],
        });
        if (typeof user?.documentId === 'string') {
            data.staffMemberUser = { connect: [{ documentId: user.documentId }] };
        }
    }
    async function requestData(ctx) {
        const body = ctx.request.body ?? {};
        const data = (body.data ?? body);
        await connectMatchingUser(data, data.staffMemberEmail);
        ctx.request.body = { data };
    }
    return {
        async create(ctx) {
            await requestData(ctx);
            return super.create(ctx);
        },
        async update(ctx) {
            const body = ctx.request.body ?? {};
            const data = (body.data ?? body);
            if (!('staffMemberUser' in data)) {
                const existing = await strapi.db.query('api::staff-member.staff-member').findOne({
                    where: { documentId: ctx.params.documentId },
                    select: ['staffMemberEmail'],
                    populate: { staffMemberUser: { select: ['id'] } },
                });
                if (!existing?.staffMemberUser) {
                    await connectMatchingUser(data, data.staffMemberEmail ?? existing?.staffMemberEmail);
                }
            }
            ctx.request.body = { data };
            return super.update(ctx);
        },
    };
});
