import assert from 'node:assert/strict';
import test from 'node:test';
import placesController from '../src/api/places/controllers/places.ts';

function controllerFor(service: Record<string, (...args: never[]) => Promise<unknown>>) {
  return placesController({
    strapi: { service: () => service },
  } as never);
}

function context(query: Record<string, unknown>) {
  return {
    query,
    badRequest: (message: string) => ({ status: 400, message }),
  };
}

test('detect validates WGS84 query coordinates and returns all service matches', async () => {
  let received: unknown;
  const controller = controllerFor({
    detect: async (point) => {
      received = point;
      return { universities: [{ id: 1 }, { id: 2 }], branches: [{ id: 3 }] };
    },
  });

  const response = await controller.detect(context({ lat: '-15', lng: '28' }));
  assert.deepEqual(received, { latitude: -15, longitude: 28 });
  assert.deepEqual(response, {
    data: { universities: [{ id: 1 }, { id: 2 }], branches: [{ id: 3 }] },
  });

  const invalid = await controller.detect(context({ lat: '', lng: '28' }));
  assert.deepEqual(invalid, {
    status: 400,
    message: 'Valid lat and lng coordinates are required',
  });
});

test('in-bounds endpoint validates country and caps page size', async () => {
  let received: unknown;
  const controller = controllerFor({
    inBoundsUniversities: async (...args) => {
      received = args;
      return { universities: [], pagination: { page: 2, pageSize: 100 } };
    },
  });

  await controller.inBoundsUniversities(
    context({ countryId: '4', lat: '-15', lng: '28', page: '2', pageSize: '500' }),
  );
  assert.deepEqual(received, [
    4,
    { latitude: -15, longitude: 28 },
    { page: 2, pageSize: 100 },
  ]);
});

test('search rejects blank queries and forwards bounded pagination', async () => {
  let received: unknown;
  const controller = controllerFor({
    search: async (...args) => {
      received = args;
      return { universities: [], branches: [] };
    },
  });

  const invalid = await controller.search(context({ q: '   ' }));
  assert.equal((invalid as { status: number }).status, 400);

  await controller.search(context({ q: ' campus ', page: 1, pageSize: 101 }));
  assert.deepEqual(received, ['campus', { page: 1, pageSize: 100 }]);
});
