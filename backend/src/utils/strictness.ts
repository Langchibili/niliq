export const STRICTNESS_KEYS = [
  'allowAttendanceTaking',
  'takeAttendanceWithoutGeofencingVenue',
  'takeAttendanceWithoutBluetooth',
  'takeAttendanceWithoutImageRecognition',
] as const;

export type StrictnessKey = typeof STRICTNESS_KEYS[number];
export type StrictnessUpdate = Record<StrictnessKey, boolean>;

type StrictnessSetting = { id: number; admnSettingValue: unknown };

type StrictnessStore = {
  transaction(callback: () => Promise<unknown>): Promise<unknown>;
  findSetting(where: Record<string, unknown>): Promise<StrictnessSetting | null>;
  updateSetting(id: number, data: { admnSettingValue: boolean }): Promise<unknown>;
  createSetting(data: Record<string, unknown>): Promise<unknown>;
  updateMirror(
    level: 'university' | 'branch',
    scopeId: number,
    data: StrictnessUpdate,
  ): Promise<unknown>;
  createAudit(data: Record<string, unknown>): Promise<unknown>;
};

export function validateStrictnessUpdate(input: unknown): StrictnessUpdate | null {
  if (!input || typeof input !== 'object') return null;
  const data = input as Record<string, unknown>;
  const result: Partial<Record<StrictnessKey, boolean>> = {};
  for (const key of STRICTNESS_KEYS) {
    if (typeof data[key] !== 'boolean') return null;
    result[key] = data[key];
  }
  return result as Record<StrictnessKey, boolean>;
}

export async function persistStrictnessUpdate(
  store: StrictnessStore,
  level: 'university' | 'branch',
  scopeId: number,
  actorId: number,
  update: StrictnessUpdate,
): Promise<void> {
  const relationField = level === 'branch' ? 'admnSettingBranch' : 'admnSettingUniversity';

  await store.transaction(async () => {
    const oldValues: Record<StrictnessKey, unknown> = {
      allowAttendanceTaking: null,
      takeAttendanceWithoutGeofencingVenue: null,
      takeAttendanceWithoutBluetooth: null,
      takeAttendanceWithoutImageRecognition: null,
    };

    for (const key of STRICTNESS_KEYS) {
      const where = {
        admnSettingScope: level,
        admnSettingKey: key,
        [relationField]: { id: scopeId },
      };
      const existing = await store.findSetting(where);
      oldValues[key] = existing?.admnSettingValue ?? null;
      const data = {
        admnSettingScope: level,
        admnSettingKey: key,
        admnSettingValue: JSON.stringify(update[key]),
        [relationField]: scopeId,
      };

      if (existing) {
        await store.updateSetting(existing.id, { admnSettingValue: update[key] });
      } else {
        await store.createSetting(data);
      }
    }

    await store.updateMirror(level, scopeId, update);
    await store.createAudit({
      auditAction: 'settings.strictness.changed',
      auditScope: level,
      auditScopeId: scopeId,
      auditOldValue: oldValues,
      auditNewValue: update,
      auditActor: actorId,
    });
  });
}

export function scopedChangeAllowed(
  accountType: string | undefined,
  accountUniversityId: number | undefined,
  accountBranchId: number | undefined,
  targetLevel: 'university' | 'branch',
  targetUniversityId: number,
  targetBranchId?: number,
): boolean {
  if (accountType === 'appAdmin') return true;
  if (accountType === 'universityAdmin' && targetLevel === 'university') {
    return accountUniversityId === targetUniversityId;
  }
  if (accountType === 'universityAdmin' && targetLevel === 'branch') {
    return accountUniversityId === targetUniversityId;
  }
  if (accountType === 'branchAdmin' && targetLevel === 'branch') {
    return accountBranchId === targetBranchId;
  }
  return false;
}
