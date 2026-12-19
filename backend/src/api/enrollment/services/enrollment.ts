import { randomBytes } from 'node:crypto';
import type { Core } from '@strapi/strapi';
import { encryptFaceTemplate } from '../../../utils/face-template-crypto';
import {
  hashEnrollmentCredential,
  issueEnrollmentCredential,
} from '../../../utils/enrollment-credential';

const PENDING_UID = 'api::pending-enrollment.pending-enrollment';
const OTP_UID = 'api::otp-code.otp-code';
const AUDIT_UID = 'api::audit-log.audit-log';

export type EnrollmentDraft = {
  fullName?: string;
  universityDocumentId?: string;
  branchDocumentId?: string;
  programDocumentId?: string;
  courseDocumentIds?: string[];
  signatureFileId?: number;
};

export class EnrollmentError extends Error {
  readonly code:
    | 'invalid-input'
    | 'not-found'
    | 'phone-unverified'
    | 'duplicate-student'
    | 'duplicate-email'
    | 'invalid-relations'
    | 'invalid-signature';

  constructor(
    message: string,
    code:
      | 'invalid-input'
      | 'not-found'
      | 'phone-unverified'
      | 'duplicate-student'
      | 'duplicate-email'
      | 'invalid-relations'
      | 'invalid-signature',
  ) {
    super(message);
    this.name = 'EnrollmentError';
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateDraftPatch(value: unknown): Partial<EnrollmentDraft> {
  if (!isRecord(value)) throw new EnrollmentError('Enrollment data is required', 'invalid-input');
  const allowed = new Set([
    'fullName',
    'universityDocumentId',
    'branchDocumentId',
    'programDocumentId',
    'courseDocumentIds',
    'signatureFileId',
  ]);
  if (Object.keys(value).some((key) => !allowed.has(key))) {
    throw new EnrollmentError('Enrollment data contains unsupported fields', 'invalid-input');
  }

  const patch: Partial<EnrollmentDraft> = {};
  for (const key of ['fullName', 'universityDocumentId', 'branchDocumentId', 'programDocumentId'] as const) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
    const field = value[key];
    if (typeof field !== 'string' || !field.trim() || field.trim().length > 160) {
      throw new EnrollmentError(`${key} is invalid`, 'invalid-input');
    }
    patch[key] = field.trim();
  }
  if (Object.prototype.hasOwnProperty.call(value, 'courseDocumentIds')) {
    const courseIds = value.courseDocumentIds;
    if (
      !Array.isArray(courseIds) ||
      courseIds.length > 100 ||
      courseIds.some((id) => typeof id !== 'string' || !id.trim()) ||
      new Set(courseIds).size !== courseIds.length
    ) {
      throw new EnrollmentError('courseDocumentIds is invalid', 'invalid-input');
    }
    patch.courseDocumentIds = courseIds.map((id) => id.trim());
  }
  if (Object.prototype.hasOwnProperty.call(value, 'signatureFileId')) {
    const signatureFileId = value.signatureFileId;
    if (
      typeof signatureFileId !== 'number' ||
      !Number.isSafeInteger(signatureFileId) ||
      signatureFileId <= 0
    ) {
      throw new EnrollmentError('signatureFileId is invalid', 'invalid-input');
    }
    patch.signatureFileId = signatureFileId;
  }
  return patch;
}

export function enrollmentPublicState(pending: Record<string, unknown>) {
  return {
    studentId: pending.pendingEnrollmentStudentId,
    email: pending.pendingEnrollmentEmail,
    phoneNumber: pending.pendingEnrollmentPhone ?? null,
    phoneVerified: Boolean(pending.pendingEnrollmentPhoneVerifiedAt),
    expiresAt: pending.pendingEnrollmentExpiresAt,
    data: pending.pendingEnrollmentData ?? {},
  };
}

export async function completeEnrollmentEmailVerification(
  strapi: Core.Strapi,
  input: { otpId: number; studentId: string; email: string; verifiedAt: Date },
) {
  const credential = issueEnrollmentCredential(input.verifiedAt);
  const pendingQuery = strapi.db.query(PENDING_UID);
  let pending: Record<string, unknown> | null = null;
  await strapi.db.transaction(async () => {
    const candidates = (await pendingQuery.findMany({
      where: {
        pendingEnrollmentStudentId: input.studentId,
        pendingEnrollmentEmail: input.email,
        pendingEnrollmentState: 'pending',
        pendingEnrollmentExpiresAt: { $gt: input.verifiedAt },
      },
      orderBy: { id: 'desc' },
      limit: 1,
    })) as Record<string, unknown>[];
    const existing = candidates[0];
    const data = {
      pendingEnrollmentCredentialHash: credential.hash,
      pendingEnrollmentExpiresAt: credential.expiresAt,
    };
    if (existing) {
      const updated = (await pendingQuery.update({
        where: { id: existing.id },
        data,
      })) as Record<string, unknown>;
      pending = { ...existing, ...updated, ...data };
    } else {
      pending = (await pendingQuery.create({
        data: {
          pendingEnrollmentStudentId: input.studentId,
          pendingEnrollmentEmail: input.email,
          pendingEnrollmentData: {},
          pendingEnrollmentState: 'pending',
          ...data,
        },
      })) as Record<string, unknown>;
    }

    await strapi.db.query(OTP_UID).update({
      where: { id: input.otpId },
      data: { otpCodeConsumedAt: input.verifiedAt },
    });
    await strapi.db.query(AUDIT_UID).create({
      data: {
        auditAction: 'student.enrollment.otp-verified',
        auditScope: 'enrollment',
        auditNewValue: {
          otpVerified: true,
          verifiedAt: input.verifiedAt.toISOString(),
        },
      },
    });
  });
  if (!pending) throw new Error('Pending enrollment creation did not return a record');
  return {
    token: credential.token,
    expiresAt: credential.expiresAt.toISOString(),
    enrollment: enrollmentPublicState(pending),
  };
}

export async function findPendingEnrollmentByCredential(
  strapi: Core.Strapi,
  token: string,
) {
  return strapi.db.query(PENDING_UID).findOne({
    where: {
      pendingEnrollmentCredentialHash: hashEnrollmentCredential(token),
      pendingEnrollmentState: 'pending',
      pendingEnrollmentExpiresAt: { $gt: new Date() },
    },
  });
}

export async function markEnrollmentPhoneVerified(
  strapi: Core.Strapi,
  input: { pendingId: number; otpId: number; verifiedAt: Date },
) {
  await strapi.db.transaction(async () => {
    await strapi.db.query(OTP_UID).update({
      where: { id: input.otpId },
      data: { otpCodeConsumedAt: input.verifiedAt },
    });
    await strapi.db.query(PENDING_UID).update({
      where: { id: input.pendingId },
      data: { pendingEnrollmentPhoneVerifiedAt: input.verifiedAt },
    });
    await strapi.db.query(AUDIT_UID).create({
      data: {
        auditAction: 'student.enrollment.phone-verified',
        auditScope: 'enrollment',
        auditNewValue: {
          phoneVerified: true,
          verifiedAt: input.verifiedAt.toISOString(),
        },
      },
    });
  });
}

export async function setEnrollmentPhone(
  strapi: Core.Strapi,
  input: { pendingId: number; phone: string },
) {
  await strapi.db.query(PENDING_UID).update({
    where: { id: input.pendingId },
    data: {
      pendingEnrollmentPhone: input.phone,
      pendingEnrollmentPhoneVerifiedAt: null,
    },
  });
}

export async function getEnrollmentDraft(strapi: Core.Strapi, pendingId: number) {
  const pending = await strapi.db.query(PENDING_UID).findOne({ where: { id: pendingId } });
  if (!pending) throw new EnrollmentError('Pending enrollment not found', 'not-found');
  return enrollmentPublicState(pending);
}

export async function saveEnrollmentDraft(
  strapi: Core.Strapi,
  pendingId: number,
  patchValue: unknown,
) {
  const patch = validateDraftPatch(patchValue);
  const pendingQuery = strapi.db.query(PENDING_UID);
  const pending = await pendingQuery.findOne({ where: { id: pendingId } });
  if (!pending) throw new EnrollmentError('Pending enrollment not found', 'not-found');
  const currentData = isRecord(pending.pendingEnrollmentData)
    ? pending.pendingEnrollmentData
    : {};
  const nextData = { ...currentData, ...patch };
  await pendingQuery.update({
    where: { id: pendingId },
    data: { pendingEnrollmentData: nextData },
  });
  return enrollmentPublicState({
    ...pending,
    pendingEnrollmentData: nextData,
  });
}

export async function finalizeEnrollment(
  strapi: Core.Strapi,
  input: { pendingId: number; faceVector: unknown; faceModel: unknown },
) {
  const faceModel = input.faceModel;
  const pending = await strapi.db.query(PENDING_UID).findOne({
    where: { id: input.pendingId, pendingEnrollmentState: 'pending' },
  });
  if (!pending) throw new EnrollmentError('Pending enrollment not found', 'not-found');
  if (!pending.pendingEnrollmentPhoneVerifiedAt) {
    throw new EnrollmentError('A verified phone number is required', 'phone-unverified');
  }
  if (typeof faceModel !== 'string' || !faceModel.trim() || faceModel.length > 100) {
    throw new EnrollmentError('faceModel is invalid', 'invalid-input');
  }
  const data = isRecord(pending.pendingEnrollmentData)
    ? (pending.pendingEnrollmentData as EnrollmentDraft)
    : {};
  if (
    !data.fullName ||
    !data.universityDocumentId ||
    !data.branchDocumentId ||
    !data.programDocumentId ||
    typeof data.signatureFileId !== 'number' ||
    !Number.isSafeInteger(data.signatureFileId) ||
    data.signatureFileId <= 0
  ) {
    throw new EnrollmentError('Enrollment profile is incomplete', 'invalid-input');
  }

  const faceTemplate = encryptFaceTemplate(input.faceVector);
  const email = String(pending.pendingEnrollmentEmail).trim().toLowerCase();
  const studentId = String(pending.pendingEnrollmentStudentId).trim();
  const [university, branch, program, signature, authenticatedRole] = await Promise.all([
    strapi.db.query('api::university.university').findOne({
      where: { documentId: data.universityDocumentId },
      select: ['id'],
    }),
    strapi.db.query('api::branch.branch').findOne({
      where: { documentId: data.branchDocumentId },
      select: ['id'],
      populate: { branchUniversity: { select: ['id'] } },
    }),
    strapi.db.query('api::program.program').findOne({
      where: { documentId: data.programDocumentId },
      select: ['id'],
      populate: { programUniversity: { select: ['id'] } },
    }),
    strapi.db.query('plugin::upload.file').findOne({
      where: { id: data.signatureFileId },
      select: ['id', 'mime'],
    }),
    strapi.db.query('plugin::users-permissions.role').findOne({
      where: { type: 'authenticated' },
      select: ['id'],
    }),
  ]);
  const branchUniversityId = branch?.branchUniversity?.id;
  const programUniversityId = program?.programUniversity?.id;
  if (
    !university ||
    !branch ||
    !program ||
    !authenticatedRole ||
    branchUniversityId !== university.id ||
    programUniversityId !== university.id
  ) {
    throw new EnrollmentError('Selected academic or campus records are invalid', 'invalid-relations');
  }
  if (!signature || typeof signature.mime !== 'string' || !signature.mime.startsWith('image/')) {
    throw new EnrollmentError('A valid signature image is required', 'invalid-signature');
  }

  const selectedCourseIds = data.courseDocumentIds ?? [];
  const courses = selectedCourseIds.length
    ? ((await strapi.db.query('api::course.course').findMany({
        where: { documentId: { $in: selectedCourseIds } },
        select: ['id'],
        populate: { courseProgram: { select: ['id'] } },
      })) as Array<{ id: number; courseProgram?: { id: number } }>)
    : [];
  if (
    courses.length !== selectedCourseIds.length ||
    courses.some((course) => course.courseProgram?.id !== program.id)
  ) {
    throw new EnrollmentError('Selected courses do not belong to the selected program', 'invalid-relations');
  }

  const users = strapi.db.query('plugin::users-permissions.user');
  const students = strapi.db.query('api::student.student');
  const [existingUser, existingStudent] = await Promise.all([
    users.findOne({ where: { email }, select: ['id'] }),
    students.findOne({
      where: {
        studentNumber: studentId,
        studentUniversity: { id: university.id },
      },
      select: ['id'],
    }),
  ]);
  if (existingUser) throw new EnrollmentError('An account already uses this email', 'duplicate-email');
  if (existingStudent) throw new EnrollmentError('Student ID is already enrolled', 'duplicate-student');

  const password = randomEnrollmentPassword();
  let createdStudent: { id: number; documentId: string } | undefined;
  await strapi.db.transaction(async () => {
    const racedUser = await users.findOne({ where: { email }, select: ['id'] });
    const racedStudent = await students.findOne({
      where: {
        studentNumber: studentId,
        studentUniversity: { id: university.id },
      },
      select: ['id'],
    });
    if (racedUser) throw new EnrollmentError('An account already uses this email', 'duplicate-email');
    if (racedStudent) throw new EnrollmentError('Student ID is already enrolled', 'duplicate-student');

    const user = await strapi.plugin('users-permissions').service('user').add({
      username: `student-${university.id}-${randomUsernameSuffix()}`,
      email,
      password,
      confirmed: true,
      blocked: false,
      role: authenticatedRole.id,
      fullName: data.fullName,
      studentId,
      phoneNumber: pending.pendingEnrollmentPhone,
      accountType: 'student',
      university: university.id,
      branch: branch.id,
      emailVerified: true,
      signature: signature.id,
      signatureReference: signature.id,
      status: 'active',
    });

    createdStudent = (await students.create({
      data: {
        studentNumber: studentId,
        studentFullName: data.fullName,
        studentEmail: email,
        studentPhone: pending.pendingEnrollmentPhone,
        studentEnrollmentState: 'complete',
        studentSignature: signature.id,
        studentUser: user.id,
        studentUniversity: university.id,
        studentBranch: branch.id,
        studentProgram: program.id,
        studentCourses: courses.map((course) => course.id),
      },
    })) as { id: number; documentId: string };
    const faceTemplateRecord = await strapi.db.query('api::face-template.face-template').create({
      data: {
        faceTemplateVector: faceTemplate,
        faceTemplateModel: faceModel.trim(),
        faceTemplateVersion: 1,
        faceTemplateStudent: createdStudent.id,
      },
    });
    if (!faceTemplateRecord?.id) throw new Error('Face template record was not created');

    await strapi.db.query(AUDIT_UID).create({
      data: {
        auditAction: 'student.enrollment.completed',
        auditScope: 'student',
        auditScopeId: createdStudent.id,
        auditActor: user.id,
        auditOldValue: { enrollmentState: 'pending' },
        auditNewValue: {
          enrollmentState: 'complete',
          phoneVerified: true,
          faceTemplateStored: true,
        },
      },
    });
    await strapi.db.query(PENDING_UID).delete({ where: { id: input.pendingId } });
  });
  if (!createdStudent) throw new Error('Student enrollment transaction did not return a student');
  return { documentId: createdStudent.documentId };
}

function randomEnrollmentPassword(): string {
  return randomBytes(32).toString('base64url');
}

function randomUsernameSuffix(): string {
  return randomBytes(8).toString('hex');
}
