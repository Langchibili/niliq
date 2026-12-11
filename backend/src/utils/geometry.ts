type Position = [number, number];

const MAX_RING_POSITIONS = 1_001;
const MAX_BOUNDARY_SPAN_METERS = 20_000;
const GEOMETRY_EPSILON = 1e-10;

function orientation(a: Position, b: Position, c: Position): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function onSegment(a: Position, b: Position, point: Position): boolean {
  return (
    Math.min(a[0], b[0]) - GEOMETRY_EPSILON <= point[0] &&
    point[0] <= Math.max(a[0], b[0]) + GEOMETRY_EPSILON &&
    Math.min(a[1], b[1]) - GEOMETRY_EPSILON <= point[1] &&
    point[1] <= Math.max(a[1], b[1]) + GEOMETRY_EPSILON
  );
}

function segmentsIntersect(a: Position, b: Position, c: Position, d: Position): boolean {
  const first = orientation(a, b, c);
  const second = orientation(a, b, d);
  const third = orientation(c, d, a);
  const fourth = orientation(c, d, b);

  if (
    ((first > GEOMETRY_EPSILON && second < -GEOMETRY_EPSILON) ||
      (first < -GEOMETRY_EPSILON && second > GEOMETRY_EPSILON)) &&
    ((third > GEOMETRY_EPSILON && fourth < -GEOMETRY_EPSILON) ||
      (third < -GEOMETRY_EPSILON && fourth > GEOMETRY_EPSILON))
  ) {
    return true;
  }

  return (
    (Math.abs(first) <= GEOMETRY_EPSILON && onSegment(a, b, c)) ||
    (Math.abs(second) <= GEOMETRY_EPSILON && onSegment(a, b, d)) ||
    (Math.abs(third) <= GEOMETRY_EPSILON && onSegment(c, d, a)) ||
    (Math.abs(fourth) <= GEOMETRY_EPSILON && onSegment(c, d, b))
  );
}

function selfIntersects(ring: Position[]): boolean {
  const segmentCount = ring.length - 1;
  for (let first = 0; first < segmentCount; first += 1) {
    for (let second = first + 1; second < segmentCount; second += 1) {
      if (second === first + 1 || (first === 0 && second === segmentCount - 1)) continue;
      if (segmentsIntersect(ring[first], ring[first + 1], ring[second], ring[second + 1])) {
        return true;
      }
    }
  }
  return false;
}

function hasArea(ring: Position[]): boolean {
  let twiceArea = 0;
  for (let index = 0; index < ring.length - 1; index += 1) {
    twiceArea +=
      ring[index][0] * ring[index + 1][1] -
      ring[index + 1][0] * ring[index][1];
  }
  return Math.abs(twiceArea) > GEOMETRY_EPSILON;
}

function distanceMeters(first: Position, second: Position): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(second[1] - first[1]);
  const longitudeDelta = radians(second[0] - first[0]);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(first[1])) *
      Math.cos(radians(second[1])) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function distanceToSegmentMeters(point: Position, start: Position, end: Position): number {
  const metersPerDegree = 111_320;
  const longitudeScale = metersPerDegree * Math.cos((point[1] * Math.PI) / 180);
  const startX = (start[0] - point[0]) * longitudeScale;
  const startY = (start[1] - point[1]) * metersPerDegree;
  const endX = (end[0] - point[0]) * longitudeScale;
  const endY = (end[1] - point[1]) * metersPerDegree;
  const segmentX = endX - startX;
  const segmentY = endY - startY;
  const lengthSquared = segmentX * segmentX + segmentY * segmentY;
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, -(startX * segmentX + startY * segmentY) / lengthSquared));
  return Math.hypot(startX + projection * segmentX, startY + projection * segmentY);
}

