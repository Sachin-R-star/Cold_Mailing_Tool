import type {
  CompanySizeBand,
  EstablishedYearBand,
  StartupFounderRecord,
  StartupSector,
  StartupStage,
} from '@proofr/shared';
import { generateJsonCompletion, isAiConfigured } from '../ai/llmClient.js';
import { listStartups, registerDiscoveredStartups } from './startups.service.js';

const VALID_SECTORS: StartupSector[] = [
  'AI & Agents',
  'Developer Tools',
  'Fintech',
  'SaaS',
  'HealthTech',
  'Consumer',
  'SpaceTech & DeepTech',
  'EV & Climate',
];

const VALID_STAGES: StartupStage[] = ['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Growth'];
const VALID_SIZES: CompanySizeBand[] = ['1-10', '11-50', '51-200', '201-500', '500+'];

interface RawDiscoveredStartup {
  founderName?: unknown;
  role?: unknown;
  startupName?: unknown;
  domain?: unknown;
  city?: unknown;
  sector?: unknown;
  stage?: unknown;
  companySize?: unknown;
  establishedYear?: unknown;
  oneLiner?: unknown;
  whyWorkHere?: unknown;
  founderBio?: unknown;
  education?: unknown;
  pastCompanies?: unknown;
  skillsAndFocus?: unknown;
}

interface DiscoveryResponse {
  startups?: unknown;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 28);
}

function cleanDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0] ?? '';
}

function sanitizeArray(raw: unknown, max = 6): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim())
    .filter((v) => v.length >= 2 && v.length <= 50)
    .slice(0, max);
}

function inferFirstEmail(founderName: string, domain: string): string {
  const first = founderName
    .trim()
    .toLowerCase()
    .split(/\s+/)[0]
    ?.replace(/[^a-z]/g, '');
  return `${first || 'founder'}@${domain}`;
}

