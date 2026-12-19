import fs from 'node:fs/promises';
import path from 'node:path';

export type Message = { channel: 'email' | 'sms'; target: string; text: string };

export default {
  assertAvailable(channel: Message['channel']): void {
    if (process.env.NODE_ENV !== 'development') {
      throw new Error(`${channel} provider integration is not implemented`);
    }
  },

  async send(message: Message): Promise<void> {
    this.assertAvailable(message.channel);
    if (process.env.NODE_ENV === 'development') {
      if (process.env.DEV_OTP_FILE_ENABLED === 'true') {
        const file = path.join(process.cwd(), '.dev-otp', 'outbox.log');
        await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
        await fs.appendFile(file, `${JSON.stringify({
          channel: message.channel,
          target: message.target,
          text: message.text,
          recordedAt: new Date().toISOString(),
        })}\n`, { encoding: 'utf8', mode: 0o600 });
        return;
      }

      const file = path.join(process.cwd(), 'runtime', 'otp-messages.log');
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.appendFile(file, `${JSON.stringify({
        channel: message.channel,
        recordedAt: new Date().toISOString(),
      })}\n`, 'utf8');
      return;
    }
  },
};
