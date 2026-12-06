import type { ExtractedFacts, StartupSector } from '@proofr/shared';

type ResumeSection =
  | 'header'
  | 'summary'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'interests'
  | 'other';

const SECTION_HEADER_RULES: Array<{ section: ResumeSection; pattern: RegExp }> = [
  {
    section: 'education',
    pattern: /^(educations?|academic\s*background|academics|qualifications?|educational\s*background)\b/i,
  },
  {
    section: 'experience',
    pattern:
      /^(work\s*experiences?|professional\s*experiences?|experiences?|internships?|employment(\s*history)?|career\s*history)\b/i,
  },
  {
    section: 'projects',
    pattern: /^(projects?|personal\s*projects?|key\s*projects?|academic\s*projects?|selected\s*projects?)\b/i,
  },
  {
    section: 'skills',
    pattern:
      /^(technical\s*skills|skills|core\s*competencies|tech\s*stack|tools\s*(&|and)\s*technologies|technologies)\b/i,
  },
  { section: 'interests', pattern: /^(interests?|areas\s*of\s*interest|hobbies|domains?)\b/i },
  { section: 'summary', pattern: /^(summary|profile|about(\s*me)?|objective)\b/i },
  {
    section: 'other',
    pattern:
      /^(achievements?|awards?|certifications?|publications?|leadership|extracurricular|positions?\s*of\s*responsibility|hackathons?|coursework)\b/i,
  },
];

const CANONICAL_EDUCATION: Array<{ pattern: RegExp; canonical: string }> = [
  { pattern: /\bIIT\s*Bombay\b|\bIITB\b/i, canonical: 'IIT Bombay' },
  { pattern: /\bIIT\s*Delhi\b|\bIITD\b/i, canonical: 'IIT Delhi' },
  { pattern: /\bIIT\s*Madras\b|\bIITM\b/i, canonical: 'IIT Madras' },
  { pattern: /\bIIT\s*Kanpur\b|\bIITK\b/i, canonical: 'IIT Kanpur' },
  { pattern: /\bIIT\s*Kharagpur\b|\bIITKGP\b/i, canonical: 'IIT Kharagpur' },
  { pattern: /\bIIT\s*Roorkee\b|\bIITR\b/i, canonical: 'IIT Roorkee' },
  { pattern: /\bIIT\s*Guwahati\b|\bIITG\b/i, canonical: 'IIT Guwahati' },
  { pattern: /\bIIT\s*BHU\b|\bIIT[\s-]*Varanasi\b/i, canonical: 'IIT BHU' },
  {
    pattern:
      /\bIIT\s*(Hyderabad|Indore|Patna|Mandi|Ropar|Jodhpur|Bhubaneswar|Gandhinagar|Tirupati)\b/i,
    canonical: 'IIT',
  },
  { pattern: /\bBITS\s*Pilani\b|\bBITS\s*Goa\b|\bBITS\s*Hyderabad\b/i, canonical: 'BITS Pilani' },
  { pattern: /\bIIIT\s*Hyderabad\b|\bIIITH\b/i, canonical: 'IIIT Hyderabad' },
  { pattern: /\bIIIT\s*Bangalore\b|\bIIITB\b/i, canonical: 'IIIT Bangalore' },
  { pattern: /\bIIIT\s*Delhi\b|\bIIITD\b/i, canonical: 'IIIT Delhi' },
  { pattern: /\bIIIT\s*Allahabad\b|\bIIITA\b/i, canonical: 'IIIT Allahabad' },
  {
    pattern:
      /\bNIT\s*(Trichy|Tiruchirappalli|Surathkal|Warangal|Calicut|Rourkela|Allahabad|Jaipur|Kurukshetra|Silchar|Hamirpur|Durgapur|Bhopal)\b/i,
    canonical: 'NIT',
  },
  { pattern: /\bPES\s*University\b|\bPESIT\b/i, canonical: 'PES University' },
  { pattern: /\bVIT\b|\bVellore\s*Institute\s*of\s*Technology\b/i, canonical: 'VIT' },
  { pattern: /\bSASTRA(\s*University)?\b/i, canonical: 'SASTRA University' },
  { pattern: /\bVJTI\b/i, canonical: 'VJTI Mumbai' },
  { pattern: /\bDTU\b|\bDelhi\s*Technological\s*University\b/i, canonical: 'DTU' },
  { pattern: /\bNSUT\b|\bNSIT\b|\bNetaji\s*Subhas\b/i, canonical: 'NSUT' },
  { pattern: /\bCOEP\b|\bCollege\s*of\s*Engineering\s*Pune\b/i, canonical: 'COEP Pune' },
  { pattern: /\bRVCE\b|\bR\.?V\.?\s*College\s*of\s*Engineering\b/i, canonical: 'RVCE Bengaluru' },
  { pattern: /\bDAIICT\b/i, canonical: 'DAIICT' },
  { pattern: /\bThapar(\s*Institute)?\b/i, canonical: 'Thapar Institute' },
  { pattern: /\bSRM(\s*Institute|\s*University)?\b/i, canonical: 'SRM' },
  { pattern: /\bManipal(\s*Institute)?\b|\bMIT\s*Manipal\b/i, canonical: 'Manipal' },
  { pattern: /\bJadavpur\s*University\b/i, canonical: 'Jadavpur University' },
  { pattern: /\bAnna\s*University\b/i, canonical: 'Anna University' },
  { pattern: /\bDelhi\s*University\b|\bUniversity\s*of\s*Delhi\b/i, canonical: 'Delhi University' },
  { pattern: /\bIIM\s*(Ahmedabad|Bangalore|Calcutta|Lucknow|Kozhikode|Indore)\b/i, canonical: 'IIM' },
  { pattern: /\bStanford(\s*University)?\b/i, canonical: 'Stanford University' },
  { pattern: /\bETH\s*Zurich\b/i, canonical: 'ETH Zurich' },
  { pattern: /\bColumbia\s*University\b/i, canonical: 'Columbia University' },
];

