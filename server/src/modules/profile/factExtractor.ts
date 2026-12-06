import type { ExtractedFacts, StartupSector } from '@proofr/shared';

/**
 * Known institutions, companies, skills, cities, and sector keywords used for
 * zero-API-key deterministic extraction. Easy to extend by adding entries here.
 */
const EDUCATION_PATTERNS: Array<{ pattern: RegExp; canonical: string }> = [
  { pattern: /\bIIT\s*Bombay\b|\bIITB\b/i, canonical: 'IIT Bombay' },
  { pattern: /\bIIT\s*Delhi\b|\bIITD\b/i, canonical: 'IIT Delhi' },
  { pattern: /\bIIT\s*Madras\b|\bIITM\b/i, canonical: 'IIT Madras' },
  { pattern: /\bIIT\s*Kanpur\b|\bIITK\b/i, canonical: 'IIT Kanpur' },
  { pattern: /\bIIT\s*Kharagpur\b|\bIITKGP\b/i, canonical: 'IIT Kharagpur' },
  { pattern: /\bIIT\s*Roorkee\b|\bIITR\b/i, canonical: 'IIT Roorkee' },
  { pattern: /\bIIT\s*Guwahati\b|\bIITG\b/i, canonical: 'IIT Guwahati' },
  { pattern: /\bIIT\s*BHU\b|\bIIT[\s-]*Varanasi\b/i, canonical: 'IIT BHU' },
  { pattern: /\bBITS\s*Pilani\b|\bBITS\s*Goa\b|\bBITS\s*Hyderabad\b/i, canonical: 'BITS Pilani' },
  { pattern: /\bIIIT\s*Hyderabad\b|\bIIITH\b/i, canonical: 'IIIT Hyderabad' },
  { pattern: /\bIIIT\s*Bangalore\b|\bIIITB\b/i, canonical: 'IIIT Bangalore' },
  { pattern: /\bNIT\s*Trichy\b|\bNIT\s*Surathkal\b|\bNIT\s*Warangal\b|\bNIT\b/i, canonical: 'NIT' },
  { pattern: /\bPES\s*University\b|\bPESIT\b/i, canonical: 'PES University' },
  { pattern: /\bVIT\b|\bVellore\s*Institute\s*of\s*Technology\b/i, canonical: 'VIT' },
  { pattern: /\bSASTRA\b/i, canonical: 'SASTRA University' },
  { pattern: /\bVJTI\b/i, canonical: 'VJTI Mumbai' },
  { pattern: /\bDTU\b|\bDelhi\s*Technological\s*University\b/i, canonical: 'DTU' },
  { pattern: /\bNSUT\b|\bNSIT\b/i, canonical: 'NSUT' },
  { pattern: /\bSRM\b|\bManipal\b|\bMIT\s*Manipal\b/i, canonical: 'Manipal / SRM' },
  { pattern: /\bIIM\s*(Ahmedabad|Bangalore|Calcutta|Lucknow|Kozhikode|Indore)\b/i, canonical: 'IIM' },
  { pattern: /\bStanford(\s*University)?\b/i, canonical: 'Stanford University' },
  { pattern: /\bETH\s*Zurich\b/i, canonical: 'ETH Zurich' },
  { pattern: /\bColumbia\s*University\b/i, canonical: 'Columbia University' },
];

const COMPANY_LIST = [
  'Google',
  'Microsoft',
  'Microsoft Research',
  'Amazon',
  'Flipkart',
  'Razorpay',
  'Zerodha',
  'Groww',
  'Postman',
  'Freshworks',
  'Zoho',
  'Zomato',
  'Swiggy',
  'CRED',
  'Meesho',
  'PhonePe',
  'Sarvam AI',
  'BrowserStack',
  'Hasura',
  'Airbnb',
  'Uber',
  'Atlassian',
  'Goldman Sachs',
  'JPMorgan',
  'McKinsey',
  'BCG',
];

const SKILL_KEYWORDS = [
  'TypeScript',
  'JavaScript',
  'Python',
  'Go',
  'Rust',
  'Java',
  'C++',
  'React',
  'Next.js',
  'Node.js',
  'GraphQL',
  'PostgreSQL',
  'MongoDB',
  'Redis',
  'Docker',
  'Kubernetes',
  'AWS',
  'GCP',
  'PyTorch',
  'LLMs',
  'AI Agents',
  'Agentic Workflows',
  'LLMOps',
  'NLP',
  'Speech AI',
  'Computer Vision',
  'Distributed Systems',
  'Microservices',
  'APIs',
  'Open Source',
  'Developer Tools',
  'Product Design',
  'Product Management',
  'Full-Stack',
  'Growth',
  'Data Analytics',
  'Data Science',
  'Security Compliance',
  'Embedded Systems',
  'IoT',
  'Payments',
  'UPI',
];

