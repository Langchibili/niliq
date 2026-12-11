"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const development_1 = require("./seed/development");
const user_lifecycle_1 = require("./utils/user-lifecycle");
exports.default = {
    register({ strapi }) {
        strapi.log.info('[startup] register:enter');
        try {
            strapi.db.lifecycles.subscribe({
                models: ['plugin::users-permissions.user'],
                async beforeCreate(event) {
                    const data = event.params.data;
                    data.email = (0, user_lifecycle_1.normalizeEmail)(data.email);
                    const universityId = typeof data.university === 'number'
                        ? data.university
                        : data.university?.id;
                    const branchId = typeof data.branch === 'number'
                        ? data.branch
                        : data.branch?.id;
                    data.bindingId = (0, user_lifecycle_1.createBindingId)(universityId, branchId, typeof data.studentId === 'string' ? data.studentId : undefined);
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
                    const data = event.params.data;
                    data.email = (0, user_lifecycle_1.normalizeEmail)(data.email);
                    const universityId = typeof data.university === 'number'
                        ? data.university
                        : data.university?.id;
                    if (typeof data.studentId === 'string' && universityId) {
                        const duplicate = await strapi.db.query('plugin::users-permissions.user').findOne({
                            where: {
                                studentId: data.studentId,
                                university: { id: universityId },
                                id: { $ne: event.params.where?.id },
                            },
                            select: ['id'],
                        });
                        if (duplicate) {
                            throw new Error('A studentId must be unique within one university');
                        }
                        data.bindingId = (0, user_lifecycle_1.createBindingId)(universityId, typeof data.branch === 'number'
                            ? data.branch
                            : data.branch?.id, data.studentId);
                    }
                    if (data.status === 'revoked' && typeof event.params.where?.id === 'number') {
                        const existing = await strapi.db.query('plugin::users-permissions.user').findOne({
                            where: { id: event.params.where.id },
                            select: ['tokenVersion'],
                        });
                        data.tokenVersion = (0, user_lifecycle_1.revokedTokenVersion)(existing?.tokenVersion);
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
        }
        finally {
            strapi.log.info('[startup] register:exit');
        }
    },
    async bootstrap({ strapi }) {
        strapi.log.info('[startup] bootstrap:enter');
        try {
            if (process.env.NODE_ENV === 'development') {
                strapi.log.info('[startup] development-seed:enter');
                await (0, development_1.seedDevelopmentData)(strapi);
                strapi.log.info('[startup] development-seed:exit');
            }
        }
        finally {
            strapi.log.info('[startup] bootstrap:exit');
        }
    },
};