const KNOWN_COMPANIES = [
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
  'Paytm',
  'Juspay',
  'Zeta',
  'Ola',
  'Nykaa',
  'Lenskart',
  'Delhivery',
  'Sarvam AI',
  'BrowserStack',
  'Hasura',
  'Airbnb',
  'Uber',
  'Atlassian',
  'Goldman Sachs',
  'JPMorgan',
  'Morgan Stanley',
  'McKinsey',
  'BCG',
  'TCS',
  'Infosys',
  'Wipro',
  'Accenture',
  'Cognizant',
  'Capgemini',
  'Deloitte',
];

const SKILL_KEYWORDS = [
  'TypeScript',
  'JavaScript',
  'Python',
  'Go',
  'Golang',
  'Rust',
  'Java',
  'C++',
  'C#',
  'Kotlin',
  'Swift',
  'SQL',
  'HTML',
  'CSS',
  'React',
  'React Native',
  'Next.js',
  'Vue.js',
  'Angular',
  'Node.js',
  'Express.js',
  'FastAPI',
  'Django',
  'Flask',
  'Spring Boot',
  'Flutter',
  'Tailwind CSS',
  'GraphQL',
  'REST APIs',
  'WebSockets',
  'PostgreSQL',
  'MySQL',
  'MongoDB',
  'Redis',
  'Supabase',
  'Firebase',
  'Prisma',
  'Docker',
  'Kubernetes',
  'AWS',
  'GCP',
  'Azure',
  'Linux',
  'Git',
  'CI/CD',
  'PyTorch',
  'TensorFlow',
  'Scikit-learn',
  'LangChain',
  'LLMs',
  'AI Agents',
  'Agentic Workflows',
  'LLMOps',
  'RAG',
  'NLP',
  'Speech AI',
  'Computer Vision',
  'Machine Learning',
  'Deep Learning',
  'Distributed Systems',
  'Microservices',
  'System Design',
  'APIs',
  'Open Source',
  'Developer Tools',
  'Product Design',
  'Figma',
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
  {
    keyword: /\b(ai\s*agents?|agentic|llm|generative\s*ai|genai|machine\s*learning)\b/i,
    label: 'AI & Agents',
  },
  {
    keyword: /\b(developer\s*tools?|devtools|sdk|open[\s-]source|cli)\b/i,
    label: 'Developer Tools',
  },
  { keyword: /\b(fintech|payments?|upi|wealth|banking|credit)\b/i, label: 'Fintech' },
  { keyword: /\b(saas|b2b|workflow\s*automation|crm|compliance)\b/i, label: 'SaaS' },
  { keyword: /\b(health\s*tech|clinical|medical|wearables?|wellness)\b/i, label: 'HealthTech' },
  { keyword: /\b(consumer|quick\s*commerce|d2c|social|creator)\b/i, label: 'Consumer' },
  {
    keyword: /\b(space\s*tech|satellite|aerospace|rocket|deeptech|robotics)\b/i,
    label: 'SpaceTech & DeepTech',
  },
  {
    keyword: /\b(ev|electric\s*vehicle|climate\s*tech|battery|clean\s*energy)\b/i,
    label: 'EV & Climate',
  },
];

