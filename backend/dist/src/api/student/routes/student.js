"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const core_route_policies_1 = require("../../../utils/core-route-policies");
const ownerPolicy = {
    name: 'global::owns-record',
    config: {
        contentType: 'api::student.student',
        ownerPath: ['studentUser'],
    },
};
exports.default = strapi_1.factories.createCoreRouter('api::student.student', {
    config: (0, core_route_policies_1.coreRoutePolicies)({
        find: ['appAdmin', 'student'],
        findOne: ['appAdmin', 'student'],
        create: [],
        update: [],
        delete: [],
    }, { find: [ownerPolicy], findOne: [ownerPolicy] }),
});
