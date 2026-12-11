"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const queue_access_1 = require("../../../utils/queue-access");
const queue_validation_1 = require("../../../utils/queue-validation");
exports.default = strapi_1.factories.createCoreController('api::queue.queue', ({ strapi }) => ({
    async create(ctx) {
        const userId = ctx.state.user?.id;
        if (!userId)
            return ctx.unauthorized('Authentication required');
        const body = ctx.request.body ?? {};
        const data = (body.data ?? body);
        const validated = (0, queue_validation_1.validateQueuePayload)(data.queueTitle, data.queueRequirements);
        if (!validated.valid)
            return ctx.badRequest(validated.message);
        const branchId = await (0, queue_access_1.resolveRelationId)(strapi, 'api::branch.branch', data.queueBranch);
        const access = await (0, queue_access_1.findQueueEditorAccess)(strapi, userId);
        if (!(0, queue_access_1.canManageQueue)(access, branchId)) {
            return ctx.forbidden('Only the queue admin for this branch or an app admin may create a queue');
        }
        data.queueTitle = validated.title;
        data.queueRequirements = validated.requirements;
        ctx.request.body = { data };
        ctx.query.populate = ['queueRequirements', 'queueBranch', 'queueEntries'];
        return super.create(ctx);
    },
    async update(ctx) {
        const userId = ctx.state.user?.id;
        if (!userId)
            return ctx.unauthorized('Authentication required');
        const queue = await strapi.db.query('api::queue.queue').findOne({
            where: { documentId: ctx.params.documentId },
            select: ['id', 'queueTitle'],
            populate: {
                queueBranch: { select: ['id'] },
                queueRequirements: true,
            },
        });
        if (!queue)
            return ctx.notFound('Queue not found');
        const access = await (0, queue_access_1.findQueueEditorAccess)(strapi, userId);
        if (!(0, queue_access_1.canManageQueue)(access, queue.queueBranch?.id)) {
            return ctx.forbidden('Only the queue admin for this branch or an app admin may edit a queue');
        }
        const body = ctx.request.body ?? {};
        const data = (body.data ?? body);
        if ('queueTitle' in data || 'queueRequirements' in data) {
            const validated = (0, queue_validation_1.validateQueuePayload)(data.queueTitle ?? queue.queueTitle, 'queueRequirements' in data
                ? data.queueRequirements
                : (queue.queueRequirements ?? []).map((item) => ({ text: item.text })));
            if (!validated.valid)
                return ctx.badRequest(validated.message);
            if ('queueTitle' in data)
                data.queueTitle = validated.title;
            if ('queueRequirements' in data)
                data.queueRequirements = validated.requirements;
        }
        if ('queueBranch' in data) {
            const newBranchId = await (0, queue_access_1.resolveRelationId)(strapi, 'api::branch.branch', data.queueBranch);
            if (!access.isAppAdmin && newBranchId !== queue.queueBranch?.id) {
                return ctx.forbidden('A queue admin cannot move a queue to another branch');
            }
        }
        ctx.request.body = { data };
        ctx.query.populate = ['queueRequirements', 'queueBranch', 'queueEntries'];
        return super.update(ctx);
    },
    async find(ctx) {
        ctx.query.populate = ['queueRequirements', 'queueBranch'];
        const response = await super.find(ctx);
        const data = Array.isArray(response.data) ? response.data : [];
        for (const queue of data) {
            if (queue && typeof queue === 'object' && !Array.isArray(queue)) {
                const row = queue;
                if (row.queueRequirements == null)
                    row.queueRequirements = [];
            }
        }
        return response;
    },
    async findOne(ctx) {
        ctx.query.populate = ['queueRequirements', 'queueBranch'];
        const response = await super.findOne(ctx);
        const data = response.data;
        if (data && typeof data === 'object' && !Array.isArray(data)) {
            const row = data;
            if (row.queueRequirements == null)
                row.queueRequirements = [];
        }
        return response;
    },
}));
