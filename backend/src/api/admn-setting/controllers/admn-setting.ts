import { factories } from '@strapi/strapi';
import {
  validateFaceSimilarityThreshold,
  validateGeofenceMarginMeters,
  validatePeerCheckInCap,
  validateAttendanceSessionMaxDurationMinutes,
} from '../../../utils/settings-resolver';
import { validateBluetoothRotationInterval } from '../../../utils/bluetooth-token';

type SettingInput = {
  admnSettingKey?: unknown;
  admnSettingValue?: unknown;
};

function settingValidationError(data: SettingInput): string | undefined {
  if (data.admnSettingKey === 'faceSimilarityThresholdPercent') {
    const validated = validateFaceSimilarityThreshold(data.admnSettingValue);
    if (validated === null) {
      return 'faceSimilarityThresholdPercent cannot be below 85';
    }
    data.admnSettingValue = validated;
  }
  if (data.admnSettingKey === 'geofenceMarginMeters') {
    const validated = validateGeofenceMarginMeters(data.admnSettingValue);
    if (validated === null) {
      return 'geofenceMarginMeters must be between 50 and 100';
    }
    data.admnSettingValue = validated;
  }
  if (data.admnSettingKey === 'peerCheckInCap') {
    const validated = validatePeerCheckInCap(data.admnSettingValue);
    if (validated === null) {
      return 'peerCheckInCap must be an integer between 3 and 5';
    }
    data.admnSettingValue = validated;
  }
  if (data.admnSettingKey === 'bleRotationIntervalSeconds') {
    const validated = validateBluetoothRotationInterval(data.admnSettingValue);
    if (validated === null) {
      return 'bleRotationIntervalSeconds must be an integer between 1 and 3600';
    }
    data.admnSettingValue = validated;
  }
  if (data.admnSettingKey === 'attendanceSessionMaxDurationMinutes') {
    if (data.admnSettingValue === null) return undefined;
    const validated = validateAttendanceSessionMaxDurationMinutes(data.admnSettingValue);
    if (validated === null) {
      return 'attendanceSessionMaxDurationMinutes must be an integer between 1 and 525600';
    }
    data.admnSettingValue = validated;
  }
  return undefined;
}

export default factories.createCoreController('api::admn-setting.admn-setting', ({ strapi }) => ({
  async create(ctx) {
    const body = ctx.request.body ?? {};
    const data = body.data ?? {};
    const error = settingValidationError(data);
    if (error) return ctx.badRequest(error);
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
      if (current?.admnSettingKey) data.admnSettingKey = current.admnSettingKey;
    }
    const error = settingValidationError(data);
    if (error) return ctx.badRequest(error);
    if (data.admnSettingValue !== null && data.admnSettingValue !== undefined) {
      data.admnSettingValue = JSON.stringify(data.admnSettingValue);
    }
    return super.update(ctx);
  },
}));
