import type { Core } from '@strapi/strapi';

type PlacesContext = {
  query: Record<string, unknown>;
  badRequest: (message: string) => unknown;
};

function numericValue(value: unknown): number | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function coordinatePair(query: Record<string, unknown>) {
  const latitude = numericValue(query.lat);
  const longitude = numericValue(query.lng);
  if (
    latitude === undefined ||
    longitude === undefined ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return undefined;
  }
  return { latitude, longitude };
}

function positiveInteger(value: unknown, fallback: number): number | undefined {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function pagination(query: Record<string, unknown>) {
  const page = positiveInteger(query.page, 1);
  const requestedSize = positiveInteger(query.pageSize, 25);
  if (page === undefined || requestedSize === undefined) return undefined;
  return { page, pageSize: Math.min(requestedSize, 100) };
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const places = strapi.service('api::places.places');

  return {
    async detect(ctx: PlacesContext) {
      const point = coordinatePair(ctx.query);
      if (!point) return ctx.badRequest('Valid lat and lng coordinates are required');
      return { data: await places.detect(point) };
    },

    async inBoundsUniversities(ctx: PlacesContext) {
      const point = coordinatePair(ctx.query);
      const countryId = positiveInteger(ctx.query.countryId, 0);
      const page = pagination(ctx.query);
      if (!point || !countryId || !page) {
        return ctx.badRequest('Valid countryId, lat, lng and pagination values are required');
      }
      return { data: await places.inBoundsUniversities(countryId, point, page) };
    },

    async search(ctx: PlacesContext) {
      const query = typeof ctx.query.q === 'string' ? ctx.query.q.trim() : '';
      const page = pagination(ctx.query);
      if (!query || query.length > 100 || !page) {
        return ctx.badRequest('A query of 1-100 characters and valid pagination values are required');
      }
      return { data: await places.search(query, page) };
    },
  };
};