export async function discoverStartupsWithGroq(params: {
  query?: string;
  sector?: string;
  stage?: string;
  city?: string;
  companySize?: string;
  establishedYearBand?: EstablishedYearBand;
  existingDomains?: string[];
}): Promise<{ startups: StartupFounderRecord[]; source: 'groq' | 'local'; message: string }> {
  if (!isAiConfigured()) {
    return {
      startups: [],
      source: 'local',
      message:
        'GROQ_API_KEY is not configured on the server. Add it in .env or Vercel Environment Variables to discover additional startups.',
    };
  }

  const existingSet = new Set([
    ...listStartups().map((s) => s.domain.toLowerCase()),
    ...(params.existingDomains ?? []).map((d) => d.toLowerCase()),
  ]);

  const filterSummary = [
    params.query ? `Focus/query: "${params.query}"` : 'Focus: High-craft Indian startups across AI, DevTools, SaaS, Fintech, DeepTech, Consumer',
    params.sector && params.sector !== 'All' ? `Sector: ${params.sector}` : null,
    params.stage && params.stage !== 'All' ? `Stage: ${params.stage}` : null,
    params.city && params.city !== 'All' ? `City: ${params.city}` : null,
    params.companySize && params.companySize !== 'All' ? `Company size: ${params.companySize}` : null,
    params.establishedYearBand && params.establishedYearBand !== 'All'
      ? `Established year band: ${params.establishedYearBand}`
      : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const aiResult = await generateJsonCompletion<DiscoveryResponse>({
    temperature: 0.25,
    maxTokens: 2200,
    systemPrompt: [
      'You are an Indian startup ecosystem researcher.',
      'Return real, well-known or notable Indian startups and their real co-founders/CEOs.',
      'Never invent fake companies or fake domains.',
      'Return valid JSON: { "startups": [ { founderName, role, startupName, domain, city, sector, stage, companySize, establishedYear, oneLiner, whyWorkHere, founderBio, education, pastCompanies, skillsAndFocus } ] }.',
      `Allowed sectors: ${VALID_SECTORS.join(', ')}.`,
      `Allowed stages: ${VALID_STAGES.join(', ')}.`,
      `Allowed companySize: ${VALID_SIZES.join(', ')}.`,
      'establishedYear must be a 4-digit integer (e.g. 2023).',
      'Provide 8 to 10 distinct Indian startups NOT in the excluded domains list.',
    ].join(' '),
    userPrompt: `Find 8-10 Indian startups & founders matching: ${filterSummary}.\nExclude these already-listed domains: ${Array.from(existingSet).slice(0, 40).join(', ')}.`,
  });

  if (!aiResult || !Array.isArray(aiResult.startups)) {
    return {
      startups: [],
      source: 'local',
      message: 'Groq AI discovery timed out or returned no results. Try a simpler query.',
    };
  }

  const parsed: StartupFounderRecord[] = [];
  for (const item of aiResult.startups as RawDiscoveredStartup[]) {
    const founderName = typeof item.founderName === 'string' ? item.founderName.trim() : '';
    const startupName = typeof item.startupName === 'string' ? item.startupName.trim() : '';
    const domain = typeof item.domain === 'string' ? cleanDomain(item.domain) : '';
    if (!founderName || !startupName || !domain || !domain.includes('.') || existingSet.has(domain)) {
      continue;
    }

    const sector = VALID_SECTORS.includes(item.sector as StartupSector)
      ? (item.sector as StartupSector)
      : 'SaaS';
    const stage = VALID_STAGES.includes(item.stage as StartupStage)
      ? (item.stage as StartupStage)
      : 'Seed';
    const companySize = VALID_SIZES.includes(item.companySize as CompanySizeBand)
      ? (item.companySize as CompanySizeBand)
      : '11-50';
    const rawYear = Number(item.establishedYear);
    const establishedYear =
      Number.isFinite(rawYear) && rawYear >= 2000 && rawYear <= 2026 ? Math.round(rawYear) : 2022;

    const firstWord = slugify(founderName.split(/\s+/)[0] ?? 'founder');
    const id = `ai-${slugify(startupName)}-${firstWord}`;
    existingSet.add(domain);

    parsed.push({
      id,
      founderName,
      role: typeof item.role === 'string' && item.role.trim() ? item.role.trim() : 'Co-Founder',
      startupName,
      domain,
      city: typeof item.city === 'string' && item.city.trim() ? item.city.trim() : 'Bengaluru',
      sector,
      stage,
      companySize,
      establishedYear,
      sourceType: 'ai_discovered',
      oneLiner:
        typeof item.oneLiner === 'string' && item.oneLiner.trim()
          ? item.oneLiner.trim()
          : `${startupName} builds ${sector} products in India.`,
      whyWorkHere:
        typeof item.whyWorkHere === 'string' && item.whyWorkHere.trim()
          ? item.whyWorkHere.trim()
          : `High-ownership ${stage} team (${companySize} employees, est. ${establishedYear}).`,
      sourceNote: 'Discovered via Groq AI ecosystem search (inferred corporate pattern)',
      founderBio:
        typeof item.founderBio === 'string' && item.founderBio.trim()
          ? item.founderBio.trim()
          : `${founderName} leads ${startupName}.`,
      education: sanitizeArray(item.education, 3),
      pastCompanies: sanitizeArray(item.pastCompanies, 4),
      skillsAndFocus: sanitizeArray(item.skillsAndFocus, 6),
      inferredEmailPattern: inferFirstEmail(founderName, domain),
      publicLinks: {
        website: `https://${domain}`,
      },
    });
  }

  if (parsed.length > 0) {
    registerDiscoveredStartups(parsed);
  }

  return {
    startups: parsed,
    source: 'groq',
    message:
      parsed.length > 0
        ? `Discovered ${parsed.length} additional founders via Groq AI.`
        : 'No new unique startups returned for this query. Try broadening filters.',
  };
}