const CITY_PATTERNS: Array<{ pattern: RegExp; canonical: string }> = [
  { pattern: /\b(bengaluru|bangalore|blr)\b/i, canonical: 'Bengaluru' },
  { pattern: /\bmumbai\b/i, canonical: 'Mumbai' },
  { pattern: /\b(delhi|new\s*delhi|ncr|gurugram|gurgaon|noida)\b/i, canonical: 'Delhi NCR' },
  { pattern: /\bchennai\b/i, canonical: 'Chennai' },
  { pattern: /\bhyderabad\b/i, canonical: 'Hyderabad' },
  { pattern: /\bpune\b/i, canonical: 'Pune' },
  { pattern: /\bkolkata\b/i, canonical: 'Kolkata' },
  { pattern: /\bahmedabad\b/i, canonical: 'Ahmedabad' },
];

const ROLE_WORD_PATTERN =
  /\b(intern|internship|engineer|developer|devloper|programmer|analyst|manager|lead|architect|designer|scientist|researcher|associate|consultant|founder|co-founder|cto|ceo|trainee|fellow|scholar|sde|swe)\b/i;

const ACTION_VERB_START =
  /^(built|developed|created|implemented|designed|led|worked|managed|architected|reduced|improved|automated|integrated|deployed|collaborated|engineered|maintained|optimized|launched|researched|analyzed|contributed|assisted|spearheaded|streamlined)\b/i;

const DEGREE_PREFIX_PATTERN =
  /^(?:b\.?tech|m\.?tech|b\.?e\.?|m\.?e\.?|mba|b\.?sc|m\.?sc|bca|mca|ph\.?d|bachelor(?:'s)?|master(?:'s)?)\b(?:\s+(?:in|of)\s+[a-z&\s]+)?[\s,|\-–—]*/i;

const DATE_RANGE_PATTERN =
  /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{2,4}|\d{1,2}\/\d{4}|(?:19|20)\d{2})\s*(?:[-–—to]+\s*(?:present|current|now|till\s*date|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{2,4}|\d{1,2}\/\d{4}|(?:19|20)\d{2}))?/gi;

export interface FactExtractionInput {
  rawCvText: string;
  quickPitch?: string;
  preferredSectors?: StartupSector[];
  preferredCities?: string[];
}

/**
 * Section-aware resume fact extractor.
 * Splits the resume into Education, Experience, Projects, Skills, and Interests so
 * project descriptions never pollute Past Companies and unlisted colleges/startups
 * are extracted cleanly without any external LLM API keys.
 */
export function extractFactsFromInput(input: FactExtractionInput): ExtractedFacts {
  const sections = splitResumeSections(input.rawCvText);
  const combinedAll = [input.rawCvText, input.quickPitch ?? ''].join('\n');

  const education = extractEducation(sections);
  const pastCompanies = extractPastCompanies(sections);
  const skills = extractSkills(sections, combinedAll);
  const interests = extractInterests(sections, combinedAll, input.preferredSectors);
  const cities = extractCities(sections, combinedAll, input.preferredCities);

  return {
    education,
    pastCompanies,
    skills,
    interests,
    cities,
  };
}

