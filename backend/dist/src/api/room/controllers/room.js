"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const staff_member_1 = require("../../../utils/staff-member");
const geometry_1 = require("../../../utils/geometry");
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
        if (!(0, geometry_1.isValidGeoJsonPolygon)(data.roomGeofence)) {
            return ctx.badRequest('roomGeofence must be a simple, closed GeoJSON Polygon within the size limits');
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
