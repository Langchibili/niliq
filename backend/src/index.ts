import type { Core } from '@strapi/strapi';
import { runBackendBootstrap } from './utils/backend-bootstrap';
import { createEnrollmentAuthStrategy } from './utils/enrollment-auth';
import {
  createBindingId,
  normalizeEmail,
  resolveUserRelationId,
  revokedTokenVersion,
} from './utils/user-lifecycle';
import { appendLecturerHistory, resolveStaffMemberId } from './utils/course-lifecycle';
import { registerSocketEventBridge } from './utils/socket-event-bridge';

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    strapi.log.info('[startup] register:enter');
    try {
      registerSocketEventBridge(strapi, {
        endpoint:
          process.env.SOCKET_INGRESS_URL ??
          'http://127.0.0.1:3005/internal/events',
        secret: process.env.SOCKET_BACKEND_SECRET ?? '',
      });
      strapi.auth.register('content-api', createEnrollmentAuthStrategy(strapi));
      strapi.db.lifecycles.subscribe({
        models: ['plugin::users-permissions.user'],
        async beforeCreate(event) {
          const data = event.params.data as Record<string, unknown>;
          data.email = normalizeEmail(data.email);
          const [universityId, branchId] = await Promise.all([
            resolveUserRelationId(strapi, 'api::university.university', data.university),
            resolveUserRelationId(strapi, 'api::branch.branch', data.branch),
          ]);
          const bindingId = createBindingId(
            universityId,
            branchId,
            typeof data.studentId === 'string' ? data.studentId : undefined,
          );
          data.bindingId = bindingId ?? null;

          if (typeof data.studentId === 'string' && universityId) {
            const duplicate = await strapi.db.query('plugin::users-permissions.user').findOne({
              where: { studentId: data.studentId, university: { id: universityId } },
              select: ['id'],
            });
            if (duplicate) {
              throw new Error('A studentId must be unique within one university');
            }
          }
        },
        async beforeUpdate(event) {
          const data = event.params.data as Record<string, unknown>;
          if (Object.prototype.hasOwnProperty.call(data, 'email')) {
            data.email = normalizeEmail(data.email);
          }
          const userId = event.params.where?.id;
          const existing =
            typeof userId === 'number'
              ? await strapi.db.query('plugin::users-permissions.user').findOne({
                  where: { id: userId },
                  select: ['studentId', 'tokenVersion', 'status'],
                  populate: {
                    university: { select: ['id'] },
                    branch: { select: ['id'] },
                  },
                })
              : undefined;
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
            const where: Record<string, unknown> = {
              studentId,
              university: { id: universityId },
            };
            if (typeof userId === 'number') where.id = { $ne: userId };
            const duplicate = await strapi.db.query('plugin::users-permissions.user').findOne({
              where,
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
          if (data.status === 'revoked' && existing?.status !== 'revoked' && typeof userId === 'number') {
            data.tokenVersion = revokedTokenVersion(existing?.tokenVersion);
          }
        },
        afterCreate(event) {
          strapi.log.info(`Created users-permissions account id=${event.result?.id ?? 'unknown'}`);
        },
        afterUpdate(event) {
          strapi.log.info(`Updated users-permissions account id=${event.result?.id ?? 'unknown'}`);
        },
        beforeDelete(event) {
          strapi.log.info(`Deleting users-permissions account id=${event.params.where?.id ?? 'unknown'}`);
        },
        afterDelete(event) {
          strapi.log.info(`Deleted users-permissions account id=${event.result?.id ?? 'unknown'}`);
        },
      });

      strapi.db.lifecycles.subscribe({
        models: ['api::course.course'],
        async beforeUpdate(event) {
          const data = event.params.data as Record<string, unknown>;
          if (!Object.prototype.hasOwnProperty.call(data, 'courseLecturer')) return;

          const where = event.params.where;
          if (!where || typeof where !== 'object') {
            throw new Error('A single course is required to record lecturer history');
          }
          const existing = await strapi.db.query('api::course.course').findOne({
            where,
            select: ['courseLecturesByLecturer'],
            populate: { courseLecturer: { select: ['id'] } },
          });
          if (!existing?.courseLecturer?.id) {
            throw new Error('The existing course lecturer could not be resolved');
          }
          const nextLecturerId = await resolveStaffMemberId(strapi, data.courseLecturer);
          if (!nextLecturerId) {
            throw new Error('The updated course lecturer could not be resolved');
          }
          data.courseLecturesByLecturer = appendLecturerHistory(
            existing.courseLecturesByLecturer,
            existing.courseLecturer.id,
            nextLecturerId,
            new Date().toISOString(),
          );
        },
      });
    } finally {
      strapi.log.info('[startup] register:exit');
    }
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    strapi.log.info('[startup] bootstrap:enter');
    try {
      await runBackendBootstrap(strapi, process.env.NODE_ENV ?? 'production');
    } finally {
      strapi.log.info('[startup] bootstrap:exit');
    }
  },
};
