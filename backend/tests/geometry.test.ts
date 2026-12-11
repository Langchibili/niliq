import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isPointInGeoJsonPolygon,
  isValidGeoJsonPolygon,
} from '../src/utils/geometry.ts';

test('accepts a closed, bounded room polygon', () => {
  assert.equal(isValidGeoJsonPolygon({
    type: 'Polygon',
    coordinates: [[[28.2, -15.4], [28.2001, -15.4], [28.2001, -15.4001], [28.2, -15.4]]],
  }), true);
});

test('rejects open, degenerate and self-intersecting polygons', () => {
  assert.equal(isValidGeoJsonPolygon({
    type: 'Polygon',
    coordinates: [[[0, 0], [1, 0], [1, 1]]],
  }), false);
  assert.equal(isValidGeoJsonPolygon({
    type: 'Polygon',
    coordinates: [[[0, 0], [1, 0], [2, 0], [0, 0]]],
  }), false);
  assert.equal(isValidGeoJsonPolygon({
    type: 'Polygon',
    coordinates: [[[0, 0], [1, 1], [0, 1], [1, 0], [0, 0]]],
  }), false);
});

test('rejects invalid coordinates and boundaries over 20 kilometres', () => {
  assert.equal(isValidGeoJsonPolygon({
    type: 'Polygon',
    coordinates: [[[181, 0], [181, 1], [180, 1], [181, 0]]],
  }), false);
  assert.equal(isValidGeoJsonPolygon({
    type: 'Polygon',
    coordinates: [[[0, 0], [0.3, 0], [0.3, 0.3], [0, 0]]],
  }), false);
});

test('point-in-polygon includes boundaries and only the configured outside margin', () => {
  const polygon = {
    type: 'Polygon',
    coordinates: [[[28, -15], [28.001, -15], [28.001, -15.001], [28, -15.001], [28, -15]]],
  };
  assert.equal(isPointInGeoJsonPolygon(polygon, 28.0005, -15.0005), true);
  assert.equal(isPointInGeoJsonPolygon(polygon, 28, -15.0005), true);
  assert.equal(isPointInGeoJsonPolygon(polygon, 28.0015, -15.0005, 100), true);
  assert.equal(isPointInGeoJsonPolygon(polygon, 28.0015, -15.0005, 20), false);
});

test('point-in-polygon excludes holes and rejects malformed geometry', () => {
  const polygonWithHole = {
    type: 'Polygon',
    coordinates: [
      [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]],
      [[0.4, 0.4], [0.6, 0.4], [0.6, 0.6], [0.4, 0.6], [0.4, 0.4]],
    ],
  };
  assert.equal(isPointInGeoJsonPolygon(polygonWithHole, 0.2, 0.2), true);
  assert.equal(isPointInGeoJsonPolygon(polygonWithHole, 0.5, 0.5), false);
  assert.equal(isPointInGeoJsonPolygon({ type: 'LineString', coordinates: [] }, 0, 0), false);
});

test('five known fixture coordinates cover a shared site, boundary, margin, and outside points', () => {
  const sharedCampus = {
    type: 'Polygon',
    coordinates: [[[28, -15], [28.001, -15], [28.001, -15.001], [28, -15.001], [28, -15]]],
  };
  const sites = [
    { name: 'University A', polygon: sharedCampus },
    { name: 'University B', polygon: sharedCampus },
    { name: 'Shared building branch', polygon: sharedCampus },
  ];
  const coordinates = [
    { name: 'shared-building center', longitude: 28.0005, latitude: -15.0005, expected: 3 },
    { name: 'campus boundary', longitude: 28, latitude: -15.0005, expected: 3 },
    { name: 'inside 100m margin', longitude: 28.0015, latitude: -15.0005, expected: 3 },
    { name: 'outside 100m margin', longitude: 28.002, latitude: -15.0005, expected: 0 },
    { name: 'different site', longitude: 29, latitude: -15, expected: 0 },
  ];

  for (const coordinate of coordinates) {
    const matches = sites.filter((site) =>
      isPointInGeoJsonPolygon(
        site.polygon,
        coordinate.longitude,
        coordinate.latitude,
        100,
      ),
    );
    assert.equal(matches.length, coordinate.expected, coordinate.name);
  }
});
