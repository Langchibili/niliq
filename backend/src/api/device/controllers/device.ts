import type { Core } from '@strapi/strapi';
import { createBindingId, revokedTokenVersion } from '../../../utils/user-lifecycle';
import { deviceKeyFingerprint, normalizeDevicePublicKey } from '../../../utils/device-key';
import { rebindAllowed } from '../../../utils/rebind';

type DeviceUser = {
  id: number;
  accountType?: string;
  studentId?: string;
  bindingId?: string;
  devicePublicKey?: string | null;
  tokenVersion?: number;
  status?: string;
  university?: number | { id: number };
  branch?: number | { id: number };
};

type DeviceContext = {
  state: { user?: { id: number; accountType?: string } };
  params: Record<string, string>;
  request: { body?: Record<string, unknown> };
  badRequest: (message: string) => unknown;
  unauthorized: (message: string) => unknown;
  forbidden: (message: string) => unknown;
  notFound: (message: string) => unknown;
};

function relationId(value: number | { id: number } | undefined): number | undefined {
  return typeof value === 'number' ? value : value?.id;
}

function userBindingId(user: DeviceUser): string | undefined {
  return createBindingId(
    relationId(user.university),
    relationId(user.branch),
    user.studentId,
  );
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const users = strapi.db.query('plugin::users-permissions.user');

  async function findStudent(userId: number) {
    return users.findOne({
      where: { id: userId },
      select: ['id', 'accountType', 'studentId', 'bindingId', 'devicePublicKey', 'tokenVersion', 'status'],
      populate: {
        university: { select: ['id'] },
        branch: { select: ['id'] },
      },
    }) as Promise<DeviceUser | null>;
  }

  return {
    async register(ctx: DeviceContext) {
      const currentUser = ctx.state.user;
      if (!currentUser) return ctx.unauthorized('Authentication required');
      if (currentUser.accountType !== 'student') return ctx.forbidden('Student account required');

      const publicKey = normalizeDevicePublicKey(ctx.request.body?.publicKey);
      if (!publicKey) return ctx.badRequest('A supported device public key is required');

      let outcome: 'registered' | 'already-bound' | 'missing' | 'invalid-binding' = 'missing';
      let bindingId: string | undefined;
      await strapi.db.transaction(async () => {
        const user = await findStudent(currentUser.id);
        if (!user || user.status !== 'active' || user.accountType !== 'student') {
          outcome = 'missing';
          return;
        }
        bindingId = userBindingId(user);
        if (!bindingId || bindingId !== user.bindingId) {
          outcome = 'invalid-binding';
          return;
        }
        if (user.devicePublicKey) {
          outcome = user.devicePublicKey === publicKey ? 'registered' : 'already-bound';
          return;
        }
        const updated = await users.update({
          where: { id: user.id, devicePublicKey: null },
          data: { devicePublicKey: publicKey },
        });
        outcome = updated ? 'registered' : 'already-bound';
      });

      if (outcome === 'missing') return ctx.notFound('Active student account not found');
      if (outcome === 'invalid-binding') return ctx.badRequest('A valid server-generated binding is required');
      if (outcome === 'already-bound') {
        return ctx.badRequest('This account is already bound; an administrator must approve a rebind');
      }
      return { data: { registered: true, bindingId } };
    },

    async rebind(ctx: DeviceContext) {
      const actor = ctx.state.user;
      if (!actor) return ctx.unauthorized('Authentication required');
      if (!rebindAllowed(actor.accountType)) return ctx.forbidden('App administrator approval is required');

      const targetId = Number(ctx.params.userId);
      if (!Number.isSafeInteger(targetId) || targetId <= 0) {
        return ctx.badRequest('A valid userId is required');
      }
      const publicKey = normalizeDevicePublicKey(ctx.request.body?.publicKey);
      if (!publicKey) return ctx.badRequest('A supported device public key is required');

      let outcome: 'rebound' | 'missing' | 'invalid-binding' = 'missing';
      let bindingId: string | undefined;
      await strapi.db.transaction(async () => {
        const user = await findStudent(targetId);
        if (!user || user.status !== 'active' || user.accountType !== 'student') {
          outcome = 'missing';
          return;
        }
        bindingId = userBindingId(user);
        if (!bindingId) {
          outcome = 'invalid-binding';
          return;
        }

        const updated = await users.update({
          where: { id: user.id },
          data: {
            bindingId,
            devicePublicKey: publicKey,
            tokenVersion: revokedTokenVersion(user.tokenVersion),
          },
        });
        if (!updated) {
          outcome = 'missing';
          return;
        }
        await strapi.db.query('api::audit-log.audit-log').create({
          data: {
            auditAction: 'device.rebound',
            auditScope: 'student',
            auditScopeId: user.id,
            auditOldValue: {
              bindingId: user.bindingId ?? null,
              deviceKeyFingerprint: user.devicePublicKey
                ? deviceKeyFingerprint(user.devicePublicKey)
                : null,
            },
            auditNewValue: {
              bindingId,
              deviceKeyFingerprint: deviceKeyFingerprint(publicKey),
            },
            auditActor: actor.id,
          },
        });
        outcome = 'rebound';
      });

      if (outcome === 'missing') return ctx.notFound('Active student account not found');
      if (outcome === 'invalid-binding') return ctx.badRequest('Student does not have a complete university, branch and student ID');
      return { data: { rebound: true, bindingId } };
    },
  };
};
