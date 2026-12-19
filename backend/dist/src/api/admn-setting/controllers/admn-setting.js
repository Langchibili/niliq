"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const settings_resolver_1 = require("../../../utils/settings-resolver");
const bluetooth_token_1 = require("../../../utils/bluetooth-token");
function settingValidationError(data) {
    if (data.admnSettingKey === 'faceSimilarityThresholdPercent') {
        const validated = (0, settings_resolver_1.validateFaceSimilarityThreshold)(data.admnSettingValue);
        if (validated === null) {
            return 'faceSimilarityThresholdPercent cannot be below 85';
        }
        data.admnSettingValue = validated;
    }
    if (data.admnSettingKey === 'geofenceMarginMeters') {
        const validated = (0, settings_resolver_1.validateGeofenceMarginMeters)(data.admnSettingValue);
        if (validated === null) {
            return 'geofenceMarginMeters must be between 50 and 100';
        }
        data.admnSettingValue = validated;
    }
    if (data.admnSettingKey === 'peerCheckInCap') {
        const validated = (0, settings_resolver_1.validatePeerCheckInCap)(data.admnSettingValue);
        if (validated === null) {
            return 'peerCheckInCap must be an integer between 3 and 5';
        }
        data.admnSettingValue = validated;
    }
    if (data.admnSettingKey === 'bleRotationIntervalSeconds') {
        const validated = (0, bluetooth_token_1.validateBluetoothRotationInterval)(data.admnSettingValue);
        if (validated === null) {
            return 'bleRotationIntervalSeconds must be an integer between 1 and 3600';
        }
        data.admnSettingValue = validated;
    }
    if (data.admnSettingKey === 'attendanceSessionMaxDurationMinutes') {
        if (data.admnSettingValue === null)
            return undefined;
        const validated = (0, settings_resolver_1.validateAttendanceSessionMaxDurationMinutes)(data.admnSettingValue);
        if (validated === null) {
            return 'attendanceSessionMaxDurationMinutes must be an integer between 1 and 525600';
        }
        data.admnSettingValue = validated;
    }
    return undefined;
}
exports.default = strapi_1.factories.createCoreController('api::admn-setting.admn-setting', ({ strapi }) => ({
    async create(ctx) {
        const body = ctx.request.body ?? {};
        const data = body.data ?? {};
        const error = settingValidationError(data);
        if (error)
            return ctx.badRequest(error);
        if (data.admnSettingValue !== null && data.admnSettingValue !== undefined) {
            data.admnSettingValue = JSON.stringify(data.admnSettingValue);
        }
        return super.create(ctx);
    },
    async update(ctx) {
        const body = ctx.request.body ?? {};
        const data = body.data ?? {};
        if (typeof data.admnSettingKey !== 'string') {
            const current = await strapi.db.query('api::admn-setting.admn-setting').findOne({
                where: { documentId: ctx.params.documentId },
                select: ['admnSettingKey'],
            });
            if (current?.admnSettingKey)
                data.admnSettingKey = current.admnSettingKey;
        }
        const error = settingValidationError(data);
        if (error)
            return ctx.badRequest(error);
        if (data.admnSettingValue !== null && data.admnSettingValue !== undefined) {
            data.admnSettingValue = JSON.stringify(data.admnSettingValue);
        }
        return super.update(ctx);
    },
}));
