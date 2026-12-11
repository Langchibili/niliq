import { createPublicKey, verify } from 'node:crypto';
import type { Core } from '@strapi/strapi';

type DeviceContext = {
  state: { user?: { id: number } };
  request: {
    header?: Record<string, string | string[] | undefined>;
    body?: unknown;
  };
  method: string;
  path: string;
  query?: Record<string, unknown>;
};

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (!value || typeof value !== 'object') return JSON.stringify(value) ?? 'null';

  const entries = Object.entries(value as Record<string, unknown>)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, child]) => `${JSON.stringify(key)}:${canonicalJson(child)}`);
  return `{${entries.join(',')}}`;
}

export default async (
  ctx: DeviceContext,
  _config: unknown,
  { strapi }: { strapi: Core.Strapi },
) => {
  const userId = ctx.state.user?.id;
  const headers = ctx.request.header;
  const signatureHeader = headers?.['x-device-signature'];
  const bindingHeader = headers?.['x-device-binding-id'];
  if (
    !userId ||
    typeof signatureHeader !== 'string' ||
    typeof bindingHeader !== 'string' ||
    !signatureHeader ||
    !bindingHeader
  ) {
    return false;
  }

  const user = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: userId, bindingId: bindingHeader },
    select: ['devicePublicKey'],
  });
  if (typeof user?.devicePublicKey !== 'string' || !user.devicePublicKey) return false;

  try {
    const publicKey = createPublicKey(user.devicePublicKey);
    const signature = Buffer.from(signatureHeader, 'base64');
    if (signature.length === 0) return false;
    const message = [
      ctx.method.toUpperCase(),
      ctx.path,
      canonicalJson(ctx.query ?? {}),
      bindingHeader,
      canonicalJson(ctx.request.body ?? {}),
    ].join('\n');
    const algorithm =
      publicKey.asymmetricKeyType === 'ed25519' || publicKey.asymmetricKeyType === 'ed448'
        ? null
        : 'sha256';
    return verify(algorithm, Buffer.from(message, 'utf8'), publicKey, signature);
  } catch {
    return false;
  }
};
