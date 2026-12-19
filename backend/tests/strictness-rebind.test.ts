import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import {
  persistStrictnessUpdate,
  scopedChangeAllowed,
  validateStrictnessUpdate,
  type StrictnessUpdate,
} from '../src/utils/strictness.ts';
import { rebindAllowed } from '../src/utils/rebind.ts';
import { createBindingId } from '../src/utils/user-lifecycle.ts';
import { deviceKeyFingerprint, normalizeDevicePublicKey } from '../src/utils/device-key.ts';
import deviceRoutes from '../src/api/device/routes/device.ts';

test('all strictness fields must be booleans', () => {
  assert.equal(validateStrictnessUpdate({
    allowAttendanceTaking: false,
    takeAttendanceWithoutGeofencingVenue: true,
    takeAttendanceWithoutBluetooth: false,
    takeAttendanceWithoutImageRecognition: true,
  }) !== null, true);
  assert.equal(validateStrictnessUpdate({ allowAttendanceTaking: 'false' }), null);
});

test('branch admin cannot change another branch', () => {
  assert.equal(scopedChangeAllowed('branchAdmin', undefined, 3, 'branch', 0, 3), true);
  assert.equal(scopedChangeAllowed('branchAdmin', undefined, 3, 'branch', 0, 4), false);
});

test('university admin can change branches only within its university', () => {
  assert.equal(scopedChangeAllowed('universityAdmin', 5, undefined, 'branch', 5, 3), true);
  assert.equal(scopedChangeAllowed('universityAdmin', 5, undefined, 'branch', 6, 3), false);
});

test('lecturer cannot change strictness', () => {
  assert.equal(scopedChangeAllowed('lecturer', undefined, 3, 'branch', 0, 3), false);
});

test('app admin can change strictness anywhere', () => {
  assert.equal(scopedChangeAllowed('appAdmin', undefined, undefined, 'branch', 0, 99), true);
});

test('strictness changes upsert scoped settings and atomically audit old/new values', async () => {
  const update: StrictnessUpdate = {
    allowAttendanceTaking: true,
    takeAttendanceWithoutGeofencingVenue: false,
    takeAttendanceWithoutBluetooth: true,
    takeAttendanceWithoutImageRecognition: false,
  };
  const settings = new Map<string, { id: number; admnSettingValue: unknown }>([
    ['branch:3:allowAttendanceTaking', { id: 8, admnSettingValue: false }],
  ]);
  const audits: Record<string, unknown>[] = [];
  let mirrored: StrictnessUpdate | undefined;
  let nextId = 9;
  let transactionCount = 0;

  await persistStrictnessUpdate({
    transaction: async (callback) => {
      transactionCount += 1;
      return callback();
    },
    findSetting: async (where) => {
      const relation = where.admnSettingBranch as { id: number };
      return settings.get(`branch:${relation.id}:${String(where.admnSettingKey)}`) ?? null;
    },
    updateSetting: async (id, data) => {
      const existing = [...settings.values()].find((setting) => setting.id === id);
      assert.ok(existing);
      existing.admnSettingValue = data.admnSettingValue;
    },
    createSetting: async (data) => {
      const relation = data.admnSettingBranch as number;
      settings.set(`branch:${relation}:${String(data.admnSettingKey)}`, {
        id: nextId++,
        admnSettingValue: data.admnSettingValue,
      });
    },
    updateMirror: async (level, id, data) => {
      assert.equal(level, 'branch');
      assert.equal(id, 3);
      mirrored = data;
    },
    createAudit: async (data) => {
      audits.push(data);
    },
  }, 'branch', 3, 17, update);

  assert.equal(transactionCount, 1);
  assert.equal(settings.size, 4);
  assert.equal(settings.get('branch:3:allowAttendanceTaking')?.admnSettingValue, true);
  assert.deepEqual(mirrored, update);
  assert.equal(audits.length, 1);
  assert.deepEqual(audits[0].auditOldValue, {
    allowAttendanceTaking: false,
    takeAttendanceWithoutGeofencingVenue: null,
    takeAttendanceWithoutBluetooth: null,
    takeAttendanceWithoutImageRecognition: null,
  });
  assert.deepEqual(audits[0].auditNewValue, update);
  assert.equal(audits[0].auditScope, 'branch');
  assert.equal(audits[0].auditScopeId, 3);
  assert.equal(audits[0].auditActor, 17);
});

test('binding id and app-admin rebind rules', () => {
  assert.equal(createBindingId(3, 12, '20240001'), '3-12-20240001');
  assert.equal(rebindAllowed('appAdmin'), true);
  assert.equal(rebindAllowed('lecturer'), false);
});

test('device registration and rebind routes enforce student and app-admin roles', () => {
  const [register, rebind] = deviceRoutes.routes;
  assert.equal(register.path, '/devices/register');
  assert.deepEqual(register.config.policies[1], {
    name: 'global::has-role',
    config: { roles: ['student'] },
  });
  assert.equal(rebind.path, '/devices/:userId/rebind');
  assert.deepEqual(rebind.config.policies[1], {
    name: 'global::has-role',
    config: { roles: ['appAdmin'] },
  });
});

test('device keys are normalized and weak or malformed keys are rejected', () => {
  const { publicKey } = generateKeyPairSync('ed25519');
  const { publicKey: weakPublicKey } = generateKeyPairSync('rsa', { modulusLength: 1024 });
  const pem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const weakPem = weakPublicKey.export({ type: 'spki', format: 'pem' }).toString();
  const normalized = normalizeDevicePublicKey(pem);

  assert.equal(normalized, pem);
  assert.match(deviceKeyFingerprint(normalized ?? ''), /^[a-f0-9]{64}$/);
  assert.equal(normalizeDevicePublicKey('not a public key'), null);
  assert.equal(normalizeDevicePublicKey(weakPem), null);
});
