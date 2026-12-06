import dotenv from 'dotenv';
import os from 'node:os';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const isVercel = Boolean(process.env.VERCEL);

export const config = {
  isVercel,
  port: Number(process.env.PORT ?? 4000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  /**
   * Safety guard required by assignment rules:
   * blocks dispatching live emails to real founder addresses.
   */
  assignmentSafeMode: process.env.ASSIGNMENT_SAFE_MODE !== 'false',
  defaultTestRecipient: process.env.TEST_RECIPIENT_EMAIL ?? '',
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
  },
  ai: {
    groqApiKey: process.env.GROQ_API_KEY?.trim() ?? '',
    grokApiKey: process.env.GROK_API_KEY?.trim() ?? '',
    groqModel: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
    grokModel: process.env.GROK_MODEL?.trim() || 'grok-2-latest',
    timeoutMs: Number(process.env.AI_TIMEOUT_MS ?? 8000),
  },
  // Vercel serverless filesystem is read-only outside os.tmpdir() (/tmp)
  runtimeDataDir: isVercel
    ? path.join(os.tmpdir(), 'proofr-runtime')
    : path.resolve(process.cwd(), 'server/runtime-data'),
};