function normalizeSpacedHeader(line: string): string {
  // Collapse spaced-out uppercase headings like "E D U C A T I O N" -> "EDUCATION"
  const collapsed = line.replace(/(?:\b[A-Z]\s+){3,}[A-Z]\b/g, (m) => m.replace(/\s+/g, ''));
  return collapsed
    .replace(/^[^a-zA-Z0-9]+/, '')
    .replace(/[:\-–—|•*#]+$/g, '')
    .trim();
}

function splitResumeSections(rawText: string): Record<ResumeSection, string[]> {
  const buckets: Record<ResumeSection, string[]> = {
    header: [],
    summary: [],
    education: [],
    experience: [],
    projects: [],
    skills: [],
    interests: [],
    other: [],
  };

  let current: ResumeSection = 'header';
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const cleanedForHeader = normalizeSpacedHeader(line);
    if (cleanedForHeader.length <= 48) {
      const matchedHeader = SECTION_HEADER_RULES.find((r) => r.pattern.test(cleanedForHeader));
      if (matchedHeader) {
        current = matchedHeader.section;
        const colonIdx = line.indexOf(':');
        if (colonIdx > -1 && line.slice(colonIdx + 1).trim()) {
          buckets[current].push(line.slice(colonIdx + 1).trim());
        }
        continue;
      }
    }

    buckets[current].push(line);
  }

  return buckets;
}

function extractEducation(sections: Record<ResumeSection, string[]>): string[] {
  const eduLines =
    sections.education.length > 0 ? sections.education : sections.header.slice(0, 6);
  const eduText = eduLines.join('\n');

  const found: string[] = [];

  for (const { pattern, canonical } of CANONICAL_EDUCATION) {
    if (pattern.test(eduText)) {
      found.push(canonical);
    }
  }

  const institutionHint =
    /\b(university|institute\s+of\s+technology|college\s+of\s+engineering|institute|college|school\s+of|polytechnic|academy)\b/i;

  for (const line of eduLines) {
    if (/^[•\-*]/.test(line)) continue;
    if (!institutionHint.test(line)) continue;

    const segments = line.split(/[|•]/).map((s) => s.trim());
    for (const seg of segments) {
      if (!institutionHint.test(seg)) continue;

      // Strip leading degree prefix (e.g. "B.Tech in CSE, Delhi Technological University")
      // instead of wiping everything after the degree!
      let cleaned = cleanEntityName(seg)
        .replace(DEGREE_PREFIX_PATTERN, '')
        .replace(/,?\s*(cgpa|gpa|percentage|score|grade).*$/i, '')
        .replace(/,\s*(india|bengaluru|bangalore|mumbai|delhi|chennai|hyderabad|pune|vellore|greater\s*noida|noida)\b.*$/i, '')
        .trim();

      // If degree appeared *after* college ("Delhi Tech University, B.Tech CSE"), trim trailing degree
      cleaned = cleaned
        .replace(/,?\s*\b(b\.?tech|m\.?tech|b\.?e\.?|mba|b\.?sc|m\.?sc|bca|mca|ph\.?d)\b.*$/i, '')
        .trim();

      if (cleaned.length >= 4 && cleaned.length <= 75 && institutionHint.test(cleaned)) {
        const alreadyCovered = found.some(
          (f) =>
            cleaned.toLowerCase().includes(f.toLowerCase()) ||
            f.toLowerCase().includes(cleaned.toLowerCase()),
        );
        if (!alreadyCovered) {
          found.push(cleaned);
        }
      }
    }
  }

  if (found.length === 0) {
    const degreeMatch = eduText.match(
      /\b(B\.?Tech|M\.?Tech|B\.?E\.?|MBA|B\.?Sc|M\.?Sc|BCA|MCA|Ph\.?D)\b/i,
    );
    if (degreeMatch) {
      found.push(degreeMatch[1]);
    }
  }

  return dedupeStrings(found);
}

function extractPastCompanies(sections: Record<ResumeSection, string[]>): string[] {
  const expLines = sections.experience;
  if (expLines.length === 0) {
    const fallbackText = [...sections.header, ...sections.summary].join('\n');
    return matchKnownCompaniesSafely(fallbackText);
  }

  const found: string[] = [];
  // Exclude "Technologies / Skills Used : ..." lines and bullet lines from company matching
  // so "microsoft azure" never falsely extracts "Microsoft" as a past employer.
  const nonSkillHeaderLines = expLines.filter(
    (line) =>
      !/^(technologies|skills|tools|tech\s*stack)\b/i.test(line) &&
      !/^[•\-*]/.test(line) &&
      !ACTION_VERB_START.test(line),
  );
  found.push(...matchKnownCompaniesSafely(nonSkillHeaderLines.join('\n')));

  for (let i = 0; i < expLines.length; i++) {
    const rawLine = expLines[i];
    const line = rawLine.replace(/^[•\-*\s]+/, '').trim();
    if (
      !line ||
      line === '|' ||
      /^[a-z]/.test(line) || // wrapped continuation of a previous sentence (e.g. "systems, SQL")
      /^(technologies|skills|tools|tech\s*stack)\b/i.test(line) ||
      ACTION_VERB_START.test(line) ||
      line.endsWith('.')
    ) {
      continue;
    }

    // Explicit company+work-mode pattern: "Rishihood University Remote • Sonipat Haryana"
    if (/\b(on-site|onsite|remote|hybrid)\b/i.test(line)) {
      const companyBeforeMode = stripLocationSuffix(cleanEntityName(line));
      if (isPlausibleCompany(companyBeforeMode)) {
        found.push(companyBeforeMode);
        continue;
      }
    }

    const withoutDates = cleanEntityName(line);
    if (!withoutDates || ACTION_VERB_START.test(withoutDates)) continue;

    // Pattern A: "Role at Company" or "Role @ Company"
    const atMatch = withoutDates.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
    if (atMatch) {
      const candidate = stripLocationSuffix(atMatch[2]);
      if (isPlausibleCompany(candidate)) {
        found.push(candidate);
        continue;
      }
    }

    // Pattern B: Delimited "Left | Right" or "Left — Right" or "Left - Right"
    const parts = withoutDates
      .split(/\s*(?:\||—|–|\s-\s)\s*/)
      .map((p) => stripLocationSuffix(p))
      .filter(Boolean);

    if (parts.length >= 2) {
      const nonRoleParts = parts.filter((p) => !ROLE_WORD_PATTERN.test(p) && isPlausibleCompany(p));
      if (nonRoleParts.length > 0) {
        found.push(nonRoleParts[0]);
        continue;
      }
    }

    // Pattern C: Two-line header ("Line i: Role" followed by "Line i+1: Company" or vice versa)
    const rawNext = expLines[i + 1];
    const nextLine = rawNext ? rawNext.replace(/^[•\-*\s]+/, '').trim() : '';
    if (
      nextLine &&
      !/^[a-z]/.test(nextLine) &&
      !/^(technologies|skills|tools|tech\s*stack)\b/i.test(nextLine) &&
      !ACTION_VERB_START.test(nextLine) &&
      !nextLine.endsWith('.')
    ) {
      const nextClean = stripLocationSuffix(cleanEntityName(nextLine));
      if (
        ROLE_WORD_PATTERN.test(withoutDates) &&
        !ROLE_WORD_PATTERN.test(nextClean) &&
        isPlausibleCompany(nextClean)
      ) {
        found.push(nextClean);
        i++;
        continue;
      }
      if (
        !ROLE_WORD_PATTERN.test(withoutDates) &&
        ROLE_WORD_PATTERN.test(nextClean) &&
        isPlausibleCompany(withoutDates)
      ) {
        found.push(withoutDates);
        i++;
        continue;
      }
    }
  }

  return dedupeStrings(found);
}

function matchKnownCompaniesSafely(text: string): string[] {
  // Strip cloud product names like "Microsoft Azure" or "Google Cloud" before matching companies
  const sanitized = text
    .replace(/\bmicrosoft\s+azure\b/gi, 'azure')
    .replace(/\bgoogle\s+(cloud|analytics|maps|workspace)\b/gi, '$1')
    .replace(/\bamazon\s+(web\s+services|ec2|s3)\b/gi, '$1');
  return matchKnownList(sanitized, KNOWN_COMPANIES);
}

function extractSkills(sections: Record<ResumeSection, string[]>, fullText: string): string[] {
  const found: string[] = [];

  for (const line of sections.skills) {
    // Skip spoken languages lines like "Languages : English, Hindi"
    if (/^languages\s*:/i.test(line)) continue;

    const withoutPrefix = line
      .replace(/^[A-Za-z\s/&]+:\s*/, '')
      .replace(/^(proficient\s+in|experience\s+with|familiar\s+with|knowledge\s+of|strong\s+in)\s+/i, '');

    const tokens = withoutPrefix
      .split(/[,|•/]/)
      .map((t) => t.replace(/^[•\-*\s]+|\s+$/g, '').trim())
      .filter(
        (t) =>
          t.length >= 2 &&
          t.length <= 28 &&
          t.split(/\s+/).length <= 3 &&
          !/\d{4}/.test(t) &&
          !ACTION_VERB_START.test(t),
      );

    for (const token of tokens) {
      const canonical = SKILL_KEYWORDS.find((k) => k.toLowerCase() === token.toLowerCase());
      found.push(canonical ?? token);
    }
  }

  found.push(...matchKnownList(fullText, SKILL_KEYWORDS));
  return dedupeStrings(found);
}

function extractInterests(
  sections: Record<ResumeSection, string[]>,
  combinedAll: string,
  preferredSectors?: StartupSector[],
): string[] {
  const found: string[] = [...(preferredSectors ?? [])];

  for (const line of sections.interests) {
    const cleaned = line.replace(/^[•\-*\s]+/, '').trim();
    const parts = cleaned.split(/[,|•]/).map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      if (part.length >= 2 && part.length <= 32 && part.split(/\s+/).length <= 4) {
        found.push(part);
      }
    }
  }

  for (const { keyword, label } of INTEREST_KEYWORDS) {
    if (keyword.test(combinedAll)) {
      found.push(label);
    }
  }

  return dedupeStrings(found);
}

