import { createHash, randomBytes } from 'node:crypto';

export const ENROLLMENT_AUTH_STRATEGY = 'enrollment-token';
export const ENROLLMENT_CREDENTIAL_TTL_MS = 24 * 60 * 60 * 1000;

export function issueEnrollmentCredential(now = new Date()) {
  const token = randomBytes(32).toString('base64url');
  return {
    token,
    hash: hashEnrollmentCredential(token),
    expiresAt: new Date(now.getTime() + ENROLLMENT_CREDENTIAL_TTL_MS),
  };
}

export function hashEnrollmentCredential(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export function isEnrollmentCredential(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
}
