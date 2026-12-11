import { createHash, createPublicKey } from 'node:crypto';

export function normalizeDevicePublicKey(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > 16_384) return null;

  try {
    const key = createPublicKey(value);
    const details = key.asymmetricKeyDetails;
    const supported =
      key.asymmetricKeyType === 'ed25519' ||
      key.asymmetricKeyType === 'ed448' ||
      (key.asymmetricKeyType === 'rsa' && (details?.modulusLength ?? 0) >= 2048) ||
      (key.asymmetricKeyType === 'ec' &&
        ['prime256v1', 'secp384r1', 'secp521r1'].includes(details?.namedCurve ?? ''));
    if (!supported) return null;

    return key.export({ type: 'spki', format: 'pem' }).toString();
  } catch {
    return null;
  }
}

export function deviceKeyFingerprint(publicKey: string): string {
  return createHash('sha256').update(publicKey).digest('hex');
}
