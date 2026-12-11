import { createHmac, timingSafeEqual } from 'node:crypto';

export function validateBluetoothRotationInterval(value: unknown): number | null {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 3600
  ) {
    return null;
  }
  return value;
}

function intervalAt(timestampMs: number, intervalSeconds: number): number {
  return Math.floor(timestampMs / (intervalSeconds * 1000));
}

function tokenForInterval(secret: string, interval: number): Buffer {
  return createHmac('sha256', secret).update(String(interval)).digest();
}

export function createBluetoothToken(
  secret: string,
  timestampMs = Date.now(),
  intervalSeconds = 45,
): string {
  if (
    typeof secret !== 'string' ||
    secret.length === 0 ||
    !Number.isFinite(timestampMs) ||
    timestampMs < 0
  ) {
    throw new TypeError('A secret and non-negative timestamp are required');
  }
  const interval = validateBluetoothRotationInterval(intervalSeconds);
  if (interval === null) throw new RangeError('Rotation interval must be between 1 and 3600 seconds');

  return tokenForInterval(secret, intervalAt(timestampMs, interval)).toString('base64url');
}

export function createBluetoothTokenWhenRequired(
  bluetoothRequired: boolean,
  secret: string,
  timestampMs = Date.now(),
  intervalSeconds = 45,
): string | undefined {
  return bluetoothRequired
    ? createBluetoothToken(secret, timestampMs, intervalSeconds)
    : undefined;
}

export function verifyBluetoothToken(
  token: string,
  secret: string,
  timestampMs = Date.now(),
  intervalSeconds = 45,
): boolean {
  if (
    typeof token !== 'string' ||
    typeof secret !== 'string' ||
    secret.length === 0 ||
    !Number.isFinite(timestampMs) ||
    timestampMs < 0
  ) {
    return false;
  }
  const interval = validateBluetoothRotationInterval(intervalSeconds);
  if (interval === null) return false;

  const provided = Buffer.from(token, 'base64url');
  if (provided.length !== 32 || provided.toString('base64url') !== token) return false;

  const currentInterval = intervalAt(timestampMs, interval);
  return [currentInterval, currentInterval - 1].some((candidate) =>
    timingSafeEqual(provided, tokenForInterval(secret, candidate)),
  );
}
