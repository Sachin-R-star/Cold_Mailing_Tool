import dns from 'node:dns/promises';
import type { EmailVerificationResult } from '@proofr/shared';
import { generateEmailCandidates } from './emailPatterns.js';

/**
 * Verifies whether a startup domain is actively configured to receive email
 * using free, standard DNS lookups (MX, SPF, DMARC) — zero external API keys needed.
 */
export async function verifyFounderEmailDomain(
  founderName: string,
  domain: string,
  preferredPattern?: string,
): Promise<EmailVerificationResult> {
  const candidates = generateEmailCandidates(founderName, domain);
  const recommendedAddress = preferredPattern || candidates[0]?.address || `hello@${domain}`;

  let mxRecords: string[] = [];
  let hasSpf = false;
  let hasDmarc = false;

  try {
    const mx = await withTimeout(dns.resolveMx(domain), 2500);
    mxRecords = mx
      .slice()
      .sort((a, b) => a.priority - b.priority)
      .map((r) => r.exchange.toLowerCase());
  } catch {
    mxRecords = [];
  }

  try {
    const txtRecords = await withTimeout(dns.resolveTxt(domain), 2000);
    hasSpf = txtRecords.some((chunks) => chunks.join('').toLowerCase().includes('v=spf1'));
  } catch {
    hasSpf = false;
  }

  try {
    const dmarcRecords = await withTimeout(dns.resolveTxt(`_dmarc.${domain}`), 2000);
    hasDmarc = dmarcRecords.some((chunks) => chunks.join('').toLowerCase().includes('v=dmarc1'));
  } catch {
    hasDmarc = false;
  }

  const mxFound = mxRecords.length > 0;
  const mailProvider = detectMailProvider(mxRecords);

  const verificationSummary = mxFound
    ? `Active MX verified (${mailProvider}). ${hasSpf ? 'SPF present.' : 'No SPF TXT found.'} ${hasDmarc ? 'DMARC enforced.' : 'No DMARC TXT found.'} Safe to verify pattern via SMTP RCPT / bounce check in production.`
    : `No MX records resolved right now (offline environment or DNS timeout). Pattern generated from ${domain} naming rules.`;

  return {
    domain,
    mxFound,
    mxRecords,
    mailProvider,
    hasSpf,
    hasDmarc,
    recommendedAddress,
    candidates,
    verificationSummary,
    checkedAt: new Date().toISOString(),
  };
}

function detectMailProvider(mxRecords: string[]): string {
  const joined = mxRecords.join(' ');
  if (!joined) return 'Unresolved / Offline';
  if (joined.includes('google') || joined.includes('aspmx.l.google')) return 'Google Workspace';
  if (joined.includes('outlook') || joined.includes('protection.outlook')) return 'Microsoft 365';
  if (joined.includes('zoho')) return 'Zoho Mail';
  if (joined.includes('protonmail')) return 'Proton Mail';
  if (joined.includes('mimecast') || joined.includes('pphosted')) return 'Enterprise Gateway';
  return mxRecords[0] ?? 'Custom SMTP';
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_resolve, reject) => {
      setTimeout(() => reject(new Error('DNS lookup timed out')), ms);
    }),
  ]);
}
