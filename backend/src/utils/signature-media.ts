import path from 'node:path';

export type SignatureMediaRequest = {
  signatureId?: unknown;
  lectureDocumentId?: unknown;
  studentDocumentId?: unknown;
};

export type ValidSignatureMediaRequest = {
  signatureId: number;
  lectureDocumentId: string;
  studentDocumentId: string;
};

export function validateSignatureMediaRequest(
  input: SignatureMediaRequest,
): ValidSignatureMediaRequest | null {
  const signatureId =
    typeof input.signatureId === 'number' && Number.isSafeInteger(input.signatureId)
      ? input.signatureId
      : typeof input.signatureId === 'string' && /^\d+$/.test(input.signatureId)
        ? Number(input.signatureId)
        : 0;
  const lectureDocumentId =
    typeof input.lectureDocumentId === 'string'
      ? input.lectureDocumentId.trim()
      : '';
  const studentDocumentId =
    typeof input.studentDocumentId === 'string'
      ? input.studentDocumentId.trim()
      : '';
  if (
    signatureId <= 0 ||
    lectureDocumentId.length === 0 ||
    lectureDocumentId.length > 128 ||
    studentDocumentId.length === 0 ||
    studentDocumentId.length > 128
  ) {
    return null;
  }
  return { signatureId, lectureDocumentId, studentDocumentId };
}

export function localUploadFilePath(publicDirectory: string, uploadUrl: unknown): string | null {
  if (typeof uploadUrl !== 'string') return null;
  const normalized = uploadUrl.trim();
  if (!normalized.startsWith('/uploads/') || normalized.includes('?') || normalized.includes('#')) {
    return null;
  }
  const relative = normalized.slice('/uploads/'.length).split('/').join(path.sep);
  if (!relative || relative.includes('..')) return null;
  const resolved = path.resolve(publicDirectory, 'uploads', relative);
  const uploadsRoot = path.resolve(publicDirectory, 'uploads');
  if (resolved !== uploadsRoot && !resolved.startsWith(`${uploadsRoot}${path.sep}`)) return null;
  return resolved;
}
