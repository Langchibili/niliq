import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import messaging from '../src/services/messaging.ts';

test('development OTP stub does not write codes or recipient addresses to its log', async () => {
  const previousEnvironment = process.env.NODE_ENV;
  const previousDirectory = process.cwd();
  const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'niliq-messaging-'));
  process.env.NODE_ENV = 'development';

  try {
    process.chdir(temporaryDirectory);
    await messaging.send({
      channel: 'sms',
      target: '+260971234567',
      text: 'Your NILIQ verification code is 123456',
    });
    const log = await fs.readFile(
      path.join(temporaryDirectory, 'runtime', 'otp-messages.log'),
      'utf8',
    );
    assert.match(log, /"channel":"sms"/);
    assert.doesNotMatch(log, /123456|\+260971234567|verification code/);
  } finally {
    process.chdir(previousDirectory);
    await fs.rm(temporaryDirectory, { recursive: true, force: true });
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
  }
});
