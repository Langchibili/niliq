import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export type EncryptedFaceTemplate = {
  version: 1;
  algorithm: 'aes-256-gcm';
  iv: string;
  authTag: string;
  ciphertext: string;
};

function encryptionKey(): Buffer {
  const encoded = process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
  if (!encoded) throw new Error('FACE_TEMPLATE_ENCRYPTION_KEY must be configured');
  const key = Buffer.from(encoded, 'base64');
  if (key.length !== 32 || key.toString('base64') !== encoded) {
    throw new Error('FACE_TEMPLATE_ENCRYPTION_KEY must be a base64-encoded 32-byte key');
  }
  return key;
}

function validateVector(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 4096 &&
    value.every((component) => typeof component === 'number' && Number.isFinite(component))
  );
}

export function encryptFaceTemplate(value: unknown): EncryptedFaceTemplate {
  if (!validateVector(value)) {
    throw new Error('Face template must be a non-empty finite numeric vector');
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(value), 'utf8'),
    cipher.final(),
  ]);
  return {
    version: 1,
    algorithm: 'aes-256-gcm',
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };
}

export function decryptFaceTemplate(value: unknown): number[] {
  if (!value || typeof value !== 'object') {
    throw new Error('Encrypted face template envelope is invalid');
  }
  const envelope = value as Partial<EncryptedFaceTemplate>;
  if (
    envelope.version !== 1 ||
    envelope.algorithm !== 'aes-256-gcm' ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.authTag !== 'string' ||
    typeof envelope.ciphertext !== 'string'
  ) {
    throw new Error('Encrypted face template envelope is invalid');
  }

  const iv = Buffer.from(envelope.iv, 'base64');
  const authTag = Buffer.from(envelope.authTag, 'base64');
  const ciphertext = Buffer.from(envelope.ciphertext, 'base64');
  if (
    iv.length !== 12 ||
    authTag.length !== 16 ||
    iv.toString('base64') !== envelope.iv ||
    authTag.toString('base64') !== envelope.authTag ||
    ciphertext.toString('base64') !== envelope.ciphertext
  ) {
    throw new Error('Encrypted face template envelope is invalid');
  }

  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  const vector: unknown = JSON.parse(plaintext);
  if (!validateVector(vector)) {
    throw new Error('Decrypted face template vector is invalid');
  }
  return vector;
}