function geoJsonRing(value: unknown): Position[] | undefined {
  if (
    !Array.isArray(value) ||
    value.length < 4 ||
    value.length > MAX_RING_POSITIONS
  ) {
    return undefined;
  }
  const validPoints = value.every(
    (point: unknown) =>
      Array.isArray(point) &&
      point.length === 2 &&
      typeof point[0] === 'number' &&
      Number.isFinite(point[0]) &&
      point[0] >= -180 &&
      point[0] <= 180 &&
      typeof point[1] === 'number' &&
      Number.isFinite(point[1]) &&
      point[1] >= -90 &&
      point[1] <= 90,
  );
  if (!validPoints) return undefined;

  const ring = value as Position[];
  const first = ring[0];
  const last = ring[ring.length - 1];
  const uniquePoints = new Set(
    ring.slice(0, -1).map(([longitude, latitude]) => `${longitude},${latitude}`),
  );
  return first[0] === last[0] &&
    first[1] === last[1] &&
    uniquePoints.size >= 3 &&
    hasArea(ring) &&
    !selfIntersects(ring)
    ? ring
    : undefined;
}

function pointInRing(point: Position, ring: Position[]): boolean {
  let inside = false;
  for (let current = 0, previous = ring.length - 2; current < ring.length - 1; previous = current, current += 1) {
    const start = ring[previous];
    const end = ring[current];
    if (distanceToSegmentMeters(point, start, end) <= 0.1) return true;

    const crossesLatitude = (start[1] > point[1]) !== (end[1] > point[1]);
    if (
      crossesLatitude &&
      point[0] < ((end[0] - start[0]) * (point[1] - start[1])) / (end[1] - start[1]) + start[0]
    ) {
      inside = !inside;
    }
  }
  return inside;
}

export function isPointInGeoJsonPolygon(
  polygonValue: unknown,
  longitude: number,
  latitude: number,
  marginMeters = 0,
): boolean {
  if (
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180 ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(marginMeters) ||
    marginMeters < 0
  ) {
    return false;
  }
  if (!polygonValue || typeof polygonValue !== 'object') return false;

  const polygon = polygonValue as { type?: unknown; coordinates?: unknown };
  if (
    polygon.type !== 'Polygon' ||
    !Array.isArray(polygon.coordinates) ||
    polygon.coordinates.length === 0
  ) {
    return false;
  }

  const rings = polygon.coordinates.map(geoJsonRing);
  if (rings.some((ring) => ring === undefined)) return false;
  const validRings = rings as Position[][];
  const point: Position = [longitude, latitude];
  const outerRing = validRings[0];
  if (validRings.slice(1).some((hole) => pointInRing(point, hole))) return false;
  if (pointInRing(point, outerRing)) return true;
  return (
    marginMeters > 0 &&
    outerRing.some(
      (start, index) =>
        index < outerRing.length - 1 &&
        distanceToSegmentMeters(point, start, outerRing[index + 1]) <= marginMeters,
    )
  );
}

function validRing(value: unknown): value is Position[] {
  if (!Array.isArray(value) || value.length < 4 || value.length > MAX_RING_POSITIONS) {
    return false;
  }

  const validPoints = value.every(
    (point: unknown) =>
      Array.isArray(point) &&
      point.length === 2 &&
      typeof point[0] === 'number' &&
      Number.isFinite(point[0]) &&
      point[0] >= -180 &&
      point[0] <= 180 &&
      typeof point[1] === 'number' &&
      Number.isFinite(point[1]) &&
      point[1] >= -90 &&
      point[1] <= 90,
  );
  if (!validPoints) return false;

  const ring = value as Position[];
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) return false;

  const uniquePoints = new Set(ring.slice(0, -1).map(([longitude, latitude]) => `${longitude},${latitude}`));
  if (uniquePoints.size < 3 || !hasArea(ring) || selfIntersects(ring)) return false;

  const longitudes = ring.map(([longitude]) => longitude);
  const latitudes = ring.map(([, latitude]) => latitude);
  const southwest: Position = [Math.min(...longitudes), Math.min(...latitudes)];
  const northeast: Position = [Math.max(...longitudes), Math.max(...latitudes)];
  return distanceMeters(southwest, northeast) <= MAX_BOUNDARY_SPAN_METERS;
}

export function isValidGeoJsonPolygon(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const polygon = value as { type?: unknown; coordinates?: unknown };
  return (
    polygon.type === 'Polygon' &&
    Array.isArray(polygon.coordinates) &&
    polygon.coordinates.length > 0 &&
    polygon.coordinates.every(validRing)
  );
}
