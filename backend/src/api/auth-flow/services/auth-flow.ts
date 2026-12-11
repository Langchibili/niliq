import type { Core } from '@strapi/strapi';
import { generateOtp } from '../../../utils/otp';
import {
  allStaffRoles,
  isUserEligibleForSignIn,
  normalizeOtpIdentifier,
  otpChannelForPurpose,
  type OtpChannel,
  type OtpPurpose,
} from '../../../utils/auth-flow';
import messaging from '../../../services/messaging';

export default ({ strapi }: { strapi: Core.Strapi }) => {
  async function findSignInUser(input: {
    purpose: OtpPurpose;
    identifier: string;
    studentId?: string;
    roles: readonly string[];
    fullName?: string;
  }) {
    const channel = otpChannelForPurpose(input.purpose);
    const identifier = normalizeOtpIdentifier(channel, input.identifier);
    const user = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: {
        [channel === 'email' ? 'email' : 'phoneNumber']: identifier,
      },
    });
    if (!user) return undefined;
    const staff =
      input.purpose === 'staff_login'
        ? await strapi.db.query('api::staff-member.staff-member').findOne({
            where: { staffMemberUser: { id: user.id } },
            select: [
              'staffMemberIsLecturer',
              'staffMemberIsQueueAdmin',
              'staffMemberFullName',
            ],
          })
        : undefined;
    if (!isUserEligibleForSignIn({ ...input, user, staff })) return undefined;
    return user;
  }

  return {
    findSignInUser,
    async requestOtp(
      channel: OtpChannel,
      purpose: OtpPurpose,
      identifier: string,
      studentId?: string,
    ) {
      if (channel !== otpChannelForPurpose(purpose)) {
        throw new Error('OTP channel does not match the requested purpose');
      }
      const target = normalizeOtpIdentifier(channel, identifier);
      if (!target) throw new Error('OTP target is required');

      messaging.assertAvailable(channel);
      if (purpose !== 'enrollment' && purpose !== 'enrollment_phone') {
        const roles = purpose === 'staff_login' ? allStaffRoles : ['student'];
        const eligibleUser = await findSignInUser({
          purpose,
          identifier: target,
          studentId,
          roles,
        });
        if (!eligibleUser) return;
      }

      const code = generateOtp();
      await strapi.db.query('api::otp-code.otp-code').deleteMany({
        where: {
          otpCodeChannel: channel,
          otpCodePurpose: purpose,
          otpCodeTarget: target,
          otpCodeConsumedAt: null,
        },
      });
      await strapi.db.query('api::otp-code.otp-code').create({
        data: {
          otpCodeChannel: channel,
          otpCodePurpose: purpose,
          otpCodeTarget: target,
          otpCodePlain: code,
          otpCodeAttempts: 0,
        },
      });
      await messaging.send({
        channel,
        target,
        text: `Your NILIQ verification code is ${code}`,
      });
    },
  };
};
