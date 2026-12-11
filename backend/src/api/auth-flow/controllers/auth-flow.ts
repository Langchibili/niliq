import type { Core } from '@strapi/strapi';
import { canAttemptOtp, nextOtpAttemptCount, verifyOtpHash } from '../../../utils/otp';
import {
  isOtpPurpose,
  normalizeOtpIdentifier,
  otpChannelForPurpose,
  staffSignInRoles,
  type OtpPurpose,
} from '../../../utils/auth-flow';
import { revokedTokenVersion } from '../../../utils/user-lifecycle';
import {
  completeEnrollmentEmailVerification,
  findPendingEnrollmentByCredential,
  markEnrollmentPhoneVerified,
  setEnrollmentPhone,
} from '../../enrollment/services/enrollment';
import { isEnrollmentCredential } from '../../../utils/enrollment-credential';

type AuthUser = {
  id: number;
  email?: string;
  username?: string;
  accountType?: string;
  fullName?: string;
  studentId?: string;
  tokenVersion?: number;
  status?: string;
};

type AuthContext = {
  request: {
    body?: Record<string, unknown>;
    header?: Record<string, string | string[] | undefined>;
  };
  params: Record<string, string>;
  state: { user?: AuthUser };
  badRequest: (message: string) => unknown;
  unauthorized: (message: string) => unknown;
};

function enrollmentCredential(ctx: AuthContext): string | undefined {
  const header = ctx.request.header?.authorization;
  if (typeof header !== 'string') return undefined;
  const match = /^Bearer\s+([^\s]+)$/i.exec(header.trim());
  return match && isEnrollmentCredential(match[1]) ? match[1] : undefined;
}

type VerificationOptions = {
  purpose: OtpPurpose;
  roles: readonly string[];
  studentId?: string;
  fullName?: string;
};

