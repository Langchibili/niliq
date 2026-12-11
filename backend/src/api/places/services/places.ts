import type { Core } from '@strapi/strapi';
import { isPointInGeoJsonPolygon } from '../../../utils/geometry';
import { resolveSettingsRows, type SettingsRow } from '../../../utils/settings-resolver';

type Point = { latitude: number; longitude: number };
type Pagination = { page: number; pageSize: number };
type Relation = { id: number; [key: string]: unknown } | number | null | undefined;

function relationId(value: Relation): number | undefined {
  if (typeof value === 'number') return value;
  return value?.id;
}

async function findAllPages<T>(
  findMany: (params: Record<string, unknown>) => Promise<T[]>,
  params: Record<string, unknown>,
): Promise<T[]> {
  const pageSize = 100;
  const results: T[] = [];
  let start = 0;
  while (true) {
    const page = await findMany({
      ...params,
      orderBy: { id: 'asc' },
      start,
      limit: pageSize,
    });
    results.push(...page);
    if (page.length < pageSize) return results;
    start += page.length;
  }
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const settingsQuery = strapi.db.query('api::admn-setting.admn-setting');
  const universityQuery = strapi.db.query('api::university.university');
  const branchQuery = strapi.db.query('api::branch.branch');

  async function geofenceSettings(): Promise<SettingsRow[]> {
    return (await findAllPages(settingsQuery.findMany.bind(settingsQuery), {
      where: { admnSettingKey: 'geofenceMarginMeters' },
    })) as SettingsRow[];
  }

  function marginFor(
    rows: SettingsRow[],
    ids: { countryId?: number; universityId?: number; branchId?: number },
  ): number {
    const settings = resolveSettingsRows(rows, ids);
    const margin = settings.geofenceMarginMeters.value;
    if (typeof margin !== 'number' || margin < 50 || margin > 100) {
      throw new Error('Configured geofence margin must be between 50 and 100 metres');
    }
    return margin;
  }

  function isInBounds(polygon: unknown, point: Point, margin: number): boolean {
    return isPointInGeoJsonPolygon(polygon, point.longitude, point.latitude, margin);
  }

  return {
    async detect(point: Point) {
      const [universities, branches, settings] = await Promise.all([
        findAllPages(universityQuery.findMany.bind(universityQuery), {
          select: ['id', 'universityName', 'universityGeofence'],
          populate: { universityCountry: { select: ['id'] } },
        }),
        findAllPages(branchQuery.findMany.bind(branchQuery), {
          select: ['id', 'branchName', 'branchGeofence'],
          populate: {
            branchUniversity: {
              select: ['id', 'universityName'],
              populate: { universityCountry: { select: ['id'] } },
            },
          },
        }),
        geofenceSettings(),
      ]);
      return {
        universities: universities
          .filter((university) =>
            isInBounds(
              university.universityGeofence,
              point,
              marginFor(settings, {
                countryId: relationId(university.universityCountry),
                universityId: university.id,
              }),
            ),
          )
          .map(({ id, universityName }) => ({ id, name: universityName })),
        branches: branches
          .filter((branch) => {
            const university = branch.branchUniversity;
            return isInBounds(
              branch.branchGeofence,
              point,
              marginFor(settings, {
                countryId: relationId(university?.universityCountry),
                universityId: university?.id,
                branchId: branch.id,
              }),
            );
          })
          .map((branch) => ({
            id: branch.id,
            name: branch.branchName,
            university: branch.branchUniversity
              ? { id: branch.branchUniversity.id, name: branch.branchUniversity.universityName }
              : null,
          })),
      };
    },

    async inBoundsUniversities(countryId: number, point: Point, pagination: Pagination) {
      const [universities, settings] = await Promise.all([
        findAllPages(universityQuery.findMany.bind(universityQuery), {
          where: { universityCountry: { id: countryId } },
          select: ['id', 'universityName', 'universityGeofence'],
          populate: { universityCountry: { select: ['id'] } },
        }),
        geofenceSettings(),
      ]);
      const inBounds = universities.filter((university) =>
        isInBounds(
          university.universityGeofence,
          point,
          marginFor(settings, {
            countryId,
            universityId: university.id,
          }),
        ),
      );
      const offset = (pagination.page - 1) * pagination.pageSize;
      return {
        universities: inBounds
          .slice(offset, offset + pagination.pageSize)
          .map(({ id, universityName }) => ({ id, name: universityName })),
        pagination: {
          page: pagination.page,
          pageSize: pagination.pageSize,
          pageCount: Math.ceil(inBounds.length / pagination.pageSize),
          total: inBounds.length,
        },
      };
    },

    async search(query: string, pagination: Pagination) {
      const [universities, branches] = await Promise.all([
        universityQuery.findPage({
          where: {
            $or: [
              { universityName: { $containsi: query } },
              { universityShortName: { $containsi: query } },
            ],
          },
          select: ['id', 'universityName', 'universityShortName'],
          page: pagination.page,
          pageSize: pagination.pageSize,
        }),
        branchQuery.findPage({
          where: { branchName: { $containsi: query } },
          select: ['id', 'branchName'],
          populate: { branchUniversity: { select: ['id', 'universityName'] } },
          page: pagination.page,
          pageSize: pagination.pageSize,
        }),
      ]);
      return {
        universities: universities.results.map(({ id, universityName, universityShortName }) => ({
          id,
          name: universityName,
          shortName: universityShortName,
        })),
        branches: branches.results.map((branch) => ({
          id: branch.id,
          name: branch.branchName,
          university: branch.branchUniversity
            ? { id: branch.branchUniversity.id, name: branch.branchUniversity.universityName }
            : null,
        })),
        pagination: {
          universities: universities.pagination,
          branches: branches.pagination,
        },
      };
    },
  };
};
