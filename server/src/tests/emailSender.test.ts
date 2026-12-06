import assert from 'node:assert/strict';
import test from 'node:test';
import { sendSafeTestEmail } from '../modules/outreach/emailSender.js';

test('sendSafeTestEmail blocks sending to real startup founder domains in safe mode', async () => {
  await assert.rejects(
    () =>
      sendSafeTestEmail({
        testRecipientEmail: 'pratyush@sarvam.ai',
        intendedFounderName: 'Pratyush Kumar',
        intendedStartupName: 'Sarvam AI',
        intendedFounderEmail: 'pratyush@sarvam.ai',
        subject: 'Hello',
        body: 'Test body',
      }),
    /Blocked by Assignment Safe Mode/,
  );
});
