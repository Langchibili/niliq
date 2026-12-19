import type { Core } from '@strapi/strapi';
import { runBackendBootstrap } from './utils/backend-bootstrap';
import { createEnrollmentAuthStrategy } from './utils/enrollment-auth';
import {
  registerUserLifecycles,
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
      registerUserLifecycles(strapi);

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
