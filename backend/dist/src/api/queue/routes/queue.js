"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
exports.default = strapi_1.factories.createCoreRouter('api::queue.queue', {
    config: {
        create: { policies: ['global::queue-admin-scope'] },
        update: { policies: ['global::queue-admin-scope'] },
        delete: { policies: ['global::queue-admin-scope'] },
    },
});
