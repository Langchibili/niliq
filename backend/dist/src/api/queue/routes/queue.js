"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const core_route_policies_1 = require("../../../utils/core-route-policies");
exports.default = strapi_1.factories.createCoreRouter('api::queue.queue', {
    config: (0, core_route_policies_1.coreRoutePolicies)({
        find: ['appAdmin', 'queueAdmin', 'lecturer', 'student'],
        findOne: ['appAdmin', 'queueAdmin', 'lecturer', 'student'],
        create: ['appAdmin', 'queueAdmin', 'lecturer'],
        update: ['appAdmin', 'queueAdmin', 'lecturer'],
        delete: ['appAdmin', 'queueAdmin', 'lecturer'],
    }, {
        find: ['global::queue-read-scope'],
        findOne: ['global::queue-read-scope'],
        create: ['global::queue-admin-scope'],
        update: ['global::queue-admin-scope'],
        delete: ['global::queue-admin-scope'],
    }),
});
