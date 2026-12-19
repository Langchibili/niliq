import type { Core } from '@strapi/strapi';

export function normalizeEmail(email: unknown): unknown {
  return typeof email === 'string' ? email.trim().toLowerCase() : email;
}

export function normalizeFullName(fullName: unknown): unknown {
  return typeof fullName === 'string'
    ? fullName.trim().replace(/\s+/g, ' ')
    : fullName;
}

export function normalizeStudentId(studentId: unknown): unknown {
  return typeof studentId === 'string'
    ? studentId.trim().replace(/\s+/g, '')
    : studentId;
}

export function normalizePhoneNumber(phoneNumber: unknown): unknown {
  if (typeof phoneNumber !== 'string') return phoneNumber;
  const trimmed = phoneNumber.trim();
  if (!trimmed) return trimmed;
  return trimmed.startsWith('+')
    ? `+${trimmed.slice(1).replace(/[^\d]/g, '')}`
    : trimmed.replace(/[^\d]/g, '');
}

export function createBindingId(
  universityId: number | undefined,
  branchId: number | undefined,
  studentId: string | undefined,
): string | undefined {
  if (!universityId || !branchId || !studentId?.trim()) return undefined;
  return `${universityId}-${branchId}-${studentId.trim()}`;
}

type UserBindingFields = {
  university?: unknown;
  branch?: unknown;
  studentId?: unknown;
};

