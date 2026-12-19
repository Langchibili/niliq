import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import messaging from '../src/services/messaging.ts';

test('development OTP stub does not write codes or recipient addresses to its log', async () => {
  const previousEnvironment = process.env.NODE_ENV;
  const previousOutboxFlag = process.env.DEV_OTP_FILE_ENABLED;
  const previousDirectory = process.cwd();
  const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'niliq-messaging-'));
  process.env.NODE_ENV = 'development';
  delete process.env.DEV_OTP_FILE_ENABLED;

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
    if (previousOutboxFlag === undefined) delete process.env.DEV_OTP_FILE_ENABLED;
    else process.env.DEV_OTP_FILE_ENABLED = previousOutboxFlag;
  }
});

test('enabled development OTP outbox stores the message locally and nowhere else', async () => {
  const previousEnvironment = process.env.NODE_ENV;
  const previousOutboxFlag = process.env.DEV_OTP_FILE_ENABLED;
  const previousDirectory = process.cwd();
  const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'niliq-messaging-'));
  process.env.NODE_ENV = 'development';
  process.env.DEV_OTP_FILE_ENABLED = 'true';

  try {
    process.chdir(temporaryDirectory);
    await messaging.send({
      channel: 'email',
      target: 'qa.student.20261218@example.invalid',
      text: 'Your NILIQ verification code is 123456',
    });

    const outbox = await fs.readFile(
      path.join(temporaryDirectory, '.dev-otp', 'outbox.log'),
      'utf8',
    );
    assert.match(outbox, /123456/);
    assert.match(outbox, /qa\.student\.20261218@example\.invalid/);
    await assert.rejects(
      fs.access(path.join(temporaryDirectory, 'runtime', 'otp-messages.log')),
    );
  } finally {
    process.chdir(previousDirectory);
    await fs.rm(temporaryDirectory, { recursive: true, force: true });
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
    if (previousOutboxFlag === undefined) delete process.env.DEV_OTP_FILE_ENABLED;
    else process.env.DEV_OTP_FILE_ENABLED = previousOutboxFlag;
  }
});

test('development OTP outbox setting cannot enable messaging in production', async () => {
  const previousEnvironment = process.env.NODE_ENV;
  const previousOutboxFlag = process.env.DEV_OTP_FILE_ENABLED;
  const previousDirectory = process.cwd();
  const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'niliq-messaging-'));
  process.env.NODE_ENV = 'production';
  process.env.DEV_OTP_FILE_ENABLED = 'true';

  try {
    process.chdir(temporaryDirectory);
    await assert.rejects(
      messaging.send({
        channel: 'email',
        target: 'qa.student.20261218@example.invalid',
        text: 'Your NILIQ verification code is 123456',
      }),
      /provider integration is not implemented/,
    );
    await assert.rejects(fs.access(path.join(temporaryDirectory, '.dev-otp', 'outbox.log')));
  } finally {
    process.chdir(previousDirectory);
    await fs.rm(temporaryDirectory, { recursive: true, force: true });
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
    if (previousOutboxFlag === undefined) delete process.env.DEV_OTP_FILE_ENABLED;
    else process.env.DEV_OTP_FILE_ENABLED = previousOutboxFlag;
  }
});
