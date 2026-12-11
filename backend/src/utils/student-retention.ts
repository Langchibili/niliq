export const SENSITIVE_DATA_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export type StudentRetentionState = {
  studentDataDeletionRequestedAt?: Date | string | null;
  studentWithdrawnAt?: Date | string | null;
  studentSensitiveDataDeletedAt?: Date | string | null;
};

function timestamp(value: Date | string | null | undefined): number | undefined {
  if (value === null || value === undefined) return undefined;
  const parsed = value instanceof Date ? value.getTime() : Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error('Student retention timestamp is invalid');
  return parsed;
}

export function sensitiveDataPurgeDue(
  state: StudentRetentionState,
  now: Date = new Date(),
): boolean {
  if (timestamp(state.studentSensitiveDataDeletedAt) !== undefined) return false;
  const requestAt = timestamp(state.studentDataDeletionRequestedAt);
  const withdrawalAt = timestamp(state.studentWithdrawnAt);
  const retentionStartsAt = [requestAt, withdrawalAt].filter(
    (value): value is number => value !== undefined,
  );
  if (retentionStartsAt.length === 0) return false;
  const currentTime = timestamp(now);
  if (currentTime === undefined) throw new Error('Current retention time is invalid');
  return currentTime >= Math.min(...retentionStartsAt) + SENSITIVE_DATA_RETENTION_MS;
}
