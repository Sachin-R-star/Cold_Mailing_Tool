import fs from 'node:fs/promises';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { config } from '../../config.js';
import { listStartups } from '../startups/startups.service.js';

export interface SendTestEmailParams {
  testRecipientEmail: string;
  intendedFounderName: string;
  intendedStartupName: string;
  intendedFounderEmail: string;
  subject: string;
  body: string;
}

export interface SendTestEmailResult {
  deliveryMode: 'custom_smtp' | 'ethereal_smtp' | 'local_outbox';
  previewUrl?: string;
  messageId: string;
}

const KNOWN_FOUNDER_DOMAINS = new Set(
  listStartups().map((s) => s.domain.toLowerCase()),
);

/**
 * Sends a test email ONLY to the user's own test address.
 * Never emails real founders during assignment mode.
 */
export async function sendSafeTestEmail(
  params: SendTestEmailParams,
): Promise<SendTestEmailResult> {
  const recipient = params.testRecipientEmail.trim();
  if (!isValidEmail(recipient)) {
    throw new Error('Please enter a valid test email address to receive your test send.');
  }

  if (config.assignmentSafeMode) {
    const recipientDomain = recipient.split('@')[1]?.toLowerCase() ?? '';
    if (
      recipient.toLowerCase() === params.intendedFounderEmail.toLowerCase() ||
      KNOWN_FOUNDER_DOMAINS.has(recipientDomain)
    ) {
      throw new Error(
        `Blocked by Assignment Safe Mode: "${recipient}" belongs to a startup founder domain. Enter your own personal test email address instead.`,
      );
    }
  }

  const testSubject = `[TEST SEND -> ${params.intendedFounderName} @ ${params.intendedStartupName}] ${params.subject}`;
  const testBody = [
    `--- ASSIGNMENT SAFE MODE TEST PREVIEW ---`,
    `Intended Recipient: ${params.intendedFounderName} <${params.intendedFounderEmail}> (${params.intendedStartupName})`,
    `Delivered safely to your test inbox: ${recipient}`,
    `------------------------------------------`,
    '',
    params.body,
  ].join('\n');

  // 1. Optional custom SMTP from user's local .env
  if (config.smtp.host && config.smtp.user && config.smtp.pass) {
    const transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });

    const info = await transporter.sendMail({
      from: config.smtp.user,
      to: recipient,
      subject: testSubject,
      text: testBody,
    });

    return {
      deliveryMode: 'custom_smtp',
      messageId: info.messageId,
    };
  }

  // 2. Zero-config free Ethereal Email test inbox (returns viewable preview URL)
  try {
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    const info = await transporter.sendMail({
      from: `"Proofr Outreach Test" <${testAccount.user}>`,
      to: recipient,
      subject: testSubject,
      text: testBody,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
    return {
      deliveryMode: 'ethereal_smtp',
      previewUrl,
      messageId: info.messageId,
    };
  } catch {
    // 3. Offline-resilient local outbox fallback
    const messageId = `local-${Date.now()}`;
    await appendLocalOutbox({
      messageId,
      to: recipient,
      subject: testSubject,
      body: testBody,
      sentAt: new Date().toISOString(),
    });

    return {
      deliveryMode: 'local_outbox',
      messageId,
    };
  }
}

async function appendLocalOutbox(entry: Record<string, string>): Promise<void> {
  await fs.mkdir(config.runtimeDataDir, { recursive: true });
  const outboxPath = path.join(config.runtimeDataDir, 'outbox-log.jsonl');
  await fs.appendFile(outboxPath, `${JSON.stringify(entry)}\n`, 'utf8');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
