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
        r.city,
        r.sector,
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
