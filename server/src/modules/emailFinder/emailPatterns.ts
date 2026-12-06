import type { EmailCandidatePattern } from '@proofr/shared';

/**
 * Generates standard corporate email permutations for a founder + domain.
 * Ordered by real-world prevalence at Indian early/growth-stage startups
 * (where `first@domain.com` is the dominant pattern on Google Workspace).
 */
export function generateEmailCandidates(
  founderName: string,
  domain: string,
): EmailCandidatePattern[] {
  const cleanDomain = domain.replace(/^https?:\/\//i, '').replace(/^www\./i, '').trim().toLowerCase();
  const tokens = founderName
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const first = tokens[0] ?? 'founder';
  const last = tokens.length > 1 ? tokens[tokens.length - 1] : '';
  const firstInitial = first[0] ?? 'f';

  const candidates: EmailCandidatePattern[] = [
    {
      address: `${first}@${cleanDomain}`,
      patternName: 'first@domain (most common at startups)',
      confidence: 'High',
    },
  ];

  if (last) {
    candidates.push(
      {
        address: `${first}.${last}@${cleanDomain}`,
        patternName: 'first.last@domain',
        confidence: 'Medium',
      },
      {
        address: `${firstInitial}${last}@${cleanDomain}`,
        patternName: 'flast@domain',
        confidence: 'Medium',
      },
      {
        address: `${first}${last[0]}@${cleanDomain}`,
        patternName: 'firstl@domain',
        confidence: 'Low',
      },
    );
  }

  return candidates;
}