export function relationId(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return value;
  if (!value || typeof value !== 'object' || !('id' in value)) return undefined;
  const id = (value as { id?: unknown }).id;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function relationDocumentId(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const relation = value as {
    documentId?: unknown;
    connect?: unknown;
    set?: unknown;
  };
  if (typeof relation.documentId === 'string') return relation.documentId;
  for (const candidate of [relation.connect, relation.set]) {
    const connected = Array.isArray(candidate) ? candidate[0] : candidate;
    const documentId = relationDocumentId(connected);
    if (documentId) return documentId;
  }
  return undefined;
}

export async function resolveUserRelationId(
  strapi: Core.Strapi,
  uid: 'api::university.university' | 'api::branch.branch',
  value: unknown,
): Promise<number | undefined> {
  const directId = relationId(value);
  if (directId !== undefined) return directId;
  const documentId = relationDocumentId(value);
  if (!documentId) return undefined;
  const relation = await strapi.db.query(uid).findOne({
    where: { documentId },
    select: ['id'],
  });
  return relation?.id;
}

export function bindingIdForUpdate(
  existing: UserBindingFields,
  update: UserBindingFields,
): string | undefined {
  const value = (key: keyof UserBindingFields) =>
    Object.prototype.hasOwnProperty.call(update, key) ? update[key] : existing[key];
  const studentId = value('studentId');
  return createBindingId(
    relationId(value('university')),
    relationId(value('branch')),
    typeof studentId === 'string' ? studentId : undefined,
  );
}

export function revokedTokenVersion(current: number | undefined): number {
  return (typeof current === 'number' && Number.isFinite(current) ? current : 0) + 1;
}

type SharedAccountIdentity = {
  staffMemberId: number;
  userId?: number;
  isLecturer: boolean;
  isQueueAdmin: boolean;
  isAppAdmin: boolean;
  fullName?: string;
};

export async function resolveSharedAccountIdentity(
  strapi: Core.Strapi,
  email: unknown,
): Promise<SharedAccountIdentity | undefined> {
  const normalizedEmail = normalizeEmail(email);
  if (typeof normalizedEmail !== 'string' || !normalizedEmail) return undefined;
  const staff = await strapi.db.query('api::staff-member.staff-member').findOne({
    where: { staffMemberEmail: normalizedEmail },
    select: [
      'id',
      'staffMemberFullName',
      'staffMemberIsLecturer',
      'staffMemberIsQueueAdmin',
      'staffMemberIsAppAdmin',
    ],
    populate: { staffMemberUser: { select: ['id'] } },
  });
  if (!staff?.id) return undefined;
  return {
    staffMemberId: staff.id,
    userId: relationId(staff.staffMemberUser),
    isLecturer: staff.staffMemberIsLecturer === true,
    isQueueAdmin: staff.staffMemberIsQueueAdmin === true,
    isAppAdmin: staff.staffMemberIsAppAdmin === true,
    fullName: typeof staff.staffMemberFullName === 'string'
      ? staff.staffMemberFullName
      : undefined,
  };
}

export function applySharedAccountIdentity(
  data: Record<string, unknown>,
  identity: SharedAccountIdentity | undefined,
): void {
  if (!identity) return;
  if (!data.fullName && identity.fullName) {
    data.fullName = identity.fullName;
  }
  if (typeof data.fullName === 'string') {
    data.fullName = normalizeFullName(data.fullName);
  }

  const accountType = typeof data.accountType === 'string' ? data.accountType : undefined;
  if (accountType === 'appAdmin' || accountType === 'universityAdmin' || accountType === 'branchAdmin') {
    return;
  }
  if (identity.isLecturer) data.accountType = 'lecturer';
  else if (identity.isQueueAdmin) data.accountType = 'queueAdmin';
  else if (identity.isAppAdmin) data.accountType = 'appAdmin';
}

export async function linkSharedStaffAccount(
  strapi: Core.Strapi,
  email: unknown,
  userId: unknown,
): Promise<'linked' | 'not-found' | 'already-linked'> {
  const normalizedEmail = normalizeEmail(email);
  if (
    typeof normalizedEmail !== 'string'
    || !normalizedEmail
    || typeof userId !== 'number'
    || !Number.isSafeInteger(userId)
    || userId <= 0
  ) {
    return 'not-found';
  }

  const staff = await strapi.db.query('api::staff-member.staff-member').findOne({
    where: { staffMemberEmail: normalizedEmail },
    select: ['id'],
    populate: { staffMemberUser: { select: ['id'] } },
  });
  if (!staff?.id) return 'not-found';

  const linkedUserId = relationId(staff.staffMemberUser);
  if (linkedUserId === userId) return 'already-linked';
  if (linkedUserId !== undefined) return 'not-found';

  await strapi.db.query('api::staff-member.staff-member').update({
    where: { id: staff.id },
    data: { staffMemberUser: userId },
  });
  return 'linked';
}

export async function runAccountLifecycleTransaction(
  strapi: Core.Strapi,
  work: () => Promise<void>,
): Promise<void> {
  const db = strapi.db as Core.Strapi['db'] & {
    transaction?: (callback: () => Promise<unknown>) => Promise<unknown>;
  };
  if (typeof db.transaction === 'function') {
    await db.transaction(work);
  } else {
    await work();
  }
}

const registeredLifecycleStrapis = new WeakSet<object>();

export function registerUserLifecycles(strapi: Core.Strapi): void {
  if (registeredLifecycleStrapis.has(strapi)) return;
  registeredLifecycleStrapis.add(strapi);

  strapi.db.lifecycles.subscribe({
    models: ['plugin::users-permissions.user'],
    async beforeCreate(event) {
      await runAccountLifecycleTransaction(strapi, async () => {
        const data = event.params.data as Record<string, unknown>;
        data.email = normalizeEmail(data.email);
        if (Object.prototype.hasOwnProperty.call(data, 'fullName')) {
          data.fullName = normalizeFullName(data.fullName);
        }
        if (Object.prototype.hasOwnProperty.call(data, 'studentId')) {
          data.studentId = normalizeStudentId(data.studentId);
        }
        if (Object.prototype.hasOwnProperty.call(data, 'phoneNumber')) {
          data.phoneNumber = normalizePhoneNumber(data.phoneNumber);
        }

        const normalizedEmail = typeof data.email === 'string' ? data.email : '';
        if (normalizedEmail) {
          const duplicateEmail = await strapi.db.query('plugin::users-permissions.user').findOne({
            where: { email: normalizedEmail },
            select: ['id'],
          });
          if (duplicateEmail) {
            throw new Error('A user account already uses this email');
          }
        }

        const [universityId, branchId] = await Promise.all([
          resolveUserRelationId(strapi, 'api::university.university', data.university),
          resolveUserRelationId(strapi, 'api::branch.branch', data.branch),
        ]);
        data.bindingId =
          createBindingId(
            universityId,
            branchId,
            typeof data.studentId === 'string' ? data.studentId : undefined,
          ) ?? null;

        if (typeof data.studentId === 'string' && universityId) {
          const duplicate = await strapi.db.query('plugin::users-permissions.user').findOne({
            where: { studentId: data.studentId, university: { id: universityId } },
            select: ['id'],
          });
          if (duplicate) {
            throw new Error('A studentId must be unique within one university');
          }
        }

        applySharedAccountIdentity(
          data,
          await resolveSharedAccountIdentity(strapi, normalizedEmail),
        );
      });
    },
    async beforeUpdate(event) {
      await runAccountLifecycleTransaction(strapi, async () => {
        const data = event.params.data as Record<string, unknown>;
        if (Object.prototype.hasOwnProperty.call(data, 'email')) {
          data.email = normalizeEmail(data.email);
        }
        if (Object.prototype.hasOwnProperty.call(data, 'fullName')) {
          data.fullName = normalizeFullName(data.fullName);
        }
        if (Object.prototype.hasOwnProperty.call(data, 'studentId')) {
          data.studentId = normalizeStudentId(data.studentId);
        }
        if (Object.prototype.hasOwnProperty.call(data, 'phoneNumber')) {
          data.phoneNumber = normalizePhoneNumber(data.phoneNumber);
        }

        const userId = event.params.where?.id;
        const existing =
          typeof userId === 'number'
            ? await strapi.db.query('plugin::users-permissions.user').findOne({
                where: { id: userId },
                select: ['email', 'studentId', 'tokenVersion', 'status', 'accountType', 'fullName'],
                populate: {
                  university: { select: ['id'] },
                  branch: { select: ['id'] },
                },
              })
            : undefined;

        const effectiveEmail =
          Object.prototype.hasOwnProperty.call(data, 'email')
            ? data.email
            : existing?.email;
        if (typeof effectiveEmail === 'string') {
          const normalizedEmail = normalizeEmail(effectiveEmail);
          if (typeof normalizedEmail === 'string' && normalizedEmail) {
            const duplicateEmail = await strapi.db.query('plugin::users-permissions.user').findOne({
              where: {
                email: normalizedEmail,
                ...(typeof userId === 'number' ? { id: { $ne: userId } } : {}),
              },
              select: ['id'],
            });
            if (duplicateEmail) {
              throw new Error('A user account already uses this email');
            }
            data.email = normalizedEmail;
          }
        }

        applySharedAccountIdentity(
          data,
          await resolveSharedAccountIdentity(strapi, effectiveEmail),
        );

        const universityValue = Object.prototype.hasOwnProperty.call(data, 'university')
          ? data.university
          : existing?.university;
        const branchValue = Object.prototype.hasOwnProperty.call(data, 'branch')
          ? data.branch
          : existing?.branch;
        const [universityId, branchId] = await Promise.all([
          resolveUserRelationId(strapi, 'api::university.university', universityValue),
          resolveUserRelationId(strapi, 'api::branch.branch', branchValue),
        ]);
        const studentId = Object.prototype.hasOwnProperty.call(data, 'studentId')
          ? data.studentId
          : existing?.studentId;
        if (typeof studentId === 'string' && typeof universityId === 'number') {
          const duplicate = await strapi.db.query('plugin::users-permissions.user').findOne({
            where: {
              studentId,
              university: { id: universityId },
              ...(typeof userId === 'number' ? { id: { $ne: userId } } : {}),
            },
            select: ['id'],
          });
          if (duplicate) {
            throw new Error('A studentId must be unique within one university');
          }
        }
        if (
          Object.prototype.hasOwnProperty.call(data, 'studentId') ||
          Object.prototype.hasOwnProperty.call(data, 'university') ||
          Object.prototype.hasOwnProperty.call(data, 'branch') ||
          Object.prototype.hasOwnProperty.call(data, 'bindingId')
        ) {
          data.bindingId =
            createBindingId(
              universityId,
              branchId,
              typeof studentId === 'string' ? studentId : undefined,
            ) ?? null;
        }
        if (
          (data.status === 'revoked' || data.status === 'disabled') &&
          existing?.status !== data.status &&
          typeof userId === 'number'
        ) {
          data.tokenVersion = revokedTokenVersion(existing?.tokenVersion);
        }
      });
    },
    async afterCreate(event) {
      strapi.log.info(`Created users-permissions account id=${event.result?.id ?? 'unknown'}`);
      try {
        const email =
          typeof event.result?.email === 'string'
            ? event.result.email
            : event.params.data?.email;
        await linkSharedStaffAccount(strapi, email, event.result?.id);
      } catch (error) {
        const detail = error instanceof Error ? `${error.name}: ${error.message}` : 'unknown error';
        strapi.log.error(
          `[user-lifecycle] shared staff-account link failed: ${detail.replace(/[\r\n]/g, ' ').slice(0, 200)}`,
        );
      }
    },
    async afterUpdate(event) {
      strapi.log.info(`Updated users-permissions account id=${event.result?.id ?? 'unknown'}`);
      try {
        const email =
          typeof event.result?.email === 'string'
            ? event.result.email
            : event.params.data?.email;
        await linkSharedStaffAccount(strapi, email, event.result?.id);
      } catch (error) {
        const detail = error instanceof Error ? `${error.name}: ${error.message}` : 'unknown error';
        strapi.log.error(
          `[user-lifecycle] shared staff-account link update failed: ${detail.replace(/[\r\n]/g, ' ').slice(0, 200)}`,
        );
      }
    },
    beforeDelete(event) {
      strapi.log.info(`Deleting users-permissions account id=${event.params.where?.id ?? 'unknown'}`);
    },
    afterDelete(event) {
      strapi.log.info(`Deleted users-permissions account id=${event.result?.id ?? 'unknown'}`);
    },
  });
}

