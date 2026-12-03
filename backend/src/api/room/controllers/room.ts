import { factories } from '@strapi/strapi';
import { findStaffMemberAccess } from '../../../utils/staff-member';

function isPolygonBoundary(value: unknown): boolean {
  if (
    !value ||
    typeof value !== 'object' ||
    !('type' in value) ||
    !('coordinates' in value)
  ) {
    return false;
  }

  if (
    value.type !== 'Polygon' ||
    !Array.isArray(value.coordinates) ||
    value.coordinates.length === 0
  ) {
    return false;
  }

  return value.coordinates.every((ring: unknown) => {
    if (!Array.isArray(ring) || ring.length < 4) {
      return false;
    }

    const pointsAreValid = ring.every(
      (point: unknown) =>
        Array.isArray(point) &&
        point.length === 2 &&
        point.every(
          (coordinate: unknown) =>
            typeof coordinate === 'number' && Number.isFinite(coordinate),
        ),
    );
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
