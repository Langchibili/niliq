import type { Core } from '@strapi/strapi';

type OwnerContext = {
  state: { user?: { id: number; accountType?: string } };
  params: Record<string, string>;
  method: string;
  query: { filters?: unknown };
};

type OwnerConfig = {
  contentType?: string;
  ownerPath?: string[];
  param?: string;
};

function nestedPopulate(path: string[]): Record<string, unknown> {
  return path.reduceRight<Record<string, unknown> | true>((populate, relation) => {
    if (populate === true) return { [relation]: true };
    return { [relation]: { populate } };
  }, true) as Record<string, unknown>;
}

function getPath(value: unknown, path: string[]): unknown {
  return path.reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return undefined;
    return (current as Record<string, unknown>)[key];
  }, value);
}

function ownerFilter(path: string[], userId: number): Record<string, unknown> {
  return path.reduceRight<Record<string, unknown>>(
    (filter, relation) => ({ [relation]: filter }),
    { id: userId },
  );
}

export default async (
  ctx: OwnerContext,
  config: OwnerConfig,
  { strapi }: { strapi: Core.Strapi },
) => {
  const userId = ctx.state.user?.id;
  const ownerPath = config.ownerPath;
  if (!userId || !config.contentType || !ownerPath?.length || ctx.method !== 'GET') return false;
  if (ctx.state.user?.accountType === 'appAdmin') return true;

  const documentId = ctx.params[config.param ?? 'documentId'];
  if (!documentId) {
    const filters =
      ctx.query.filters && typeof ctx.query.filters === 'object' && !Array.isArray(ctx.query.filters)
        ? (ctx.query.filters as Record<string, unknown>)
        : {};
    ctx.query.filters = { ...filters, ...ownerFilter(ownerPath, userId) };
    return true;
  }

  const record = (await strapi.db.query(config.contentType).findOne({
    where: { documentId },
    populate: nestedPopulate(ownerPath),
  })) as Record<string, unknown> | null;
  const owner = getPath(record, ownerPath);
  return Boolean(
    owner &&
      typeof owner === 'object' &&
      !Array.isArray(owner) &&
      (owner as { id?: unknown }).id === userId,
  );
};
