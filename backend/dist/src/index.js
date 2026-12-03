"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const development_1 = require("./seed/development");
exports.default = {
    register() { },
    async bootstrap({ strapi }) {
        if (process.env.NODE_ENV === 'development') {
            await (0, development_1.seedDevelopmentData)(strapi);
        }
    },
};
