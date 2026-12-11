import crypto from 'node:crypto';

export function generateOtp(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function hashOtp(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export function verifyOtpHash(code: string, storedHash: string): boolean {
  const candidate = hashOtp(code);
  const candidateBuffer = Buffer.from(candidate, 'hex');
  const storedBuffer = Buffer.from(storedHash, 'hex');
  return candidateBuffer.length === storedBuffer.length &&
    crypto.timingSafeEqual(candidateBuffer, storedBuffer);
}

export function otpExpiry(now: number = Date.now()): Date {
  return new Date(now + 10 * 60 * 1000);
}

export function prepareOtpForStorage(data: Record<string, unknown>, now: number = Date.now()): void {
  const plainCode = data.otpCodePlain;
  if (typeof plainCode !== 'string') {
    throw new Error('OTP code is required');
  }
  delete data.otpCodePlain;
  data.otpCodeHash = hashOtp(plainCode);
  data.otpCodeExpiresAt = otpExpiry(now);
  data.otpCodeAttempts = 0;
}

export function canAttemptOtp(
  expiresAt: unknown,
  attempts: unknown,
  now: number = Date.now(),
): boolean {
  const expiry =
    expiresAt instanceof Date
      ? expiresAt.getTime()
      : typeof expiresAt === 'string' || typeof expiresAt === 'number'
        ? new Date(expiresAt).getTime()
        : Number.NaN;
  return (
    Number.isFinite(expiry) &&
    expiry > now &&
    typeof attempts === 'number' &&
    Number.isSafeInteger(attempts) &&
    attempts >= 0 &&
    attempts < 3
  );
}

export function nextOtpAttemptCount(attempts: unknown): number {
  return typeof attempts === 'number' && Number.isSafeInteger(attempts) && attempts >= 0
    ? attempts + 1
    : 1;
}
