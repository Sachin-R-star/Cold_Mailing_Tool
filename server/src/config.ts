import dotenv from 'dotenv';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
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
  // Vercel serverless filesystem is read-only outside os.tmpdir() (/tmp)
  runtimeDataDir: isVercel
    ? path.join(os.tmpdir(), 'proofr-runtime')
    : path.resolve(__dirname, '../runtime-data'),
};
