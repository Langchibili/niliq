export type AccountContext = {
  id?: number;
  accountType?: string;
  university?: number | { id: number } | null;
  branch?: number | { id: number } | null;
  tokenVersion?: number;
};

export function hasRole(user: AccountContext | undefined, roles: string[]): boolean {
  if (!user) return false;
  return Array.isArray(roles) && roles.includes(user.accountType ?? '');
}

export function scopeMatches(
  user: AccountContext | undefined,
  scope: { universityId?: number; branchId?: number },
): boolean {
  if (!user) return false;
  if (user.accountType === 'appAdmin') return true;

  const universityId =
    typeof user.university === 'number' ? user.university : user.university?.id;
  const branchId =
    typeof user.branch === 'number' ? user.branch : user.branch?.id;

  if (user.accountType === 'universityAdmin') {
    return scope.universityId !== undefined && universityId === scope.universityId;
  }
  if (user.accountType === 'branchAdmin') {
    return scope.branchId !== undefined && branchId === scope.branchId;
  }
  return false;
}

export function stripPrivateFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripPrivateFields);
  if (!value || typeof value !== 'object') return value;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return value;

  const privateKeys = new Set([
    'faceTemplateVector',
    'otpCodeHash',
    'devicePrivateKey',
    'privateKey',
    'sessionSecret',
  ]);
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (privateKeys.has(key)) continue;
    result[key] = stripPrivateFields(child);
  }
  return result;
}
