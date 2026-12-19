"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const core_route_policies_1 = require("../../../utils/core-route-policies");
exports.default = strapi_1.factories.createCoreRouter('api::admn-setting.admn-setting', {
    config: (0, core_route_policies_1.coreRoutePolicies)({
        find: ['appAdmin'],
        findOne: ['appAdmin'],
        create: ['appAdmin'],
        update: ['appAdmin'],
        delete: ['appAdmin'],
    }),
});
