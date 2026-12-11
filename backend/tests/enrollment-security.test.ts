import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decryptFaceTemplate,
  encryptFaceTemplate,
} from '../src/utils/face-template-crypto.ts';

test('face templates are encrypted and round-trip only with the configured key', () => {
  const previous = process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
  process.env.FACE_TEMPLATE_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
  try {
    const vector = [0.1, -0.2, 0.3];
    const envelope = encryptFaceTemplate(vector);
    assert.equal(envelope.algorithm, 'aes-256-gcm');
    assert.equal('vector' in envelope, false);
    assert.deepEqual(decryptFaceTemplate(envelope), vector);
    assert.throws(
      () => decryptFaceTemplate({ ...envelope, ciphertext: Buffer.alloc(3, 0).toString('base64') }),
    );
  } finally {
    if (previous === undefined) delete process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
    else process.env.FACE_TEMPLATE_ENCRYPTION_KEY = previous;
  }
});

test('face template encryption fails closed without a valid key or vector', () => {
  const previous = process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
  delete process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
  try {
    assert.throws(() => encryptFaceTemplate([0.1]), /must be configured/);
    process.env.FACE_TEMPLATE_ENCRYPTION_KEY = 'not-a-key';
    assert.throws(() => encryptFaceTemplate([0.1]), /32-byte key/);
    process.env.FACE_TEMPLATE_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
    assert.throws(() => encryptFaceTemplate([Number.NaN]), /finite numeric vector/);
  } finally {
    if (previous === undefined) delete process.env.FACE_TEMPLATE_ENCRYPTION_KEY;
    else process.env.FACE_TEMPLATE_ENCRYPTION_KEY = previous;
  }
});
