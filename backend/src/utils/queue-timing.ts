export function normalizeQueueSpeed(value: unknown): number | null {
  const speed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN;
  return Number.isFinite(speed) && speed >= 0 ? speed : null;
}

export function calculateQueueEtaMinutes(
  position: number,
  queueSpeedInMinutes: unknown,
  activeQueueSize: number,
): number | null {
  if (!Number.isSafeInteger(position) || position < 1) return null;
  if (!Number.isSafeInteger(activeQueueSize) || activeQueueSize < 5) return null;
  const speed = normalizeQueueSpeed(queueSpeedInMinutes);
  if (speed === null) return null;
  return (position - 1) * speed;
}

export function completedServiceMinutes(
  calledAt: Date | string | null | undefined,
  doneAt: Date | string | null | undefined,
): number | null {
  if (!calledAt || !doneAt) return null;
  const started = new Date(calledAt).getTime();
  const completed = new Date(doneAt).getTime();
  if (!Number.isFinite(started) || !Number.isFinite(completed) || completed < started) return null;
  return (completed - started) / 60_000;
}
