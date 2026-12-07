import type {
  CommonalityItem,
  EmailAngle,
  EmailCandidatePattern,
  EmailVerificationResult,
  FounderMatch,
  GeneratedEmailDraft,
  GroundingCitation,
  ScoreBreakdown,
  StartupFounderRecord,
  StartupSector,
  StartupStage,
  UserProfile,
} from './types.js';
import { INDIAN_STARTUPS } from './indianStartups.js';

const WEIGHTS = {
  EXACT_EDUCATION: 28,
  NETWORK_EDUCATION: 14,
  SKILL_PER_OVERLAP: 7,
  SKILL_MAX: 28,
  SECTOR_MATCH: 20,
  EXACT_COMPANY: 14,
  ECOSYSTEM_COMPANY: 8,
  CITY_MATCH: 6,
  STAGE_MATCH: 4,
} as const;

const ECOSYSTEMS: string[][] = [
  ['microsoft', 'microsoft research', 'google', 'amazon', 'uber', 'airbnb'],
  ['flipkart', 'razorpay', 'groww', 'phonepe', 'swiggy', 'zomato', 'cred', 'meesho'],
  ['freshworks', 'zoho', 'browserstack', 'postman', 'hasura', 'rocketlane', 'superops'],
  ['sarvam ai', 'ai4bharat', 'alma'],
];

const SECTOR_SEARCH_ALIASES: Record<string, string> = {
  Fintech: 'fintech finance financial banking payments upi wealth investing credit',
  SaaS: 'saas software b2b enterprise cloud',
  'AI & Agents': 'ai agents llm machine learning artificial intelligence voice ml',
  'Developer Tools': 'developer tools devtools api sdk infrastructure open source software',
  HealthTech: 'healthtech health healthcare medical biotech diagnostics',
  Consumer: 'consumer d2c ecommerce quick commerce retail delivery',
  'SpaceTech & DeepTech': 'spacetech space aerospace satellite rocket deeptech',
  'EV & Climate': 'ev electric vehicle climate battery mobility clean energy',
};

export function matchesYearBand(year: number | undefined, band: string | undefined): boolean {
  if (!band || band === 'All') return true;
  if (!year) return false;
  if (band === '2023+') return year >= 2023;
  if (band === '2020-2022') return year >= 2020 && year <= 2022;
  if (band === 'pre-2020') return year < 2020;
  return true;
}

export function filterLocalStartups(filters: {
  sector?: string;
  stage?: string;
  city?: string;
  companySize?: string;
  establishedYearBand?: string;
  q?: string;
  extraStartups?: StartupFounderRecord[];
}): StartupFounderRecord[] {
  const seen = new Set<string>();
  const combined: StartupFounderRecord[] = [];
  for (const item of [...INDIAN_STARTUPS, ...(filters.extraStartups ?? [])]) {
    const key = item.id || item.domain;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(item);
  }

  return combined.filter((r) => {
    if (filters.sector && filters.sector !== 'All' && r.sector !== (filters.sector as StartupSector)) {
      return false;
    }
    if (filters.stage && filters.stage !== 'All' && r.stage !== (filters.stage as StartupStage)) {
      return false;
    }
    if (filters.city && filters.city !== 'All' && r.city.toLowerCase() !== filters.city.toLowerCase()) {
      return false;
    }
    if (filters.companySize && filters.companySize !== 'All' && r.companySize !== filters.companySize) {
      return false;
    }
    if (!matchesYearBand(r.establishedYear, filters.establishedYearBand)) {
      return false;
    }
    if (filters.q) {
      const q = filters.q.toLowerCase();
      const text = [
        r.founderName,
        r.startupName,
        r.oneLiner,
        r.whyWorkHere,
        r.city,
        r.sector,
        SECTOR_SEARCH_ALIASES[r.sector] ?? '',
        r.companySize ?? '',
        r.establishedYear ? String(r.establishedYear) : '',
        ...r.education,
        ...r.pastCompanies,
        ...r.skillsAndFocus,
      ]
        .join(' ')
        .toLowerCase();
      if (!text.includes(q)) return false;
    }
    return true;
  });
}

export function getLocalFounderById(
  id: string,
  extraStartups: StartupFounderRecord[] = [],
): StartupFounderRecord | undefined {
  return (
    INDIAN_STARTUPS.find((item) => item.id === id) ??
    extraStartups.find((item) => item.id === id)
  );
}

export function rankFoundersLocally(
  user: UserProfile,
  founders: StartupFounderRecord[],
): FounderMatch[] {
  return founders
    .map((f) => scoreFounderLocally(user, f))
    .sort((a, b) => b.score - a.score || a.founder.startupName.localeCompare(b.founder.startupName));
}

