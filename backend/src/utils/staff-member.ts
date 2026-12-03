import type { Core } from '@strapi/strapi';

export type StaffMemberAccess = {
  id: number;
  isAppAdmin: boolean;
  isLecturer: boolean;
};

export async function findStaffMemberAccess(
  strapi: Core.Strapi,
  userId: number,
): Promise<StaffMemberAccess | null> {
  const staffMember = await strapi.db
    .query('api::staff-member.staff-member')
    .findOne({
      where: { staffMemberUser: { id: userId } },
      select: ['id', 'staffMemberIsAppAdmin', 'staffMemberIsLecturer'],
    });

  if (!staffMember) {
    return null;
  }

  return {
    id: staffMember.id,
    isAppAdmin: staffMember.staffMemberIsAppAdmin === true,
    isLecturer: staffMember.staffMemberIsLecturer === true,
  };
}
