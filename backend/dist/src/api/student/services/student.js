"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const strapi_1 = require("@strapi/strapi");
const student_retention_1 = require("../../../utils/student-retention");
function relationId(value) {
    if (typeof value === 'number')
        return value;
    return value?.id;
}
exports.default = strapi_1.factories.createCoreService('api::student.student', ({ strapi }) => {
    const students = strapi.db.query('api::student.student');
    const users = strapi.db.query('plugin::users-permissions.user');
    const faceTemplates = strapi.db.query('api::face-template.face-template');
    const auditLogs = strapi.db.query('api::audit-log.audit-log');
    const uploads = strapi.plugin('upload').service('upload');
    return {
        async requestSensitiveDataDeletion(userId) {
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
            if (!student)
                return { ok: false, error: 'not-found' };
            if (user?.emailVerified !== true)
                return { ok: false, error: 'unverified' };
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
                ok: true,
                data: {
                    requestedAt: new Date(requestedAt).toISOString(),
                    purgeAfter: new Date(new Date(requestedAt).getTime() + student_retention_1.SENSITIVE_DATA_RETENTION_MS).toISOString(),
                    alreadyDeleted: Boolean(student.studentSensitiveDataDeletedAt),
                },
            };
        },
        async markStudentWithdrawn(input) {
            const student = (await students.findOne({
                where: { documentId: input.documentId },
                select: ['id', 'studentWithdrawnAt'],
            }));
            if (!student)
                return { ok: false, error: 'not-found' };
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
                ok: true,
                data: {
                    withdrawnAt: new Date(withdrawnAt).toISOString(),
                    purgeAfter: new Date(new Date(withdrawnAt).getTime() + student_retention_1.SENSITIVE_DATA_RETENTION_MS).toISOString(),
                },
            };
        },
        async purgeDueSensitiveData(now = new Date()) {
            const cutoff = new Date(now.getTime() - student_retention_1.SENSITIVE_DATA_RETENTION_MS);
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
            }));
            let purged = 0;
            for (const student of candidates) {
                if (!(0, student_retention_1.sensitiveDataPurgeDue)(student, now))
                    continue;
                const studentUserId = relationId(student.studentUser);
                const signatureIds = new Set();
                const studentSignatureId = relationId(student.studentSignature);
                if (studentSignatureId !== undefined)
                    signatureIds.add(studentSignatureId);
                let userSignatureId;
                if (studentUserId !== undefined) {
                    const user = await users.findOne({
                        where: { id: studentUserId },
                        select: ['id'],
                        populate: {
                            signature: { select: ['id'] },
                            signatureReference: { select: ['id'] },
                        },
                    });
                    const signatureId = relationId(user?.signature) ?? relationId(user?.signatureReference);
                    userSignatureId = signatureId;
                    if (signatureId !== undefined)
                        signatureIds.add(signatureId);
                }
                for (const fileId of signatureIds) {
                    const file = await strapi.db.query('plugin::upload.file').findOne({
                        where: { id: fileId },
                    });
                    if (!file)
                        continue;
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