function publicUser(user: AuthUser) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    accountType: user.accountType,
    fullName: user.fullName,
    studentId: user.studentId,
  };
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  async function verifyAndIssue(ctx: AuthContext, options: VerificationOptions) {
    const body = ctx.request.body ?? {};
    const identifierValue =
      typeof body.identifier === 'string'
        ? body.identifier
        : typeof body.email === 'string'
          ? body.email
          : typeof body.phoneNumber === 'string'
            ? body.phoneNumber
            : '';
    const code = typeof body.code === 'string' ? body.code : '';
    const channel = otpChannelForPurpose(options.purpose);
    const identifier = normalizeOtpIdentifier(channel, identifierValue);
    if (!identifier || !code) return ctx.badRequest('identifier and code are required');
    const studentId =
      typeof body.studentId === 'string' ? body.studentId.trim() : options.studentId;
    if (options.purpose === 'enrollment') {
      if (
        typeof studentId !== 'string' ||
        !studentId ||
        studentId.length > 100
      ) {
        return ctx.badRequest('A valid studentId is required');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
        return ctx.badRequest('A valid email address is required');
      }
    }
    let enrollmentPhonePending:
      | Awaited<ReturnType<typeof findPendingEnrollmentByCredential>>
      | undefined;
    if (options.purpose === 'enrollment_phone') {
      const credential = enrollmentCredential(ctx);
      if (!credential) return ctx.unauthorized('Enrollment authentication is required');
      enrollmentPhonePending = await findPendingEnrollmentByCredential(strapi, credential);
      if (!enrollmentPhonePending) {
        return ctx.unauthorized('Enrollment authentication is required');
      }
      if (enrollmentPhonePending.pendingEnrollmentPhone !== identifier) {
        return ctx.badRequest('Invalid or expired OTP');
      }
    }

    const otp = await strapi.db.query('api::otp-code.otp-code').findOne({
      where: {
        otpCodeChannel: channel,
        otpCodeTarget: identifier,
        otpCodePurpose: options.purpose,
        otpCodeConsumedAt: null,
      },
    });
    if (!otp || !canAttemptOtp(otp.otpCodeExpiresAt, otp.otpCodeAttempts)) {
      return ctx.badRequest('Invalid or expired OTP');
    }

    if (!verifyOtpHash(code, otp.otpCodeHash)) {
      await strapi.db.query('api::otp-code.otp-code').update({
        where: { id: otp.id },
        data: { otpCodeAttempts: nextOtpAttemptCount(otp.otpCodeAttempts) },
      });
      return ctx.badRequest('Invalid or expired OTP');
    }

    if (options.purpose === 'enrollment') {
      const verifiedStudentId = typeof studentId === 'string' ? studentId : '';
      if (!verifiedStudentId) return ctx.badRequest('A valid studentId is required');
      const verifiedAt = new Date();
      const enrollment = await completeEnrollmentEmailVerification(strapi, {
        otpId: otp.id,
        studentId: verifiedStudentId,
        email: identifier,
        verifiedAt,
      });
      return { data: enrollment };
    }
    if (options.purpose === 'enrollment_phone') {
      if (!enrollmentPhonePending) return ctx.unauthorized('Enrollment authentication is required');
      const verifiedAt = new Date();
      await markEnrollmentPhoneVerified(strapi, {
        pendingId: enrollmentPhonePending.id,
        otpId: otp.id,
        verifiedAt,
      });
      return { data: { verified: true } };
    }
    const user = await strapi.service('api::auth-flow.auth-flow').findSignInUser({
      purpose: options.purpose,
      identifier,
      studentId,
      roles: options.roles,
      fullName: options.fullName,
    });
    if (!user) return ctx.badRequest('Invalid or expired OTP');

    await strapi.db.query('api::otp-code.otp-code').update({
      where: { id: otp.id },
      data: { otpCodeConsumedAt: new Date() },
    });
    const jwtService = strapi.plugin('users-permissions').service('jwt');
    const token = jwtService.issue(
      { id: user.id, tokenVersion: user.tokenVersion ?? 0 },
      { expiresIn: '365d' },
    );
    return { data: { jwt: token, user: publicUser(user) } };
  }

  return {
    async requestOtp(ctx: AuthContext) {
      const body = ctx.request.body ?? {};
      const purposeValue =
        typeof body.purpose === 'string' ? body.purpose : 'student_login';
      if (!isOtpPurpose(purposeValue)) {
        return ctx.badRequest('A supported OTP purpose is required');
      }

      const channelValue = body.channel;
      const expectedChannel = otpChannelForPurpose(purposeValue);
      if (channelValue !== undefined && channelValue !== expectedChannel) {
        return ctx.badRequest('OTP channel does not match the requested purpose');
      }
      const identifier =
        typeof body.identifier === 'string' ? body.identifier.trim() : '';
      if (!identifier) return ctx.badRequest('identifier is required');
      const studentId =
        typeof body.studentId === 'string' ? body.studentId.trim() : '';
      if (purposeValue === 'enrollment') {
        if (!studentId || studentId.length > 100) {
          return ctx.badRequest('A valid studentId is required');
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.toLowerCase())) {
          return ctx.badRequest('A valid email address is required');
        }
      }
      if (purposeValue === 'enrollment_phone') {
        const credential = enrollmentCredential(ctx);
        const phone = normalizeOtpIdentifier('sms', identifier);
        if (!credential) return ctx.unauthorized('Enrollment authentication is required');
        if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
          return ctx.badRequest('An E.164 phone number is required');
        }
        const pending = await findPendingEnrollmentByCredential(strapi, credential);
        if (!pending) return ctx.unauthorized('Enrollment authentication is required');
        await setEnrollmentPhone(strapi, { pendingId: pending.id, phone });
      }

      await strapi.service('api::auth-flow.auth-flow').requestOtp(
        expectedChannel,
        purposeValue,
        identifier,
        studentId || undefined,
      );
      return { data: { message: 'If an account is eligible, a verification code was sent' } };
    },

    async verifyOtp(ctx: AuthContext) {
      const body = ctx.request.body ?? {};
      const purposeValue =
        typeof body.purpose === 'string' ? body.purpose : 'student_login';
      if (!isOtpPurpose(purposeValue)) {
        return ctx.badRequest('A supported OTP purpose is required');
      }
      if (purposeValue === 'enrollment') {
        return verifyAndIssue(ctx, { purpose: purposeValue, roles: [] });
      }
      const roles =
        purposeValue === 'staff_login' ? staffSignInRoles : ['student'];
      return verifyAndIssue(ctx, { purpose: purposeValue, roles });
    },

    async studentSignIn(ctx: AuthContext) {
      const body = ctx.request.body ?? {};
      if (typeof body.studentId !== 'string' || !body.studentId.trim()) {
        return ctx.badRequest('studentId is required');
      }
      ctx.request.body = {
        identifier: body.email,
        studentId: body.studentId,
        code: body.code,
      };
      return verifyAndIssue(ctx, {
        purpose: 'student_login',
        roles: ['student'],
        studentId: body.studentId.trim(),
      });
    },

    async staffSignIn(ctx: AuthContext) {
      const body = ctx.request.body ?? {};
      ctx.request.body = {
        identifier: body.email,
        code: body.code,
      };
      return verifyAndIssue(ctx, {
        purpose: 'staff_login',
        roles: staffSignInRoles,
      });
    },

    async queueAdminSignIn(ctx: AuthContext) {
      const body = ctx.request.body ?? {};
      if (typeof body.fullName !== 'string' || !body.fullName.trim()) {
        return ctx.badRequest('fullName is required');
      }
      ctx.request.body = {
        identifier: body.email,
        code: body.code,
      };
      return verifyAndIssue(ctx, {
        purpose: 'staff_login',
        roles: ['queueAdmin'],
        fullName: body.fullName.trim(),
      });
    },

    async borrowedPhoneSignIn(ctx: AuthContext) {
      const body = ctx.request.body ?? {};
      if (
        typeof body.studentId !== 'string' ||
        !body.studentId.trim() ||
        typeof body.phoneNumber !== 'string' ||
        !body.phoneNumber.trim()
      ) {
        return ctx.badRequest('studentId and phoneNumber are required');
      }
      ctx.request.body = {
        identifier: body.phoneNumber,
        studentId: body.studentId,
        phoneNumber: body.phoneNumber,
        code: body.code,
      };
      return verifyAndIssue(ctx, {
        purpose: 'peer_login',
        roles: ['student'],
        studentId: body.studentId.trim(),
      });
    },

    async me(ctx: AuthContext) {
      if (!ctx.state.user) return ctx.unauthorized('Authentication required');
      return { data: publicUser(ctx.state.user) };
    },

    async signOut(ctx: AuthContext) {
      const userId = ctx.state.user?.id;
      if (!userId) return ctx.unauthorized('Authentication required');

      const user = await strapi.db.query('plugin::users-permissions.user').findOne({
        where: { id: userId },
        select: ['id', 'tokenVersion', 'status'],
      });
      if (!user || user.status === 'revoked' || user.status === 'disabled') {
        return ctx.unauthorized('Authentication required');
      }
      await strapi.db.query('plugin::users-permissions.user').update({
        where: { id: userId },
        data: { tokenVersion: revokedTokenVersion(user.tokenVersion) },
      });
      return { data: { signedOut: true } };
    },
  };
};
