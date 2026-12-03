"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const staff_member_1 = require("../../../utils/staff-member");
function isPolygonBoundary(value) {
    if (!value ||
        typeof value !== 'object' ||
        !('type' in value) ||
        !('coordinates' in value)) {
        return false;
    }
    if (value.type !== 'Polygon' ||
        !Array.isArray(value.coordinates) ||
        value.coordinates.length === 0) {
        return false;
    }
    return value.coordinates.every((ring) => {
        if (!Array.isArray(ring) || ring.length < 4) {
            return false;
        }
        const pointsAreValid = ring.every((point) => Array.isArray(point) &&
            point.length === 2 &&
            point.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate)));
        if (!pointsAreValid) {
            return false;
        }
        const first = ring[0];
        const last = ring[ring.length - 1];
        if (!Array.isArray(first) || !Array.isArray(last)) {
            return false;
        }
        return first[0] === last[0] && first[1] === last[1];
    });
}
exports.default = strapi_1.factories.createCoreController('api::room.room', ({ strapi }) => ({
    async create(ctx) {
        const userId = ctx.state.user?.id;
        if (!userId) {
            return ctx.unauthorized('Authentication required');
        }
        const staffMember = await (0, staff_member_1.findStaffMemberAccess)(strapi, userId);
        if (!staffMember || (!staffMember.isAppAdmin && !staffMember.isLecturer)) {
            return ctx.forbidden('Only an app admin or lecturer can create a room');
        }
        const body = ctx.request.body ?? {};
        const data = body.data ?? {};
        if (!isPolygonBoundary(data.roomGeofence)) {
            return ctx.badRequest('roomGeofence must be a closed GeoJSON Polygon');
        }
        ctx.request.body = {
            ...body,
            data: {
                ...data,
                roomCreatedBy: staffMember.id,
            },
        };
        return super.create(ctx);
    },
}));
