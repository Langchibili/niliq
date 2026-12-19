"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const core_route_policies_1 = require("../../../utils/core-route-policies");
exports.default = strapi_1.factories.createCoreRouter('api::course.course', {
    config: (0, core_route_policies_1.coreRoutePolicies)({
        find: ['appAdmin', 'lecturer'],
        findOne: ['appAdmin', 'lecturer'],
        create: ['appAdmin', 'lecturer'],
        update: ['appAdmin'],
        delete: ['appAdmin'],
    }, {
        find: ['global::is-lecturer-of-course'],
        findOne: ['global::is-lecturer-of-course'],
        create: ['global::is-lecturer-of-course'],
    }),
});
