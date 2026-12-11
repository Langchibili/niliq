import assert from 'node:assert/strict';
import test from 'node:test';
import createPlacesService from '../src/api/places/services/places.ts';

const polygon = {
  type: 'Polygon',
  coordinates: [[[28, -15], [28.001, -15], [28.001, -15.001], [28, -15.001], [28, -15]]],
};

function placeService(queryPages: Record<string, unknown[][]>) {
  const calls: Array<{ uid: string; params: Record<string, unknown> }> = [];
  const strapi = {
    db: {
      query(uid: string) {
        return {
          findMany: async (params: Record<string, unknown>) => {
            calls.push({ uid, params });
            const pages = queryPages[uid] ?? [];
            const start = Number(params.start ?? 0);
            const limit = Number(params.limit ?? pages.length);
            return pages.slice(start, start + limit);
          },
        };
      },
    },
  } as never;
  return { service: createPlacesService({ strapi }), calls };
}

test('detection scans beyond the former 100-record limit for shared-site matches', async () => {
  const universities = Array.from({ length: 205 }, (_, index) => ({
    id: index + 1,
    universityName: `University ${index + 1}`,
    universityGeofence: polygon,
    universityCountry: { id: 1 },
  }));
  const { service, calls } = placeService({
    'api::university.university': universities,
    'api::branch.branch': [],
    'api::admn-setting.admn-setting': [],
  });

  const result = await service.detect({ longitude: 28.0005, latitude: -15.0005 });

  assert.equal(result.universities.length, 205);
  assert.deepEqual(result.universities[0], { id: 1, name: 'University 1' });
  assert.equal(calls.filter((call) => call.uid === 'api::university.university').length, 3);
  assert.deepEqual(
    calls
      .filter((call) => call.uid === 'api::university.university')
      .map((call) => call.params.start),
    [0, 100, 200],
  );
});

test('in-bounds pagination computes exact totals beyond the former 1000-record limit', async () => {
  const universities = Array.from({ length: 1_005 }, (_, index) => ({
    id: index + 1,
    universityName: `University ${index + 1}`,
    universityGeofence: polygon,
    universityCountry: { id: 4 },
  }));
  const { service, calls } = placeService({
    'api::university.university': universities,
    'api::admn-setting.admn-setting': [],
  });

  const result = await service.inBoundsUniversities(
    4,
    { longitude: 28.0005, latitude: -15.0005 },
    { page: 11, pageSize: 100 },
  );

  assert.equal(result.universities.length, 5);
  assert.deepEqual(result.universities[0], { id: 1_001, name: 'University 1001' });
  assert.deepEqual(result.pagination, {
    page: 11,
    pageSize: 100,
    pageCount: 11,
    total: 1_005,
  });
  assert.equal(calls.filter((call) => call.uid === 'api::university.university').length, 11);
});
