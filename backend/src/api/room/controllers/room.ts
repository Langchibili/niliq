import { factories } from '@strapi/strapi';
import { findStaffMemberAccess } from '../../../utils/staff-member';
import { isValidGeoJsonPolygon } from '../../../utils/geometry';

export default factories.createCoreController('api::room.room', ({ strapi }) => ({
  async create(ctx) {
    const userId = ctx.state.user?.id;
    if (!userId) {
      return ctx.unauthorized('Authentication required');
    }

    const staffMember = await findStaffMemberAccess(strapi, userId);
    if (!staffMember || (!staffMember.isAppAdmin && !staffMember.isLecturer)) {
      return ctx.forbidden('Only an app admin or lecturer can create a room');
    }

    const body = ctx.request.body ?? {};
    const data = body.data ?? {};
    if (!isValidGeoJsonPolygon(data.roomGeofence)) {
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
