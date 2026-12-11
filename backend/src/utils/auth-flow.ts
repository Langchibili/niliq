export const otpPurposes = [
  'student_login',
  'staff_login',
  'peer_login',
  'enrollment',
  'enrollment_phone',
] as const;

export type OtpPurpose = (typeof otpPurposes)[number];
export type OtpChannel = 'email' | 'sms';

export const staffSignInRoles = [
  'lecturer',
  'appAdmin',
  'universityAdmin',
  'branchAdmin',
] as const;

export const allStaffRoles = [...staffSignInRoles, 'queueAdmin'] as const;

export function isOtpPurpose(value: string): value is OtpPurpose {
  return otpPurposes.includes(value as OtpPurpose);
}

export function otpChannelForPurpose(purpose: OtpPurpose): OtpChannel {
  return purpose === 'peer_login' || purpose === 'enrollment_phone' ? 'sms' : 'email';
}

export function normalizeOtpIdentifier(channel: OtpChannel, identifier: string): string {
  const trimmed = identifier.trim();
  return channel === 'email' ? trimmed.toLowerCase() : trimmed;
}

export function matchesFullName(actual: unknown, supplied: string | undefined): boolean {
  return (
    typeof actual === 'string' &&
    typeof supplied === 'string' &&
    actual.trim().toLowerCase() === supplied.trim().toLowerCase()
  );
}

export function isUserEligibleForSignIn(input: {
  user: {
    accountType?: string;
    studentId?: string;
    status?: string;
  };
  staff?: {
    staffMemberIsLecturer?: boolean;
    staffMemberIsQueueAdmin?: boolean;
    staffMemberFullName?: string;
  };
  purpose: OtpPurpose;
  studentId?: string;
  roles: readonly string[];
  fullName?: string;
}): boolean {
  const { user, staff } = input;
  if (user.status === 'revoked' || user.status === 'disabled') return false;

  if (input.purpose === 'student_login' || input.purpose === 'peer_login') {
    return (
      user.accountType === 'student' &&
      typeof input.studentId === 'string' &&
      user.studentId === input.studentId.trim()
    );
  }
  if (input.purpose !== 'staff_login') return false;

  const roles = new Set<string>();
  if (
    user.accountType === 'appAdmin' ||
    user.accountType === 'universityAdmin' ||
    user.accountType === 'branchAdmin'
  ) {
    roles.add(user.accountType);
  }
  if (staff?.staffMemberIsLecturer) roles.add('lecturer');
  if (staff?.staffMemberIsQueueAdmin) roles.add('queueAdmin');
  if (!input.roles.some((role) => roles.has(role))) return false;
  if (input.roles.length === 1 && input.roles[0] === 'queueAdmin') {
    return (
      staff?.staffMemberIsQueueAdmin === true &&
      matchesFullName(staff.staffMemberFullName, input.fullName)
    );
  }
  return true;
}
