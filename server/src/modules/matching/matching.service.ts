import type {
  CommonalityItem,
  FounderMatch,
  ScoreBreakdown,
  StartupFounderRecord,
  UserProfile,
} from '@proofr/shared';
import { COMPANY_ECOSYSTEMS, MATCHING_WEIGHTS } from './matching.config.js';

/**
 * Scores and ranks founders against a user's extracted background and preferences.
 * Pure function: produces deterministic scores + explicit human-readable reasons.
 */
export function rankFoundersForUser(
  user: UserProfile,
  founders: StartupFounderRecord[],
): FounderMatch[] {
  return founders
    .map((founder) => scoreFounder(user, founder))
    .sort((a, b) => b.score - a.score || a.founder.startupName.localeCompare(b.founder.startupName));
}

export function scoreFounder(user: UserProfile, founder: StartupFounderRecord): FounderMatch {
  const commonalities: CommonalityItem[] = [];

  const educationScore = evaluateEducation(user, founder, commonalities);
  const skillsScore = evaluateSkills(user, founder, commonalities);
  const sectorScore = evaluateSector(user, founder, commonalities);
  const companyScore = evaluateCompanies(user, founder, commonalities);
  const cityAndStageScore = evaluateCityAndStage(user, founder, commonalities);

  const rawTotal =
    educationScore + skillsScore + sectorScore + companyScore + cityAndStageScore;
  const total = Math.min(100, rawTotal);

  const breakdown: ScoreBreakdown = {
    education: educationScore,
    skillsAndDomain: skillsScore,
    sectorFit: sectorScore,
    pastCompanyEcosystem: companyScore,
    cityAndStageFit: cityAndStageScore,
    total,
  };

  return {
    founder,
    score: total,
    breakdown,
    commonalities,
    relevanceSummary: buildRelevanceSummary(founder, commonalities),
  };
}

function evaluateEducation(
  user: UserProfile,
  founder: StartupFounderRecord,
  commonalities: CommonalityItem[],
): number {
  const userEdu = user.extractedFacts.education.map((e) => e.toLowerCase());
  const founderEdu = founder.education;

  for (const fSchool of founderEdu) {
    const fLower = fSchool.toLowerCase();
    if (userEdu.some((u) => u === fLower || u.includes(fLower) || fLower.includes(u))) {
      commonalities.push({
        category: 'education',
        label: `Shared alma mater: ${fSchool}`,
        detail: `Both you and ${founder.founderName} share roots at ${fSchool}.`,
        points: MATCHING_WEIGHTS.EXACT_EDUCATION,
      });
      return MATCHING_WEIGHTS.EXACT_EDUCATION;
    }
  }

  const userHasIit = userEdu.some((e) => /\biit\b/i.test(e));
  const founderHasIit = founderEdu.some((e) => /\biit\b/i.test(e));
  if (userHasIit && founderHasIit) {
    commonalities.push({
      category: 'education',
      label: 'IIT alumni network',
      detail: `Shared IIT engineering background (${founderEdu.join(', ')}).`,
      points: MATCHING_WEIGHTS.NETWORK_EDUCATION,
    });
    return MATCHING_WEIGHTS.NETWORK_EDUCATION;
  }

  return 0;
}

function evaluateSkills(
  user: UserProfile,
  founder: StartupFounderRecord,
  commonalities: CommonalityItem[],
): number {
  const userSkills = new Set(user.extractedFacts.skills.map((s) => s.toLowerCase()));
  const matchedSkills = founder.skillsAndFocus.filter((skill) =>
    userSkills.has(skill.toLowerCase()),
  );

  if (matchedSkills.length === 0) return 0;

  const points = Math.min(
    MATCHING_WEIGHTS.SKILL_MAX,
    matchedSkills.length * MATCHING_WEIGHTS.SKILL_PER_OVERLAP,
  );

  commonalities.push({
    category: 'skill',
    label: `${matchedSkills.length} overlapping skill${matchedSkills.length > 1 ? 's' : ''}: ${matchedSkills.slice(0, 3).join(', ')}`,
    detail: `Your skills (${matchedSkills.join(', ')}) align directly with ${founder.startupName}'s stack and focus.`,
    points,
  });

  return points;
}

