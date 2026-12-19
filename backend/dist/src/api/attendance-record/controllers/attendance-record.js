"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
function isObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
function respondError(ctx, result) {
    const status = ['STUDENT_NOT_SUBSCRIBED', 'DEVICE_BINDING_REQUIRED', 'HOST_CHECKS_REQUIRED'].includes(result.errorCode) ? 403 :
        result.errorCode === 'SESSION_EXPIRED' ? 410 :
            result.errorCode === 'DUPLICATE_CHECKIN' ||
                result.errorCode === 'PEER_CHECKIN_LIMIT' ||
                result.errorCode === 'ATTENDANCE_DISABLED'
                ? 409 :
                result.errorCode === 'SESSION_NOT_FOUND' ? 404 : 400;
    ctx.status = status;
    return {
        error: {
            status,
            code: result.errorCode,
            message: result.errorCode.replaceAll('_', ' ').toLowerCase(),
        },
    };
}
exports.default = strapi_1.factories.createCoreController('api::attendance-record.attendance-record', ({ strapi }) => {
    const service = strapi.service('api::attendance-record.attendance-record');
    return {
        async selfCheckIn(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            if (!isObject(ctx.request.body))
                return ctx.badRequest('A check-in result is required');
            const result = await service.checkIn({
                sessionDocumentId: ctx.params.documentId,
                userId: user.id,
                data: ctx.request.body,
            });
            if ('errorCode' in result)
                return respondError(ctx, result);
            return { data: result.data };
        },
        async syncCheckIns(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            if (!isObject(ctx.request.body) || !Array.isArray(ctx.request.body.events)) {
                return ctx.badRequest('An events array is required');
            }
            const result = await service.syncCheckIns({
                sessionDocumentId: ctx.params.documentId,
                userId: user.id,
                events: ctx.request.body.events,
            });
            if ('errorCode' in result)
                return respondError(ctx, result);
            return { data: result };
        },
        async peerCheckIn(ctx) {
            const user = ctx.state.user;
            if (!user)
                return ctx.unauthorized('Authentication required');
            if (!isObject(ctx.request.body))
                return ctx.badRequest('A peer check-in result is required');
            const result = await service.peerCheckIn({
                sessionDocumentId: ctx.params.documentId,
                userId: user.id,
                data: ctx.request.body,
            });
            if ('errorCode' in result)
                return respondError(ctx, result);
            return { data: result.data };
        },
    };
});
