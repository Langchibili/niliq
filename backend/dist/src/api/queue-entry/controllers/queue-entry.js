"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const queue_access_1 = require("../../../utils/queue-access");
function respond(ctx, result) {
    if (result.ok)
        return { data: result.data };
    if (result.error === 'not-found')
        return ctx.notFound('Queue or queue entry not found');
    if (result.error === 'forbidden')
        return ctx.forbidden('Student account required');
    if (result.error === 'disabled')
        return ctx.conflict('Queue management is disabled');
    if (result.error === 'closed')
        return ctx.conflict('Queue is not open');
    if (result.error === 'conflict')
        return ctx.conflict('Queue entry is already being served');
    return ctx.badRequest('Queue operation could not be completed');
}
function documentId(value) {
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}
exports.default = strapi_1.factories.createCoreController('api::queue-entry.queue-entry', ({ strapi }) => {
    const service = strapi.service('api::queue-entry.queue-entry');
    async function canManage(queueDocumentId, userId) {
        const queue = await strapi.db.query('api::queue.queue').findOne({
            where: { documentId: queueDocumentId },
            select: ['id'],
            populate: { queueBranch: { select: ['id'] } },
        });
        if (!queue)
            return { queue: null, allowed: false };
        const access = await (0, queue_access_1.findQueueEditorAccess)(strapi, userId);
        return {
            queue,
            allowed: (0, queue_access_1.canManageQueue)(access, queue.queueBranch?.id),
        };
    }
    return {
        async entries(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            const queueDocumentId = documentId(ctx.params?.documentId);
            if (!queueDocumentId)
                return ctx.badRequest('A valid queue documentId is required');
            const access = await canManage(queueDocumentId, user.id);
            if (!access.queue)
                return ctx.notFound('Queue not found');
            if (!access.allowed)
                return ctx.forbidden('Queue administrator access required');
            const rawQuery = ctx.query ?? {};
            const rawPage = rawQuery['pagination[page]'];
            const rawPageSize = rawQuery['pagination[pageSize]'];
            const page = typeof rawPage === 'number' ? rawPage : Number(rawPage ?? 1);
            const pageSize = typeof rawPageSize === 'number' ? rawPageSize : Number(rawPageSize ?? 100);
            return respond(ctx, await service.entries({
                queueDocumentId,
                page: Number.isFinite(page) ? page : 1,
                pageSize: Number.isFinite(pageSize) ? pageSize : 100,
            }));
        },
        async join(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            const queueDocumentId = documentId(ctx.params?.documentId);
            if (!queueDocumentId)
                return ctx.badRequest('A valid queue documentId is required');
            return respond(ctx, await service.join({ queueDocumentId, userId: user.id }));
        },
        async position(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            const queueDocumentId = documentId(ctx.params?.documentId);
            if (!queueDocumentId)
                return ctx.badRequest('A valid queue documentId is required');
            return respond(ctx, await service.position({ queueDocumentId, userId: user.id }));
        },
        async next(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            const queueDocumentId = documentId(ctx.params?.documentId);
            if (!queueDocumentId)
                return ctx.badRequest('A valid queue documentId is required');
            const access = await canManage(queueDocumentId, user.id);
            if (!access.queue)
                return ctx.notFound('Queue not found');
            if (!access.allowed)
                return ctx.forbidden('Queue administrator access required');
            return respond(ctx, await service.next({ queueDocumentId }));
        },
        async done(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            const entryDocumentId = documentId(ctx.params?.documentId);
            if (!entryDocumentId)
                return ctx.badRequest('A valid queue-entry documentId is required');
            const entry = await strapi.db.query('api::queue-entry.queue-entry').findOne({
                where: { documentId: entryDocumentId },
                select: ['id'],
                populate: {
                    queueEntryQueue: {
                        select: ['id', 'documentId'],
                        populate: { queueBranch: { select: ['id'] } },
                    },
                },
            });
            if (!entry?.queueEntryQueue)
                return ctx.notFound('Queue entry not found');
            const access = await (0, queue_access_1.findQueueEditorAccess)(strapi, user.id);
            if (!(0, queue_access_1.canManageQueue)(access, entry.queueEntryQueue.queueBranch?.id)) {
                return ctx.forbidden('Queue administrator access required');
            }
            const staff = await strapi.db.query('api::staff-member.staff-member').findOne({
                where: { staffMemberUser: { id: user.id } },
                select: ['id'],
            });
            return respond(ctx, await service.done({
                entryDocumentId,
                queueDocumentId: entry.queueEntryQueue.documentId,
                servedById: staff?.id,
            }));
        },
    };
});
