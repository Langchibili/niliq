"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const core_route_policies_1 = require("../../../utils/core-route-policies");
const ownerPolicy = {
    name: 'global::owns-record',
    config: {
        contentType: 'api::staff-member.staff-member',
        ownerPath: ['staffMemberUser'],
    },
};
exports.default = strapi_1.factories.createCoreRouter('api::staff-member.staff-member', {
    config: (0, core_route_policies_1.coreRoutePolicies)({
        find: ['appAdmin', 'lecturer', 'queueAdmin', 'universityAdmin', 'branchAdmin'],
        findOne: ['appAdmin', 'lecturer', 'queueAdmin', 'universityAdmin', 'branchAdmin'],
        create: ['appAdmin'],
        update: ['appAdmin'],
        delete: ['appAdmin'],
    }, { find: [ownerPolicy], findOne: [ownerPolicy] }),
});