const INTEREST_KEYWORDS: Array<{ keyword: RegExp; label: string }> = [
  { keyword: /\b(ai\s*agents?|agentic|llm|generative\s*ai|genai)\b/i, label: 'AI & Agents' },
  { keyword: /\b(developer\s*tools?|devtools|sdk|api|open[\s-]source|cli)\b/i, label: 'Developer Tools' },
  { keyword: /\b(fintech|payments?|upi|wealth|banking|credit)\b/i, label: 'Fintech' },
  { keyword: /\b(saas|b2b|workflow\s*automation|crm|compliance)\b/i, label: 'SaaS' },
  { keyword: /\b(health|clinical|medical|wearables?|wellness)\b/i, label: 'HealthTech' },
  { keyword: /\b(consumer|quick\s*commerce|d2c|social|creator)\b/i, label: 'Consumer' },
  { keyword: /\b(space|satellite|aerospace|rocket|deeptech|robotics)\b/i, label: 'SpaceTech & DeepTech' },
  { keyword: /\b(ev|electric\s*vehicle|climate|battery|energy)\b/i, label: 'EV & Climate' },
];

const CITY_PATTERNS: Array<{ pattern: RegExp; canonical: string }> = [
  { pattern: /\b(bengaluru|bangalore|blr)\b/i, canonical: 'Bengaluru' },
  { pattern: /\bmumbai\b/i, canonical: 'Mumbai' },
  { pattern: /\b(delhi|ncr|gurugram|gurgaon|noida)\b/i, canonical: 'Delhi NCR' },
  { pattern: /\bchennai\b/i, canonical: 'Chennai' },
  { pattern: /\bhyderabad\b/i, canonical: 'Hyderabad' },
  { pattern: /\bpune\b/i, canonical: 'Pune' },
];

export interface FactExtractionInput {
  rawCvText: string;
  quickPitch?: string;
  preferredSectors?: StartupSector[];
  preferredCities?: string[];
}

/**
 * Extracts structured, deduplicated user facts from CV text and form answers.
 * Zero external API calls — fast, deterministic, and 100% transparent.
 */
export function extractFactsFromInput(input: FactExtractionInput): ExtractedFacts {
  const combinedText = [input.rawCvText, input.quickPitch ?? ''].join('\n');

  const education = matchPatternList(combinedText, EDUCATION_PATTERNS);

  // Also grab generic degree keywords if no named college matched
  if (education.length === 0) {
    const degreeMatch = combinedText.match(/\b(B\.?Tech|M\.?Tech|B\.?E\.?|MBA|B\.?Sc|M\.?Sc|BCA|MCA|PhD)\b/i);
    if (degreeMatch) {
      education.push(degreeMatch[1]);
    }
  }

  const pastCompanies = matchKeywordList(combinedText, COMPANY_LIST);
  const skills = matchKeywordList(combinedText, SKILL_KEYWORDS);

  const detectedInterests = matchPatternList(combinedText, INTEREST_KEYWORDS.map((item) => ({
    pattern: item.keyword,
    canonical: item.label,
  })));
  const interests = dedupeStrings([
    ...(input.preferredSectors ?? []),
    ...detectedInterests,
  ]);

  const detectedCities = matchPatternList(combinedText, CITY_PATTERNS);
  const cities = dedupeStrings([
    ...(input.preferredCities ?? []),
    ...detectedCities,
  ]);

  return {
    education,
    pastCompanies,
    skills,
    interests,
    cities,
  };
}

function matchPatternList(
  text: string,
  patterns: Array<{ pattern: RegExp; canonical: string }>,
): string[] {
  const found: string[] = [];
  for (const { pattern, canonical } of patterns) {
    if (pattern.test(text)) {
      found.push(canonical);
    }
  }
  return dedupeStrings(found);
}

function matchKeywordList(text: string, keywords: string[]): string[] {
  const found: string[] = [];
  for (const kw of keywords) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i');
    if (regex.test(text)) {
      found.push(kw);
    }
  }
  return dedupeStrings(found);
}

export function dedupeStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}
