import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import {
  localUploadFilePath,
  validateSignatureMediaRequest,
} from '../src/utils/signature-media.ts';

test('signature media request requires safe positive identifiers', () => {
  assert.deepEqual(
    validateSignatureMediaRequest({
      signatureId: '101',
      lectureDocumentId: 'lecture-1',
      studentDocumentId: 'student-1',
    }),
    { signatureId: 101, lectureDocumentId: 'lecture-1', studentDocumentId: 'student-1' },
  );
  assert.equal(validateSignatureMediaRequest({
    signatureId: 0,
    lectureDocumentId: 'lecture-1',
    studentDocumentId: 'student-1',
  }), null);
  assert.equal(validateSignatureMediaRequest({
    signatureId: 101,
    lectureDocumentId: '',
    studentDocumentId: 'student-1',
  }), null);
});

test('signature media accepts only contained local upload paths', () => {
  const publicDirectory = path.resolve('/tmp/niliq-public');
  assert.equal(
    localUploadFilePath(publicDirectory, '/uploads/signatures/student.png'),
    path.join(publicDirectory, 'uploads', 'signatures', 'student.png'),
  );
  assert.equal(localUploadFilePath(publicDirectory, 'https://cdn.example.test/student.png'), null);
  assert.equal(localUploadFilePath(publicDirectory, '/uploads/../secret.png'), null);
  assert.equal(localUploadFilePath(publicDirectory, '/uploads/student.png?token=secret'), null);
});