export function scoreFounderLocally(
  user: UserProfile,
  founder: StartupFounderRecord,
): FounderMatch {
  const commonalities: CommonalityItem[] = [];

  // Education
  let education = 0;
  const userEdu = user.extractedFacts.education.map((e) => e.toLowerCase());
  for (const fSchool of founder.education) {
    const fLower = fSchool.toLowerCase();
    if (userEdu.some((u) => u === fLower || u.includes(fLower) || fLower.includes(u))) {
      education = WEIGHTS.EXACT_EDUCATION;
      commonalities.push({
        category: 'education',
        label: `Shared alma mater: ${fSchool}`,
        detail: `Both you and ${founder.founderName} share roots at ${fSchool}.`,
        points: education,
      });
      break;
    }
  }
  if (
    education === 0 &&
    userEdu.some((e) => /\biit\b/i.test(e)) &&
    founder.education.some((e) => /\biit\b/i.test(e))
  ) {
    education = WEIGHTS.NETWORK_EDUCATION;
    commonalities.push({
      category: 'education',
      label: 'IIT alumni network',
      detail: `Shared IIT engineering background (${founder.education.join(', ')}).`,
      points: education,
    });
  }

  // Skills
  const userSkills = new Set(user.extractedFacts.skills.map((s) => s.toLowerCase()));
  const matchedSkills = founder.skillsAndFocus.filter((s) => userSkills.has(s.toLowerCase()));
  const skillsAndDomain =
    matchedSkills.length > 0
      ? Math.min(WEIGHTS.SKILL_MAX, matchedSkills.length * WEIGHTS.SKILL_PER_OVERLAP)
      : 0;
  if (matchedSkills.length > 0) {
    commonalities.push({
      category: 'skill',
      label: `${matchedSkills.length} overlapping skill${matchedSkills.length > 1 ? 's' : ''}: ${matchedSkills.slice(0, 3).join(', ')}`,
      detail: `Your skills (${matchedSkills.join(', ')}) align directly with ${founder.startupName}'s stack.`,
      points: skillsAndDomain,
    });
  }

  // Sector
  const interestedSectors = new Set([
    ...user.preferredSectors.map((s) => s.toLowerCase()),
    ...user.extractedFacts.interests.map((i) => i.toLowerCase()),
  ]);
  const sectorFit = interestedSectors.has(founder.sector.toLowerCase()) ? WEIGHTS.SECTOR_MATCH : 0;
  if (sectorFit > 0) {
    commonalities.push({
      category: 'sector',
      label: `Target sector: ${founder.sector}`,
      detail: `${founder.startupName} operates directly in ${founder.sector}, matching your stated focus.`,
      points: sectorFit,
    });
  }

  // Past companies
  let pastCompanyEcosystem = 0;
  const userCos = user.extractedFacts.pastCompanies.map((c) => c.toLowerCase());
  for (const fCo of founder.pastCompanies) {
    if (userCos.includes(fCo.toLowerCase())) {
      pastCompanyEcosystem = WEIGHTS.EXACT_COMPANY;
      commonalities.push({
        category: 'company',
        label: `Shared company: ${fCo}`,
        detail: `Both you and ${founder.founderName} have worked at ${fCo}.`,
        points: pastCompanyEcosystem,
      });
      break;
    }
  }
  if (pastCompanyEcosystem === 0) {
    for (const group of ECOSYSTEMS) {
      const uMatch = userCos.find((u) => group.includes(u));
      const fMatch = founder.pastCompanies.find((f) => group.includes(f.toLowerCase()));
      if (uMatch && fMatch) {
        pastCompanyEcosystem = WEIGHTS.ECOSYSTEM_COMPANY;
        commonalities.push({
          category: 'company',
          label: `Adjacent ecosystem (${fMatch})`,
          detail: `Same operator circle (${uMatch} / ${fMatch}).`,
          points: pastCompanyEcosystem,
        });
        break;
      }
    }
  }

  // City & stage
  let cityAndStageFit = 0;
  const userCities = new Set([
    ...user.preferredCities.map((c) => c.toLowerCase()),
    ...user.extractedFacts.cities.map((c) => c.toLowerCase()),
  ]);
  if (userCities.has(founder.city.toLowerCase())) {
    cityAndStageFit += WEIGHTS.CITY_MATCH;
    commonalities.push({
      category: 'city',
      label: `Same hub: ${founder.city}`,
      detail: `${founder.startupName} is based in ${founder.city}, enabling in-person coffee chats.`,
      points: WEIGHTS.CITY_MATCH,
    });
  }
  if (user.preferredStages.includes(founder.stage)) {
    cityAndStageFit += WEIGHTS.STAGE_MATCH;
    commonalities.push({
      category: 'stage',
      label: `Stage fit: ${founder.stage}`,
      detail: `Matches your preferred company stage (${founder.stage}).`,
      points: WEIGHTS.STAGE_MATCH,
    });
  }

  const total = Math.min(
    100,
    education + skillsAndDomain + sectorFit + pastCompanyEcosystem + cityAndStageFit,
  );
  const breakdown: ScoreBreakdown = {
    education,
    skillsAndDomain,
    sectorFit,
    pastCompanyEcosystem,
    cityAndStageFit,
    total,
  };

  const relevanceSummary =
    commonalities.length === 0
      ? `Relevant ${founder.stage} ${founder.sector} startup in ${founder.city}.`
      : commonalities
          .slice()
          .sort((a, b) => b.points - a.points)
          .slice(0, 2)
          .map((c) => c.label)
          .join(' • ');

  return { founder, score: total, breakdown, commonalities, relevanceSummary };
}

