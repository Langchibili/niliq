import type { Core } from '@strapi/strapi';
import {
  ENROLLMENT_AUTH_STRATEGY,
  hashEnrollmentCredential,
  isEnrollmentCredential,
} from './enrollment-credential';

type EnrollmentPrincipal = {
  id: number;
  documentId: string;
  studentId: string;
  email: string;
  phone: string | null;
  phoneVerifiedAt: Date | string | null;
  expiresAt: Date | string;
  data: Record<string, unknown> | null;
};

type EnrollmentAuthContext = {
  request: { header?: Record<string, string | string[] | undefined> };
  state: { enrollment?: EnrollmentPrincipal };
};

function bearerCredential(ctx: EnrollmentAuthContext): string | undefined {
  const header = ctx.request.header?.authorization;
  if (typeof header !== 'string') return undefined;
  const match = /^Bearer\s+([^\s]+)$/i.exec(header.trim());
  return match && isEnrollmentCredential(match[1]) ? match[1] : undefined;
}

export function createEnrollmentAuthStrategy(strapi: Core.Strapi) {
  return {
    name: ENROLLMENT_AUTH_STRATEGY,
    async authenticate(ctx: EnrollmentAuthContext) {
      const token = bearerCredential(ctx);
      if (!token) return { authenticated: false };

      const pending = await strapi.db
        .query('api::pending-enrollment.pending-enrollment')
        .findOne({
          where: {
            pendingEnrollmentCredentialHash: hashEnrollmentCredential(token),
            pendingEnrollmentState: 'pending',
            pendingEnrollmentExpiresAt: { $gt: new Date() },
          },
          select: [
            'id',
            'documentId',
            'pendingEnrollmentStudentId',
            'pendingEnrollmentEmail',
            'pendingEnrollmentPhone',
            'pendingEnrollmentPhoneVerifiedAt',
            'pendingEnrollmentExpiresAt',
            'pendingEnrollmentData',
          ],
        });

      if (!pending) return { authenticated: false };

      const principal: EnrollmentPrincipal = {
        id: pending.id,
        documentId: pending.documentId,
        studentId: pending.pendingEnrollmentStudentId,
        email: pending.pendingEnrollmentEmail,
        phone: pending.pendingEnrollmentPhone ?? null,
        phoneVerifiedAt: pending.pendingEnrollmentPhoneVerifiedAt ?? null,
        expiresAt: pending.pendingEnrollmentExpiresAt,
        data: pending.pendingEnrollmentData ?? null,
      };
      ctx.state.enrollment = principal;
      return { authenticated: true, credentials: principal };
    },
    async verify(auth: { credentials?: unknown }) {
      if (!auth.credentials || typeof auth.credentials !== 'object') {
        throw new Error('Enrollment authentication is required');
      }
    },
  };
}

export type { EnrollmentPrincipal };
