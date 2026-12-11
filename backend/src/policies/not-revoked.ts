type AuthContext = {
  state: { user?: { id?: number; tokenVersion?: number } };
  request: { header?: Record<string, string | string[] | undefined> };
};

function tokenVersionFromHeader(header: string | string[] | undefined): number | undefined {
  if (typeof header !== 'string') return undefined;
  const match = /^Bearer\s+([^\s]+)$/i.exec(header.trim());
  if (!match) return undefined;

  const parts = match[1].split('.');
  if (parts.length !== 3) return undefined;

  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      tokenVersion?: unknown;
    };
    return typeof payload.tokenVersion === 'number' && Number.isSafeInteger(payload.tokenVersion)
      ? payload.tokenVersion
      : undefined;
  } catch {
    return undefined;
  }
}

export default (ctx: AuthContext) => {
  const user = ctx.state.user;
  if (!user?.id) return false;

  const tokenVersion = tokenVersionFromHeader(ctx.request.header?.authorization);
  if (tokenVersion === undefined) return false;

  const currentVersion = user.tokenVersion ?? 0;
  return Number.isSafeInteger(currentVersion) && tokenVersion === currentVersion;
};