function evaluateSector(
  user: UserProfile,
  founder: StartupFounderRecord,
  commonalities: CommonalityItem[],
): number {
  const interestedSectors = new Set([
    ...user.preferredSectors.map((s) => s.toLowerCase()),
    ...user.extractedFacts.interests.map((i) => i.toLowerCase()),
  ]);

  if (!interestedSectors.has(founder.sector.toLowerCase())) return 0;

  commonalities.push({
    category: 'sector',
    label: `Target sector: ${founder.sector}`,
    detail: `${founder.startupName} operates directly in ${founder.sector}, matching your stated focus.`,
    points: MATCHING_WEIGHTS.SECTOR_MATCH,
  });

  return MATCHING_WEIGHTS.SECTOR_MATCH;
}

function evaluateCompanies(
  user: UserProfile,
  founder: StartupFounderRecord,
  commonalities: CommonalityItem[],
): number {
  const userCos = user.extractedFacts.pastCompanies.map((c) => c.toLowerCase());
  const founderCos = founder.pastCompanies;

  for (const fCo of founderCos) {
    if (userCos.includes(fCo.toLowerCase())) {
      commonalities.push({
        category: 'company',
        label: `Shared company: ${fCo}`,
        detail: `Both you and ${founder.founderName} have worked at ${fCo}.`,
        points: MATCHING_WEIGHTS.EXACT_COMPANY,
      });
      return MATCHING_WEIGHTS.EXACT_COMPANY;
    }
  }

  for (const group of COMPANY_ECOSYSTEMS) {
    const userMatch = userCos.find((u) => group.includes(u));
    const founderMatch = founderCos.find((f) => group.includes(f.toLowerCase()));
    if (userMatch && founderMatch) {
      commonalities.push({
        category: 'company',
        label: `Adjacent ecosystem (${founderMatch})`,
        detail: `You come from the same operator circle (${userMatch} / ${founderMatch}).`,
        points: MATCHING_WEIGHTS.ECOSYSTEM_COMPANY,
      });
      return MATCHING_WEIGHTS.ECOSYSTEM_COMPANY;
    }
  }

  return 0;
}

function evaluateCityAndStage(
  user: UserProfile,
  founder: StartupFounderRecord,
  commonalities: CommonalityItem[],
): number {
  let points = 0;

  const userCities = new Set([
    ...user.preferredCities.map((c) => c.toLowerCase()),
    ...user.extractedFacts.cities.map((c) => c.toLowerCase()),
  ]);

  if (userCities.has(founder.city.toLowerCase())) {
    points += MATCHING_WEIGHTS.CITY_MATCH;
    commonalities.push({
      category: 'city',
      label: `Same hub: ${founder.city}`,
      detail: `${founder.startupName} is based in ${founder.city}, enabling in-person coffee chats.`,
      points: MATCHING_WEIGHTS.CITY_MATCH,
    });
  }

  if (user.preferredStages.includes(founder.stage)) {
    points += MATCHING_WEIGHTS.STAGE_MATCH;
    commonalities.push({
      category: 'stage',
      label: `Stage fit: ${founder.stage}`,
      detail: `Matches your preferred company stage (${founder.stage}).`,
      points: MATCHING_WEIGHTS.STAGE_MATCH,
    });
  }

  return points;
}

function buildRelevanceSummary(
  founder: StartupFounderRecord,
  commonalities: CommonalityItem[],
): string {
  if (commonalities.length === 0) {
    return `Relevant ${founder.stage} ${founder.sector} startup in ${founder.city}; pitch directly around your target role.`;
  }
  const topReasons = commonalities
    .slice()
    .sort((a, b) => b.points - a.points)
    .slice(0, 2)
    .map((c) => c.label);
  return topReasons.join(' • ');
}
