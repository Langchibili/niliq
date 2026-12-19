import type { Core } from '@strapi/strapi';
import { factories } from '@strapi/strapi';
import {
  SENSITIVE_DATA_RETENTION_MS,
  sensitiveDataPurgeDue,
} from '../../../utils/student-retention';

type Relation = { id: number } | number | null | undefined;

type StudentRetentionRow = {
  id: number;
  documentId: string;
  studentDataDeletionRequestedAt?: Date | string | null;
  studentWithdrawnAt?: Date | string | null;
  studentSensitiveDataDeletedAt?: Date | string | null;
  studentUser?: Relation;
  studentFaceTemplate?: Relation;
  studentSignature?: Relation;
};

function relationId(value: Relation): number | undefined {
  if (typeof value === 'number') return value;
  return value?.id;
}

export default factories.createCoreService('api::student.student', ({ strapi }: { strapi: Core.Strapi }) => {
  const students = strapi.db.query('api::student.student');
  const users = strapi.db.query('plugin::users-permissions.user');
  const faceTemplates = strapi.db.query('api::face-template.face-template');
  const auditLogs = strapi.db.query('api::audit-log.audit-log');
  const uploads = strapi.plugin('upload').service('upload');

  return {
    async requestSensitiveDataDeletion(userId: number) {
      const [student, user] = await Promise.all([
        students.findOne({
          where: { studentUser: { id: userId } },
          select: [
            'id',
            'studentDataDeletionRequestedAt',
            'studentSensitiveDataDeletedAt',
          ],
        }),
        users.findOne({ where: { id: userId }, select: ['emailVerified'] }),
      ]);
      if (!student) return { ok: false as const, error: 'not-found' as const };
      if (user?.emailVerified !== true) return { ok: false as const, error: 'unverified' as const };

      const requestedAt = student.studentDataDeletionRequestedAt ?? new Date();
      if (!student.studentDataDeletionRequestedAt) {
        await strapi.db.transaction(async () => {
          await students.update({
            where: { id: student.id },
            data: { studentDataDeletionRequestedAt: requestedAt },
          });
          await auditLogs.create({
            data: {
              auditAction: 'student.sensitive-data-deletion.requested',
              auditScope: 'student',
              auditScopeId: student.id,
              auditActor: userId,
              auditNewValue: { requestedAt: requestedAt.toISOString() },
            },
          });
        });
      }

      return {
        ok: true as const,
        data: {
          requestedAt: new Date(requestedAt).toISOString(),
          purgeAfter: new Date(
            new Date(requestedAt).getTime() + SENSITIVE_DATA_RETENTION_MS,
          ).toISOString(),
          alreadyDeleted: Boolean(student.studentSensitiveDataDeletedAt),
        },
      };
    },

    async markStudentWithdrawn(input: { documentId: string; actorId: number }) {
      const student = (await students.findOne({
        where: { documentId: input.documentId },
        select: ['id', 'studentWithdrawnAt'],
      })) as Pick<StudentRetentionRow, 'id' | 'studentWithdrawnAt'> | null;
      if (!student) return { ok: false as const, error: 'not-found' as const };
      const withdrawnAt = student.studentWithdrawnAt ?? new Date();
      if (!student.studentWithdrawnAt) {
        await strapi.db.transaction(async () => {
          await students.update({
            where: { id: student.id },
            data: { studentWithdrawnAt: withdrawnAt },
          });
          await auditLogs.create({
            data: {
              auditAction: 'student.withdrawn',
              auditScope: 'student',
              auditScopeId: student.id,
              auditActor: input.actorId,
              auditNewValue: { withdrawnAt: new Date(withdrawnAt).toISOString() },
            },
          });
        });
      }
      return {
        ok: true as const,
        data: {
          withdrawnAt: new Date(withdrawnAt).toISOString(),
          purgeAfter: new Date(
            new Date(withdrawnAt).getTime() + SENSITIVE_DATA_RETENTION_MS,
          ).toISOString(),
        },
      };
    },

    async purgeDueSensitiveData(now = new Date()): Promise<number> {
      const cutoff = new Date(now.getTime() - SENSITIVE_DATA_RETENTION_MS);
      const candidates = (await students.findMany({
        where: {
          studentSensitiveDataDeletedAt: null,
          $or: [
            { studentDataDeletionRequestedAt: { $lte: cutoff } },
            { studentWithdrawnAt: { $lte: cutoff } },
          ],
        },
        select: [
          'id',
          'documentId',
          'studentDataDeletionRequestedAt',
          'studentWithdrawnAt',
          'studentSensitiveDataDeletedAt',
        ],
        populate: {
          studentUser: { select: ['id'] },
          studentFaceTemplate: { select: ['id'] },
          studentSignature: { select: ['id'] },
        },
        limit: 100,
      })) as StudentRetentionRow[];

      let purged = 0;
      for (const student of candidates) {
        if (!sensitiveDataPurgeDue(student, now)) continue;
        const studentUserId = relationId(student.studentUser);
        const signatureIds = new Set<number>();
        const studentSignatureId = relationId(student.studentSignature);
        if (studentSignatureId !== undefined) signatureIds.add(studentSignatureId);

        let userSignatureId: number | undefined;
        if (studentUserId !== undefined) {
          const user = await users.findOne({
            where: { id: studentUserId },
            select: ['id'],
            populate: {
              signature: { select: ['id'] },
              signatureReference: { select: ['id'] },
            },
          });
          const signatureId =
            relationId(user?.signature) ?? relationId(user?.signatureReference);
          userSignatureId = signatureId;
          if (signatureId !== undefined) signatureIds.add(signatureId);
        }

        for (const fileId of signatureIds) {
          const file = await strapi.db.query('plugin::upload.file').findOne({
            where: { id: fileId },
          });
          if (!file) continue;

          const [otherStudents, otherUsers] = await Promise.all([
            students.findMany({
              where: {
                studentSignature: { id: fileId },
                id: { $ne: student.id },
              },
              select: ['id'],
              limit: 1,
            }),
            users.findMany({
              where: {
                $or: [
                  { signature: { id: fileId } },
                  { signatureReference: { id: fileId } },
                ],
                id: { $ne: studentUserId ?? 0 },
              },
              select: ['id'],
              limit: 1,
            }),
          ]);
          if (otherStudents.length === 0 && otherUsers.length === 0) {
            await uploads.remove(file);
          }
        }

        const purgedAt = now.toISOString();
        await strapi.db.transaction(async () => {
          if (studentUserId !== undefined && userSignatureId !== undefined) {
            await users.update({
              where: { id: studentUserId },
              data: { signature: null, signatureReference: null },
            });
          }
          const faceTemplateId = relationId(student.studentFaceTemplate);
          if (faceTemplateId !== undefined) {
            await faceTemplates.delete({ where: { id: faceTemplateId } });
          }
          await students.update({
            where: { id: student.id },
            data: {
              studentSignature: null,
              studentSensitiveDataDeletedAt: purgedAt,
            },
          });
          await auditLogs.create({
            data: {
              auditAction: 'student.sensitive-data.deleted',
              auditScope: 'student',
              auditScopeId: student.id,
              auditOldValue: {
                faceTemplatePresent: relationId(student.studentFaceTemplate) !== undefined,
                signaturePresent: signatureIds.size > 0,
              },
              auditNewValue: {
                faceTemplateDeleted: true,
                signaturesDetached: signatureIds.size > 0,
                purgedAt,
              },
            },
          });
        });
        purged += 1;
      }
      return purged;
    },
  };
});
