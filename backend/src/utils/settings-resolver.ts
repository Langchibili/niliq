export const MAX_ATTENDANCE_SESSION_DURATION_MINUTES = 365 * 24 * 60;

export const SETTINGS_DEFAULTS = {
  allowAttendanceTaking: false,
  allowQueueManagement: true,
  takeAttendanceWithoutGeofencingVenue: false,
  takeAttendanceWithoutBluetooth: false,
  takeAttendanceWithoutImageRecognition: false,
  queueNoShowWaitMinutes: 0.5,
  attendanceSessionMaxDurationMinutes: MAX_ATTENDANCE_SESSION_DURATION_MINUTES,
  geofenceMarginMeters: 100,
  bleRotationIntervalSeconds: 45,
  faceSimilarityThresholdPercent: 85,
  faceRetryLimit: 3,
  peerCheckInCap: 3,
} as const;

export type SettingsValue = boolean | number;
export type SettingsLevel = 'platform' | 'country' | 'town' | 'university' | 'branch';

export type SettingsRow = {
  admnSettingScope: SettingsLevel;
  admnSettingKey: string;
  admnSettingValue: SettingsValue | null;
  admnSettingSource?: 'compatibility' | 'mirror';
  admnSettingCountry?: { id: number } | number | null;
  admnSettingTown?: { id: number } | number | null;
  admnSettingUniversity?: { id: number } | number | null;
  admnSettingBranch?: { id: number } | number | null;
};

function normalizeJsonSettingValue(value: unknown): SettingsValue | null {
  if (typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value !== 'string') return null;
  try {
    const parsed = JSON.parse(value);
    return typeof parsed === 'boolean' || typeof parsed === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

export type EffectiveSetting = {
  value: SettingsValue;
  level: SettingsLevel;
};

function relationId(value: { id: number } | number | null | undefined): number | undefined {
  if (typeof value === 'number') return value;
  return value?.id;
}

export function resolveSettingsRows(
  rows: SettingsRow[],
  ids: { countryId?: number; townId?: number; universityId?: number; branchId?: number },
): Record<string, EffectiveSetting> {
  const levels: Array<{ level: SettingsLevel; scopeId?: number }> = [
    { level: 'platform' },
    { level: 'country', scopeId: ids.countryId },
    { level: 'town', scopeId: ids.townId },
    { level: 'university', scopeId: ids.universityId },
    { level: 'branch', scopeId: ids.branchId },
  ];

  const effective: Record<string, EffectiveSetting> = {};

  for (const key of Object.keys(SETTINGS_DEFAULTS)) {
    const defaultValue = SETTINGS_DEFAULTS[key as keyof typeof SETTINGS_DEFAULTS];
    let selected: EffectiveSetting = { value: defaultValue, level: 'platform' };

    for (const { level } of levels) {
      const matchingRows = rows.filter((row) => {
        if (row.admnSettingScope !== level || row.admnSettingKey !== key) return false;
        if (level === 'platform') return true;
        if (level === 'country') {
          return ids.countryId === undefined
            ? false
            : relationId(row.admnSettingCountry) === ids.countryId;
        }
        if (level === 'town') {
          return ids.townId === undefined
            ? false
            : relationId(row.admnSettingTown) === ids.townId;
        }
        if (level === 'university') {
          return ids.universityId === undefined
            ? false
            : relationId(row.admnSettingUniversity) === ids.universityId;
        }
        return ids.branchId === undefined
          ? false
          : relationId(row.admnSettingBranch) === ids.branchId;
      });
      const matchingRow = matchingRows.sort(
        (left, right) =>
          (right.admnSettingSource === 'mirror' ? 1 : 0) -
          (left.admnSettingSource === 'mirror' ? 1 : 0),
      )[0];

      const normalizedValue = normalizeJsonSettingValue(matchingRow?.admnSettingValue);
      if (normalizedValue !== null) {
        selected = { value: normalizedValue, level };
      }
    }

    effective[key] = selected;
  }

  return effective;
}

export function validateFaceSimilarityThreshold(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value < 85) return null;
  return value;
}

export function validateGeofenceMarginMeters(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value >= 50 && value <= 100 ? value : null;
}

export function validatePeerCheckInCap(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) return null;
  return value >= 3 && value <= 5 ? value : null;
}

export function validateAttendanceSessionMaxDurationMinutes(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) return null;
  return value >= 1 && value <= MAX_ATTENDANCE_SESSION_DURATION_MINUTES ? value : null;
}

