import type { Core } from '@strapi/strapi';

type DevelopmentUid =
  | 'api::country.country'
  | 'api::town.town'
  | 'api::university.university'
  | 'api::branch.branch'
  | 'api::building.building'
  | 'api::room.room';

type SeedEntity = {
  id: number;
};

async function findOrCreate(
  strapi: Core.Strapi,
  uid: DevelopmentUid,
  where: Record<string, unknown>,
  data: Record<string, unknown>,
): Promise<SeedEntity> {
  const query = strapi.db.query(uid);
  const existing = await query.findOne({ where });
  if (existing) {
    return existing;
  }

  return query.create({ data });
}

export async function seedDevelopmentData(strapi: Core.Strapi): Promise<void> {
  const country = await findOrCreate(
    strapi,
    'api::country.country',
    { countryName: 'Niliq Development Country' },
    { countryName: 'Niliq Development Country' },
  );
  const town = await findOrCreate(
    strapi,
    'api::town.town',
    { townName: 'Niliq Development Town' },
    { townName: 'Niliq Development Town', townCountry: country.id },
  );
  const university = await findOrCreate(
    strapi,
    'api::university.university',
    { universityName: 'Niliq Development University' },
    {
      universityName: 'Niliq Development University',
      universityShortName: 'NDU',
      universityType: 'university',
      universityCountry: country.id,
    },
  );
  const northBranch = await findOrCreate(
    strapi,
    'api::branch.branch',
    {
      branchName: 'Niliq Development North campus',
      branchUniversity: { id: university.id },
      branchTown: { id: town.id },
    },
    {
      branchName: 'Niliq Development North campus',
      branchUniversity: university.id,
      branchTown: town.id,
    },
  );
  await findOrCreate(
    strapi,
    'api::branch.branch',
    {
      branchName: 'Niliq Development South campus',
      branchUniversity: { id: university.id },
      branchTown: { id: town.id },
    },
    {
      branchName: 'Niliq Development South campus',
      branchUniversity: university.id,
      branchTown: town.id,
    },
  );
  const building = await findOrCreate(
    strapi,
    'api::building.building',
    {
      buildingName: 'Niliq Development Building',
      buildingBranch: { id: northBranch.id },
    },
    {
      buildingName: 'Niliq Development Building',
      buildingBranch: northBranch.id,
    },
  );

  const roomPolygons = [
    {
      type: 'Polygon',
      coordinates: [
        [[0, 0], [0.001, 0], [0.001, 0.001], [0, 0.001], [0, 0]],
      ],
    },
    {
      type: 'Polygon',
      coordinates: [
        [[0.002, 0], [0.003, 0], [0.003, 0.001], [0.002, 0.001], [0.002, 0]],
      ],
    },
  ];
  for (let index = 0; index < roomPolygons.length; index += 1) {
    const roomNumber = index + 101;
    await findOrCreate(
      strapi,
      'api::room.room',
      {
        roomName: `Niliq Development Room ${roomNumber}`,
        roomBuilding: { id: building.id },
      },
      {
        roomName: `Niliq Development Room ${roomNumber}`,
        roomGeofence: roomPolygons[index],
        roomGeofenceSource: 'owner',
        roomBuilding: building.id,
      },
    );
  }

  strapi.log.info(
    '[BKD-04 seed] countries=1 towns=1 universities=1 branches=2 buildings=1 rooms=2',
  );
}