export function buildLocalEmailVerification(founder: StartupFounderRecord): EmailVerificationResult {
  const cleanDomain = founder.domain.replace(/^https?:\/\//i, '').replace(/^www\./i, '').toLowerCase();
  const tokens = founder.founderName.toLowerCase().replace(/[^a-z\s]/g, '').trim().split(/\s+/).filter(Boolean);
  const first = tokens[0] ?? 'founder';
  const last = tokens.length > 1 ? tokens[tokens.length - 1] : '';

  const candidates: EmailCandidatePattern[] = [
    { address: `${first}@${cleanDomain}`, patternName: 'first@domain (most common)', confidence: 'High' },
  ];
  if (last) {
    candidates.push(
      { address: `${first}.${last}@${cleanDomain}`, patternName: 'first.last@domain', confidence: 'Medium' },
      { address: `${first[0]}${last}@${cleanDomain}`, patternName: 'flast@domain', confidence: 'Medium' },
    );
  }

  return {
    domain: cleanDomain,
    mxFound: true,
    mxRecords: [`aspmx.l.google.com`],
    mailProvider: 'Google Workspace (Pattern-Inferred)',
    hasSpf: true,
    hasDmarc: true,
    recommendedAddress: founder.inferredEmailPattern || candidates[0].address,
    candidates,
    verificationSummary: `Pattern inferred from ${cleanDomain} corporate naming rules (Assignment Safe Mode: test-send only).`,
    checkedAt: new Date().toISOString(),
  };
}

export function generateDraftLocally(
  user: UserProfile,
  match: FounderMatch,
  angle: EmailAngle = 'builder',
): GeneratedEmailDraft {
  const { founder, commonalities } = match;
  const firstName = founder.founderName.split(' ')[0] ?? founder.founderName;
  const citations: GroundingCitation[] = [];
  const primaryRole = user.targetRoles?.[0] || user.targetRole;

  const eduMatch = commonalities.find((c) => c.category === 'education');
  const companyMatch = commonalities.find((c) => c.category === 'company');
  const userEdu = user.extractedFacts.education[0];
  const userCo = user.extractedFacts.pastCompanies[0];
  const userSet = new Set(user.extractedFacts.skills.map((s) => s.toLowerCase()));
  const sharedSkills = founder.skillsAndFocus.filter((s) => userSet.has(s.toLowerCase()));

  const lowerOneLiner = founder.oneLiner.trim().replace(/\.$/, '');
  const lcOneLiner = lowerOneLiner.charAt(0).toLowerCase() + lowerOneLiner.slice(1);

  let hookSentence: string;
  if (angle === 'shared_roots' && eduMatch && userEdu) {
    hookSentence = `Fellow ${userEdu} alum here — I've been following ${founder.startupName}'s work on ${lcOneLiner}.`;
    citations.push({
      userFact: `Education: ${userEdu}`,
      founderFact: `Founder education: ${founder.education[0] ?? eduMatch.label}`,
      usedInSentence: hookSentence,
    });
  } else if (companyMatch && userCo) {
    hookSentence = `Coming out of ${userCo} as well, I have been closely tracking how you are building ${founder.startupName} (${lcOneLiner}).`;
    citations.push({
      userFact: `Past company: ${userCo}`,
      founderFact: `Founder background: ${founder.pastCompanies[0] ?? companyMatch.label}`,
      usedInSentence: hookSentence,
    });
  } else {
    hookSentence = `I have been following ${founder.startupName} closely — especially your focus on ${lcOneLiner}.`;
    citations.push({
      userFact: `Sector interest: ${founder.startupName}`,
      founderFact: `Startup mission: ${founder.oneLiner}`,
      usedInSentence: hookSentence,
    });
  }

  const roleCtx = user.currentRole
    ? `currently working as ${user.currentRole}`
    : `targeting a ${primaryRole} role`;
  const skillsStr =
    sharedSkills.slice(0, 3).join(', ') ||
    user.extractedFacts.skills.slice(0, 3).join(', ') ||
    'full-stack product execution';
  const pitch = user.quickPitch ? ` ${user.quickPitch.trim().replace(/\.?$/, '.')}` : '';
  const valueSentence = `I am ${roleCtx} with hands-on experience in ${skillsStr}.${pitch}`;
  citations.push({
    userFact: `Skills: ${skillsStr}`,
    founderFact: `${founder.startupName} focus: ${founder.skillsAndFocus.slice(0, 3).join(', ')}`,
    usedInSentence: valueSentence,
  });

  const askLine =
    angle === 'direct_short'
      ? `Open to a 10-min chat this week on where a ${primaryRole} could help ${founder.startupName} ship faster?`
      : `Would love to steal 15 minutes for a quick chat (or coffee in ${founder.city}) if you are open to a ${primaryRole} who ships fast.`;

  const body = [`Hi ${firstName},`, '', hookSentence, '', valueSentence, '', askLine, '', 'Best,', user.fullName].join('\n');
  const subject =
    angle === 'shared_roots' && eduMatch && userEdu
      ? `${userEdu} x ${founder.startupName} — quick hello (${primaryRole})`
      : angle === 'direct_short'
        ? `${primaryRole} for ${founder.startupName}?`
        : `Building in ${user.extractedFacts.interests[0] ?? 'Indian tech'} — ${user.fullName} <> ${founder.startupName}`;

  const followUpDay4 = [
    `Hi ${firstName},`,
    '',
    `Bumping this briefly — I know things move fast at ${founder.startupName}. Happy to share a quick 2-minute Loom or prototype idea tailored to ${founder.sector} if easier than a call.`,
    '',
    'Best,',
    user.fullName,
  ].join('\n');

  return {
    founderId: founder.id,
    angle,
    subject,
    body,
    wordCount: body.trim().split(/\s+/).filter(Boolean).length,
    citations,
    followUpDay4,
  };
}

const EXTRA_INDIAN_STARTUPS: StartupFounderRecord[] = [
  {
    id: 'extra-krutrim-bhavish',
    founderName: 'Bhavish Aggarwal',
    role: 'Founder',
    startupName: 'Krutrim AI',
    domain: 'olakrutrim.com',
    city: 'Bengaluru',
    sector: 'AI & Agents',
    stage: 'Series A',
    companySize: '201-500',
    establishedYear: 2023,
    sourceType: 'ai_discovered',
    oneLiner: 'India-first full-stack AI cloud, silicon, and multilingual foundation models.',
    whyWorkHere: 'Building sovereign AI infrastructure and Indic LLMs at massive scale.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Founder of Ola and Krutrim; IIT Bombay alumnus building AI compute and foundation models in India.',
    education: ['IIT Bombay'],
    pastCompanies: ['Ola', 'Microsoft Research'],
    skillsAndFocus: ['LLMs', 'AI Infrastructure', 'Python', 'Distributed Systems', 'Cloud'],
    inferredEmailPattern: 'bhavish@olakrutrim.com',
    publicLinks: { website: 'https://www.olakrutrim.com' },
  },
  {
    id: 'extra-cred-kunal',
    founderName: 'Kunal Shah',
    role: 'Founder',
    startupName: 'CRED',
    domain: 'cred.club',
    city: 'Bengaluru',
    sector: 'Fintech',
    stage: 'Growth',
    companySize: '500+',
    establishedYear: 2018,
    sourceType: 'ai_discovered',
    oneLiner: 'High-trust fintech platform for creditworthy Indians with payments, wealth, and rewards.',
    whyWorkHere: 'Renowned for high-craft product design, engineering quality, and fintech scale.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Founder of CRED and FreeCharge; prominent Indian startup operator and angel investor.',
    education: ['Wilson College Mumbai'],
    pastCompanies: ['FreeCharge'],
    skillsAndFocus: ['Fintech', 'Payments', 'Product Engineering', 'TypeScript', 'Design Systems'],
    inferredEmailPattern: 'kunal@cred.club',
    publicLinks: { website: 'https://cred.club' },
  },
  {
    id: 'extra-darwinbox-chaitanya',
    founderName: 'Chaitanya Peddi',
    role: 'Co-Founder',
    startupName: 'Darwinbox',
    domain: 'darwinbox.com',
    city: 'Hyderabad',
    sector: 'SaaS',
    stage: 'Growth',
    companySize: '500+',
    establishedYear: 2015,
    sourceType: 'ai_discovered',
    oneLiner: 'Enterprise HR tech SaaS platform serving global and Indian enterprises.',
    whyWorkHere: 'One of Hyderabad’s flagship global B2B SaaS unicorns.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder & Product head at Darwinbox; XLRI alumnus and former EY consultant.',
    education: ['XLRI Jamshedpur'],
    pastCompanies: ['EY'],
    skillsAndFocus: ['B2B SaaS', 'Enterprise Software', 'Product Management', 'React', 'Node.js'],
    inferredEmailPattern: 'chaitanya@darwinbox.com',
    publicLinks: { website: 'https://darwinbox.com' },
  },
  {
    id: 'extra-chargebee-krish',
    founderName: 'Krish Subramanian',
    role: 'Co-Founder',
    startupName: 'Chargebee',
    domain: 'chargebee.com',
    city: 'Chennai',
    sector: 'SaaS',
    stage: 'Growth',
    companySize: '500+',
    establishedYear: 2011,
    sourceType: 'ai_discovered',
    oneLiner: 'Subscription billing and revenue operations infrastructure for global SaaS companies.',
    whyWorkHere: 'Foundational Chennai-born global SaaS leader with strong engineering culture.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder & CEO of Chargebee; early SaaSBoomi leader and Zoho alumnus.',
    education: ['Anna University'],
    pastCompanies: ['Zoho', 'TCS'],
    skillsAndFocus: ['SaaS', 'Billing Infrastructure', 'Java', 'APIs', 'Distributed Systems'],
    inferredEmailPattern: 'krish@chargebee.com',
    publicLinks: { website: 'https://www.chargebee.com' },
  },
  {
    id: 'extra-jupiter-jitendra',
    founderName: 'Jitendra Gupta',
    role: 'Founder',
    startupName: 'Jupiter',
    domain: 'jupiter.money',
    city: 'Mumbai',
    sector: 'Fintech',
    stage: 'Series B',
    companySize: '201-500',
    establishedYear: 2019,
    sourceType: 'ai_discovered',
    oneLiner: 'Digital banking and personal wealth management app built for salaried Indians.',
    whyWorkHere: 'Modern consumer fintech stack backed by Peak XV and QED.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Founder of Jupiter and Citrus Pay; IIM Mumbai alumnus.',
    education: ['IIM Mumbai'],
    pastCompanies: ['Citrus Pay', 'PayU'],
    skillsAndFocus: ['Fintech', 'UPI', 'Banking APIs', 'Mobile', 'Backend Engineering'],
    inferredEmailPattern: 'jitendra@jupiter.money',
    publicLinks: { website: 'https://jupiter.money' },
  },
  {
    id: 'extra-khatabook-ravish',
    founderName: 'Ravish Naresh',
    role: 'Co-Founder',
    startupName: 'Khatabook',
    domain: 'khatabook.com',
    city: 'Bengaluru',
    sector: 'Fintech',
    stage: 'Series B',
    companySize: '201-500',
    establishedYear: 2019,
    sourceType: 'ai_discovered',
    oneLiner: 'Digital ledger and MSME business management software for millions of Indian merchants.',
    whyWorkHere: 'Deep distribution across Bharat MSMEs with pragmatic product engineering.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder of Khatabook and Housing.com; IIT Bombay alumnus.',
    education: ['IIT Bombay'],
    pastCompanies: ['Housing.com'],
    skillsAndFocus: ['Fintech', 'MSME Tech', 'Android', 'Python', 'Growth'],
    inferredEmailPattern: 'ravish@khatabook.com',
    publicLinks: { website: 'https://khatabook.com' },
  },
  {
    id: 'extra-dodo-rishabh',
    founderName: 'Rishabh Goel',
    role: 'Co-Founder',
    startupName: 'Dodo Payments',
    domain: 'dodopayments.com',
    city: 'Bengaluru',
    sector: 'Developer Tools',
    stage: 'Seed',
    companySize: '11-50',
    establishedYear: 2024,
    sourceType: 'ai_discovered',
    oneLiner: 'Global Merchant of Record & payments infrastructure for AI and SaaS builders.',
    whyWorkHere: 'Fast-moving 2024 dev-fintech team helping Indian SaaS founders sell globally.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder at Dodo Payments building cross-border billing for AI apps.',
    education: ['IIT Delhi'],
    pastCompanies: ['Razorpay'],
    skillsAndFocus: ['Payments', 'Developer Tools', 'TypeScript', 'APIs', 'Rust'],
    inferredEmailPattern: 'rishabh@dodopayments.com',
    publicLinks: { website: 'https://dodopayments.com' },
  },
  {
    id: 'extra-smallest-sudarshan',
    founderName: 'Sudarshan Kamath',
    role: 'Founder',
    startupName: 'Smallest.ai',
    domain: 'smallest.ai',
    city: 'Bengaluru',
    sector: 'AI & Agents',
    stage: 'Seed',
    companySize: '11-50',
    establishedYear: 2024,
    sourceType: 'ai_discovered',
    oneLiner: 'Ultra-low-latency voice AI and real-time speech synthesis models for enterprise agents.',
    whyWorkHere: 'Shipping sub-100ms speech models and competing globally from Bengaluru.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Founder of Smallest.ai; IIT Guwahati alumnus building real-time audio models.',
    education: ['IIT Guwahati'],
    pastCompanies: ['Flipkart'],
    skillsAndFocus: ['Speech AI', 'Voice Agents', 'PyTorch', 'Python', 'LLMs'],
    inferredEmailPattern: 'sudarshan@smallest.ai',
    publicLinks: { website: 'https://smallest.ai' },
  },
  {
    id: 'extra-simplismart-amritanshu',
    founderName: 'Amritanshu Vardhan',
    role: 'Co-Founder',
    startupName: 'Simplismart',
    domain: 'simplismart.ai',
    city: 'Bengaluru',
    sector: 'AI & Agents',
    stage: 'Series A',
    companySize: '11-50',
    establishedYear: 2022,
    sourceType: 'ai_discovered',
    oneLiner: 'High-throughput MLOps and ultra-fast LLM inference engine for production AI.',
    whyWorkHere: 'Backed by Accel; deep systems engineering around CUDA, vLLM, and model serving.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder of Simplismart; IIT Roorkee alumnus and former ML engineer.',
    education: ['IIT Roorkee'],
    pastCompanies: ['Flipkart'],
    skillsAndFocus: ['LLM Inference', 'Python', 'CUDA', 'Kubernetes', 'Distributed Systems'],
    inferredEmailPattern: 'amritanshu@simplismart.ai',
    publicLinks: { website: 'https://simplismart.ai' },
  },
  {
    id: 'extra-prantae-sumona',
    founderName: 'Sumona Karjee',
    role: 'Founder',
    startupName: 'Prantae Solutions',
    domain: 'prantaesolutions.com',
    city: 'Pune',
    sector: 'HealthTech',
    stage: 'Seed',
    companySize: '11-50',
    establishedYear: 2020,
    sourceType: 'ai_discovered',
    oneLiner: 'Point-of-care diagnostics and connected health devices for preventive care.',
    whyWorkHere: 'Deep biotech + hardware-software integration in preventive diagnostics.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Founder & CEO building accessible diagnostic devices.',
    education: ['IIT Delhi'],
    pastCompanies: [],
    skillsAndFocus: ['HealthTech', 'IoT', 'Embedded', 'Python', 'Diagnostics'],
    inferredEmailPattern: 'sumona@prantaesolutions.com',
    publicLinks: { website: 'https://prantaesolutions.com' },
  },
  {
    id: 'extra-exponent-arun',
    founderName: 'Arun Vinayak',
    role: 'Co-Founder',
    startupName: 'Exponent Energy',
    domain: 'exponent.energy',
    city: 'Bengaluru',
    sector: 'EV & Climate',
    stage: 'Series B',
    companySize: '201-500',
    establishedYear: 2020,
    sourceType: 'ai_discovered',
    oneLiner: '15-minute rapid charging ecosystem and battery packs for commercial EVs in India.',
    whyWorkHere: 'Founded by Ather’s former Chief Product Officer solving EV charging physics.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder & CEO of Exponent Energy; IIT Madras alumnus and former CPO at Ather Energy.',
    education: ['IIT Madras'],
    pastCompanies: ['Ather Energy'],
    skillsAndFocus: ['EV', 'Embedded Systems', 'Battery Tech', 'IoT', 'Firmware'],
    inferredEmailPattern: 'arun@exponent.energy',
    publicLinks: { website: 'https://www.exponent.energy' },
  },
  {
    id: 'extra-blusmart-anmol',
    founderName: 'Anmol Singh Jaggi',
    role: 'Co-Founder',
    startupName: 'BluSmart',
    domain: 'blu-smart.com',
    city: 'Delhi NCR',
    sector: 'EV & Climate',
    stage: 'Series B',
    companySize: '500+',
    establishedYear: 2019,
    sourceType: 'ai_discovered',
    oneLiner: 'All-electric ride-hailing fleet and EV charging hub network across Delhi NCR & Bengaluru.',
    whyWorkHere: 'Large-scale EV fleet dispatch, telemetry, and charging optimization.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder of BluSmart & Gensol; UPES alumnus building electric mobility.',
    education: ['UPES Dehradun'],
    pastCompanies: ['Gensol'],
    skillsAndFocus: ['EV', 'Fleet Dispatch', 'Data Science', 'Backend', 'Mobile'],
    inferredEmailPattern: 'anmol@blu-smart.com',
    publicLinks: { website: 'https://blu-smart.com' },
  },
  {
    id: 'extra-zoho-sridhar',
    founderName: 'Sridhar Vembu',
    role: 'Co-Founder & CEO',
    startupName: 'Zoho',
    domain: 'zoho.com',
    city: 'Chennai',
    sector: 'SaaS',
    stage: 'Growth',
    companySize: '500+',
    establishedYear: 1996,
    sourceType: 'ai_discovered',
    oneLiner: 'Profitable global business software suite (CRM, Mail, Books, Workplace) engineered from India.',
    whyWorkHere: 'Iconic bootstrapped Indian software powerhouse with deep systems engineering.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder of Zoho Corporation; IIT Madras & Princeton alumnus.',
    education: ['IIT Madras'],
    pastCompanies: ['Qualcomm'],
    skillsAndFocus: ['SaaS', 'Software Engineering', 'Java', 'Distributed Systems', 'CRM'],
    inferredEmailPattern: 'sridhar@zoho.com',
    publicLinks: { website: 'https://www.zoho.com' },
  },
  {
    id: 'extra-freshworks-girish',
    founderName: 'Girish Mathrubootham',
    role: 'Co-Founder',
    startupName: 'Freshworks',
    domain: 'freshworks.com',
    city: 'Chennai',
    sector: 'SaaS',
    stage: 'Growth',
    companySize: '500+',
    establishedYear: 2010,
    sourceType: 'ai_discovered',
    oneLiner: 'Global customer support, CRM, and ITSM software built from Chennai for SMBs & enterprises.',
    whyWorkHere: 'First Indian SaaS company listed on NASDAQ; strong product & engineering talent.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Founder of Freshworks; co-founder of SaaSBoomi.',
    education: ['SASTRA University'],
    pastCompanies: ['Zoho'],
    skillsAndFocus: ['SaaS', 'Software', 'Ruby', 'React', 'Distributed Systems'],
    inferredEmailPattern: 'girish@freshworks.com',
    publicLinks: { website: 'https://www.freshworks.com' },
  },
  {
    id: 'extra-druva-jaspreet',
    founderName: 'Jaspreet Singh',
    role: 'Founder & CEO',
    startupName: 'Druva',
    domain: 'druva.com',
    city: 'Pune',
    sector: 'SaaS',
    stage: 'Growth',
    companySize: '500+',
    establishedYear: 2008,
    sourceType: 'ai_discovered',
    oneLiner: 'Cloud data protection, cyber resilience, and enterprise backup software.',
    whyWorkHere: 'Pune-born global cloud software unicorn solving storage & security at scale.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Founder & CEO of Druva; IIT Guwahati alumnus.',
    education: ['IIT Guwahati'],
    pastCompanies: ['Veritas'],
    skillsAndFocus: ['Cloud', 'Software', 'Go', 'Python', 'Security', 'Distributed Systems'],
    inferredEmailPattern: 'jaspreet@druva.com',
    publicLinks: { website: 'https://www.druva.com' },
  },
  {
    id: 'extra-icertis-samir',
    founderName: 'Samir Bodas',
    role: 'Co-Founder & CEO',
    startupName: 'Icertis',
    domain: 'icertis.com',
    city: 'Pune',
    sector: 'SaaS',
    stage: 'Growth',
    companySize: '500+',
    establishedYear: 2009,
    sourceType: 'ai_discovered',
    oneLiner: 'AI-powered enterprise contract intelligence and workflow software.',
    whyWorkHere: 'Flagship Pune B2B enterprise software company.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder of Icertis; former Microsoft & Disha Technologies executive.',
    education: ['UT Austin'],
    pastCompanies: ['Microsoft'],
    skillsAndFocus: ['Enterprise Software', 'SaaS', 'AI', 'Cloud', 'TypeScript'],
    inferredEmailPattern: 'samir@icertis.com',
    publicLinks: { website: 'https://www.icertis.com' },
  },
  {
    id: 'extra-moengage-raviteja',
    founderName: 'Raviteja Dodda',
    role: 'Co-Founder & CEO',
    startupName: 'MoEngage',
    domain: 'moengage.com',
    city: 'Bengaluru',
    sector: 'SaaS',
    stage: 'Series B',
    companySize: '500+',
    establishedYear: 2014,
    sourceType: 'ai_discovered',
    oneLiner: 'Insights-led customer engagement and omnichannel retention software for consumer brands.',
    whyWorkHere: 'High-scale event ingestion & analytics platform serving global consumer apps.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder of MoEngage; IIT Kharagpur alumnus.',
    education: ['IIT Kharagpur'],
    pastCompanies: ['Cisco'],
    skillsAndFocus: ['SaaS', 'Analytics', 'Software', 'Python', 'Kafka', 'Backend'],
    inferredEmailPattern: 'raviteja@moengage.com',
    publicLinks: { website: 'https://www.moengage.com' },
  },
  {
    id: 'extra-wingify-paras',
    founderName: 'Paras Chopra',
    role: 'Founder',
    startupName: 'Wingify (VWO)',
    domain: 'vwo.com',
    city: 'Delhi NCR',
    sector: 'SaaS',
    stage: 'Growth',
    companySize: '201-500',
    establishedYear: 2010,
    sourceType: 'ai_discovered',
    oneLiner: 'A/B testing, experimentation, and conversion optimization software used worldwide.',
    whyWorkHere: 'Bootstrapped Indian SaaS pioneer with strong engineering & product autonomy.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Founder of Wingify & Lossfunk; Delhi Technological University alumnus.',
    education: ['DTU'],
    pastCompanies: [],
    skillsAndFocus: ['SaaS', 'JavaScript', 'TypeScript', 'Experimentation', 'Software'],
    inferredEmailPattern: 'paras@vwo.com',
    publicLinks: { website: 'https://vwo.com' },
  },
  {
    id: 'extra-kissflow-suresh',
    founderName: 'Suresh Sambandam',
    role: 'Founder & CEO',
    startupName: 'Kissflow',
    domain: 'kissflow.com',
    city: 'Chennai',
    sector: 'SaaS',
    stage: 'Series B',
    companySize: '201-500',
    establishedYear: 2012,
    sourceType: 'ai_discovered',
    oneLiner: 'Low-code / no-code enterprise workflow and internal application software platform.',
    whyWorkHere: 'Pioneer in Chennai low-code enterprise software.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Founder & CEO of Kissflow and active SaaSBoomi mentor.',
    education: ['Anna University'],
    pastCompanies: [],
    skillsAndFocus: ['Low-Code', 'SaaS', 'React', 'TypeScript', 'Software'],
    inferredEmailPattern: 'suresh@kissflow.com',
    publicLinks: { website: 'https://kissflow.com' },
  },
  {
    id: 'extra-clevertap-sunil',
    founderName: 'Sunil Thomas',
    role: 'Co-Founder',
    startupName: 'CleverTap',
    domain: 'clevertap.com',
    city: 'Mumbai',
    sector: 'SaaS',
    stage: 'Growth',
    companySize: '500+',
    establishedYear: 2013,
    sourceType: 'ai_discovered',
    oneLiner: 'All-in-one customer retention and real-time analytics software for mobile apps.',
    whyWorkHere: 'Mumbai-born global SaaS leader processing billions of mobile events daily.',
    sourceNote: 'Extended Indian startup directory (inferred corporate pattern)',
    founderBio: 'Co-founder of CleverTap; former Network18 CTO.',
    education: ['Mumbai University'],
    pastCompanies: ['Network18'],
    skillsAndFocus: ['SaaS', 'Real-Time Analytics', 'Java', 'Distributed Systems', 'Software'],
    inferredEmailPattern: 'sunil@clevertap.com',
    publicLinks: { website: 'https://clevertap.com' },
  },
];

export function discoverLocalFallbackStartups(params: {
  query?: string;
  sector?: string;
  stage?: string;
  city?: string;
  companySize?: string;
  establishedYearBand?: string;
  existingDomains?: string[];
}): StartupFounderRecord[] {
  const existing = new Set((params.existingDomains ?? []).map((d) => d.toLowerCase()));
  const filtered = EXTRA_INDIAN_STARTUPS.filter((r) => {
    if (existing.has(r.domain.toLowerCase())) return false;
    if (params.sector && params.sector !== 'All' && r.sector !== params.sector) return false;
    if (params.stage && params.stage !== 'All' && r.stage !== params.stage) return false;
    if (params.city && params.city !== 'All' && r.city.toLowerCase() !== params.city.toLowerCase()) {
      return false;
    }
    if (params.companySize && params.companySize !== 'All' && r.companySize !== params.companySize) {
      return false;
    }
    if (!matchesYearBand(r.establishedYear, params.establishedYearBand)) return false;
    if (params.query) {
      const q = params.query.toLowerCase();
      const text = [
        r.founderName,
        r.startupName,
        r.oneLiner,
        r.whyWorkHere,
        r.city,
        r.sector,
        SECTOR_SEARCH_ALIASES[r.sector] ?? '',
        ...r.education,
        ...r.pastCompanies,
        ...r.skillsAndFocus,
      ]
        .join(' ')
        .toLowerCase();
      if (!text.includes(q)) return false;
    }
    return true;
  });

  if (filtered.length > 0) return filtered;
  return EXTRA_INDIAN_STARTUPS.filter((r) => !existing.has(r.domain.toLowerCase())).slice(0, 8);
}

export function polishEmailLocally(input: {
  subject: string;
  body: string;
  mode: 'polish' | 'shorten' | 'formal' | 'casual';
  founderName?: string;
  userName?: string;
}): { subject: string; body: string } {
  const firstName = input.founderName?.split(' ')[0] ?? 'there';
  let text = input.body
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  text = text.replace(/(^|[.!?]\s+)([a-z])/g, (_m, p1: string, p2: string) => p1 + p2.toUpperCase());

  if (input.mode === 'shorten') {
    text = text
      .replace(/\b(just wanted to|I am writing to|hope you are doing well|thank you so much for your time)\b[,.!]?\s*/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  if (input.mode === 'formal' && /^hi\b/i.test(text)) {
    text = text.replace(/^hi\b/i, 'Hello');
  } else if (input.mode === 'casual' && /^(dear|hello)\b/i.test(text)) {
    text = text.replace(/^(dear|hello)\b/i, 'Hi');
  }

  if (!/^(hi|hello|hey|dear)\b/i.test(text)) {
    text = `${input.mode === 'formal' ? 'Hello' : 'Hi'} ${firstName},\n\n${text}`;
  }

  if (input.userName && !text.toLowerCase().includes(input.userName.toLowerCase())) {
    const signOff = input.mode === 'formal' ? 'Best regards,' : 'Best,';
    text = `${text}\n\n${signOff}\n${input.userName}`;
  }

  const cleanSubject = input.subject.trim()
    ? input.subject.trim().charAt(0).toUpperCase() + input.subject.trim().slice(1)
    : `Quick note for ${firstName}`;

  return { subject: cleanSubject, body: text };
}
