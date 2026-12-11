"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const settings_resolver_1 = require("../../../utils/settings-resolver");
exports.default = strapi_1.factories.createCoreController('api::admn-setting.admn-setting', () => ({
    async create(ctx) {
        const body = ctx.request.body ?? {};
        const data = body.data ?? {};
        if (data.admnSettingKey === 'faceSimilarityThresholdPercent') {
            const validated = (0, settings_resolver_1.validateFaceSimilarityThreshold)(data.admnSettingValue);
            if (validated === null) {
                return ctx.badRequest('faceSimilarityThresholdPercent cannot be below 85');
            }
            data.admnSettingValue = validated;
        }
        return super.create(ctx);
    },
    async update(ctx) {
        const body = ctx.request.body ?? {};
        const data = body.data ?? {};
        if (data.admnSettingKey === 'faceSimilarityThresholdPercent') {
            const validated = (0, settings_resolver_1.validateFaceSimilarityThreshold)(data.admnSettingValue);
            if (validated === null) {
                return ctx.badRequest('faceSimilarityThresholdPercent cannot be below 85');
            }
            data.admnSettingValue = validated;
        }
        return super.update(ctx);
    },
}));
