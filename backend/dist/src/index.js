"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const backend_bootstrap_1 = require("./utils/backend-bootstrap");
const enrollment_auth_1 = require("./utils/enrollment-auth");
const user_lifecycle_1 = require("./utils/user-lifecycle");
const course_lifecycle_1 = require("./utils/course-lifecycle");
const socket_event_bridge_1 = require("./utils/socket-event-bridge");
exports.default = {
    register({ strapi }) {
        strapi.log.info('[startup] register:enter');
        try {
            (0, socket_event_bridge_1.registerSocketEventBridge)(strapi, {
                endpoint: process.env.SOCKET_INGRESS_URL ??
                    'http://127.0.0.1:3005/internal/events',
                secret: process.env.SOCKET_BACKEND_SECRET ?? '',
            });
            strapi.auth.register('content-api', (0, enrollment_auth_1.createEnrollmentAuthStrategy)(strapi));
            (0, user_lifecycle_1.registerUserLifecycles)(strapi);
            strapi.db.lifecycles.subscribe({
                models: ['api::course.course'],
                async beforeUpdate(event) {
                    const data = event.params.data;
                    if (!Object.prototype.hasOwnProperty.call(data, 'courseLecturer'))
                        return;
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
                    const nextLecturerId = await (0, course_lifecycle_1.resolveStaffMemberId)(strapi, data.courseLecturer);
                    if (!nextLecturerId) {
                        throw new Error('The updated course lecturer could not be resolved');
                    }
                    data.courseLecturesByLecturer = (0, course_lifecycle_1.appendLecturerHistory)(existing.courseLecturesByLecturer, existing.courseLecturer.id, nextLecturerId, new Date().toISOString());
                },
            });
        }
        finally {
            strapi.log.info('[startup] register:exit');
        }
    },
    async bootstrap({ strapi }) {
        strapi.log.info('[startup] bootstrap:enter');
        try {
            await (0, backend_bootstrap_1.runBackendBootstrap)(strapi, process.env.NODE_ENV ?? 'production');
        }
        finally {
            strapi.log.info('[startup] bootstrap:exit');
        }
    },
};
