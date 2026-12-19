import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(backendRoot, '..');

function read(relativePath: string): string {
  return fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');
}

test('v2 settings matrix and cascade evidence are present', () => {
  const resolver = read('backend/src/utils/settings-resolver.ts');
  const settingsTest = read('backend/tests/settings-resolver.test.ts');
  const policyTest = read('backend/tests/checkin-policy.test.ts');

  assert.match(resolver, /branch[\s\S]*university[\s\S]*country[\s\S]*platform/);
  assert.match(settingsTest, /null falls through/);
  assert.match(settingsTest, /face threshold rejects 84 and accepts 85/);
  assert.match(policyTest, /all eight policy combinations/);
});

test('queue requirements and display rules are bounded', () => {
  const validation = read('backend/src/utils/queue-validation.ts');
  const queueTest = read('backend/tests/queue-requirements.test.ts');
  const studentQueue = read('niliqstudent/src/app/queues.tsx');

  assert.match(validation, /title\.length < 3 \|\| title\.length > 120/);
  assert.match(validation, /requirementsInput\.length > 20/);
  assert.match(validation, /text\.length > 100/);
  assert.match(queueTest, /missing requirements become an empty list/);
  assert.match(studentQueue, /queue\.requirements\.length > 0/);
  assert.doesNotMatch(studentQueue, /Requirements[\s\S]*empty/);
});

test('enrollment finalization uses one transaction and encrypted face vectors', () => {
  const enrollment = read('backend/src/api/enrollment/services/enrollment.ts');
  const enrollmentTest = read('backend/tests/enrollment.test.ts');
  const securityTest = read('backend/tests/enrollment-security.test.ts');

  assert.match(enrollment, /await strapi\.db\.transaction/);
  assert.match(enrollment, /encryptFaceTemplate\(input\.faceVector\)/);
  assert.match(enrollmentTest, /finalization uses one transaction and rolls back/);
  assert.match(securityTest, /aes-256-gcm/);
  assert.doesNotMatch(enrollment, /faceTemplate.*(?:File|Photo|Selfie)/i);
});

test('device binding and signed key evidence are present', () => {
  const lifecycle = read('backend/src/utils/user-lifecycle.ts');
  const lifecycleTest = read('backend/tests/user-lifecycle.test.ts');
  const strictnessTest = read('backend/tests/strictness-rebind.test.ts');
  const policyTest = read('backend/tests/auth-policy.test.ts');

  assert.match(lifecycle, /universityId.*branchId.*studentId/);
  assert.match(lifecycleTest, /binding id has the required format/);
  assert.match(strictnessTest, /binding id and app-admin rebind rules/);
  assert.match(policyTest, /device-signed accepts the bound key/);
});

test('peer face rules are mandatory and template memory is ephemeral', () => {
  const policy = read('backend/src/utils/checkin-policy.ts');
  const policyTest = read('backend/tests/checkin-policy.test.ts');
  const nativePolicy = read('niliqstudent/modules/niliq-attendance/src/attendance-policy.ts');
  const nativeTest = read('niliqstudent/modules/niliq-attendance/src/attendance-policy.test.ts');

  assert.match(policy, /input\.settings\.takeAttendanceWithoutImageRecognition === false \|\| input\.isPeerCheckin === true/);
  assert.match(policyTest, /peer check-in always requires a bound, session-matched face result/);
  assert.match(nativePolicy, /class GuestTemplateMemory/);
  assert.match(nativePolicy, /clear\(\): void/);
  assert.match(nativeTest, /guest template memory can be cleared/);
  assert.match(nativeTest, /required checks follow the snapshot and always include guest face/);
});

test('routes and policies have explicit inventory coverage', () => {
  const routeTest = read('backend/tests/route-inventory.test.ts');
  const authTest = read('backend/tests/auth-policy.test.ts');
  const contract = read('docs/api-contract.md');

  assert.match(routeTest, /every custom route is documented and has an explicit policy/);
  assert.match(authTest, /public OTP policy only permits allow-listed POST routes/);
  assert.match(authTest, /public place detection policy only permits its exact GET endpoint/);
  assert.match(contract, /auth-flow/);
});

test('student app exposes policy-derived attendance and queue areas', () => {
  const home = read('niliqstudent/src/app/index.tsx');
  const nativePolicyTest = read('niliqstudent/modules/niliq-attendance/src/attendance-policy.test.ts');

  assert.match(home, /Take attendance/);
  assert.match(home, /Join queues/);
  assert.match(home, /Campus services are unavailable/);
  assert.match(nativePolicyTest, /home areas include only policy-enabled student areas/);
});