function extractCities(
  sections: Record<ResumeSection, string[]>,
  combinedAll: string,
  preferredCities?: string[],
): string[] {
  const found: string[] = [...(preferredCities ?? [])];
  const headerAndExp = [...sections.header, ...sections.experience, combinedAll].join('\n');

  for (const { pattern, canonical } of CITY_PATTERNS) {
    if (pattern.test(headerAndExp)) {
      found.push(canonical);
    }
  }

  return dedupeStrings(found);
}

function cleanEntityName(raw: string): string {
  return raw
    .replace(DATE_RANGE_PATTERN, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,|•\-–—]+|[\s,|•\-–—]+$/g, '')
    .trim();
}

function stripLocationSuffix(raw: string): string {
  return raw
    .replace(
      /,?\s*\b(india|usa|u\.s\.a\.|uk|bengaluru|bangalore|mumbai|delhi|new\s*delhi|gurugram|gurgaon|noida|sonipat|haryana|uttar\s*pradesh|lucknow|chennai|hyderabad|pune|kolkata|remote|hybrid|on-site|onsite)\b.*$/i,
      '',
    )
    .replace(/^[\s,|•\-–—]+|[\s,|•\-–—]+$/g, '')
    .trim();
}

function isPlausibleCompany(name: string): boolean {
  if (!name || name.length < 2 || name.length > 48) return false;
  if (!/^[A-Z0-9]/.test(name)) return false; // company names start uppercase/digit (rejects "systems, SQL")
  if (/[\/]/.test(name)) return false; // rejects "Systems / SQL"
  if (/,/.test(name) && !/,\s*(inc|llc|ltd|pvt|co|corp)\.?$/i.test(name)) return false;
  if (name.split(/\s+/).length > 5) return false;
  if (/^\d+$/.test(name)) return false;
  if (ACTION_VERB_START.test(name)) return false;
  if (ROLE_WORD_PATTERN.test(name) && name.split(/\s+/).length <= 3) return false;
  if (/^(present|current|remote|hybrid|full-time|part-time|internship)$/i.test(name)) return false;
  return true;
}

function matchKnownList(text: string, keywords: string[]): string[] {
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
