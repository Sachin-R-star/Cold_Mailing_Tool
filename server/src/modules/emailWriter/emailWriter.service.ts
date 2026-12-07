import type {
  EmailAngle,
  FounderMatch,
  GeneratedEmailDraft,
  GroundingCitation,
  UserProfile,
} from '@proofr/shared';
import { generateJsonCompletion, isAiConfigured } from '../ai/llmClient.js';

/**
 * Generates a short, grounded personalized cold email built strictly from
 * verified shared facts between the user and founder — never fabricating metrics
 * or fake experiences.
 *
 * Designed behind a single pure function so swapping in a local Ollama model or
 * hosted LLM later requires changing only this file.
 */
export function generatePersonalizedDraft(
  user: UserProfile,
  match: FounderMatch,
  angle: EmailAngle = 'builder',
): GeneratedEmailDraft {
  const { founder, commonalities } = match;
  const firstName = founder.founderName.split(' ')[0] ?? founder.founderName;
  const citations: GroundingCitation[] = [];

  const eduMatch = commonalities.find((c) => c.category === 'education');
  const companyMatch = commonalities.find((c) => c.category === 'company');
  const skillOverlap = findSharedSkills(user, founder);
  const userEduText = user.extractedFacts.education[0];
  const userCompanyText = user.extractedFacts.pastCompanies[0];

  const hookSentence = buildHookSentence({
    angle,
    founderName: founder.founderName,
    startupName: founder.startupName,
    oneLiner: founder.oneLiner,
    eduMatchLabel: eduMatch?.label,
    companyMatchLabel: companyMatch?.label,
    userEduText,
    userCompanyText,
    founderEducation: founder.education[0],
    founderPastCompany: founder.pastCompanies[0],
    citations,
  });

  const valueSentence = buildValueSentence({
    user,
    startupName: founder.startupName,
    sector: founder.sector,
    skillOverlap,
    citations,
  });

  const subject = buildSubjectLine(angle, user, founder.startupName, eduMatch?.label);

  const askLine =
    angle === 'direct_short'
      ? `Open to a 10-min chat this week on where a ${user.targetRole} could help ${founder.startupName} ship faster?`
      : `Would love to steal 15 minutes for a quick chat (or coffee in ${founder.city}) if you are open to a ${user.targetRole} who ships fast.`;

  const bodyLines = [
    `Hi ${firstName},`,
    '',
    hookSentence,
    '',
    valueSentence,
    '',
    askLine,
    '',
    `Best,`,
    user.fullName,
  ];

  const body = bodyLines.join('\n');
  const wordCount = countWords(body);

  const followUpDay4 = [
    `Hi ${firstName},`,
    '',
    `Bumping this briefly — I know things move fast at ${founder.startupName}. Happy to share a quick 2-minute Loom or prototype idea tailored to ${founder.sector} if easier than a call.`,
    '',
    `Best,`,
    user.fullName,
  ].join('\n');

  return {
    founderId: founder.id,
    angle,
    subject,
    body,
    wordCount,
    citations,
    followUpDay4,
  };
}

interface HookContext {
  angle: EmailAngle;
  founderName: string;
  startupName: string;
  oneLiner: string;
  eduMatchLabel?: string;
  companyMatchLabel?: string;
  userEduText?: string;
  userCompanyText?: string;
  founderEducation?: string;
  founderPastCompany?: string;
  citations: GroundingCitation[];
}

function buildHookSentence(ctx: HookContext): string {
  if (ctx.angle === 'shared_roots' && ctx.eduMatchLabel && ctx.userEduText) {
    const sentence = `Fellow ${ctx.userEduText} alum here — I've been following ${ctx.startupName}'s work on ${lowercaseFirst(ctx.oneLiner)}`;
    ctx.citations.push({
      userFact: `Education: ${ctx.userEduText}`,
      founderFact: `Founder education: ${ctx.founderEducation ?? ctx.eduMatchLabel}`,
      usedInSentence: sentence,
    });
    return sentence;
  }

  if (ctx.companyMatchLabel && ctx.userCompanyText) {
    const sentence = `Coming out of ${ctx.userCompanyText} as well, I have been closely tracking how you are building ${ctx.startupName} (${lowercaseFirst(ctx.oneLiner)}).`;
    ctx.citations.push({
      userFact: `Past company: ${ctx.userCompanyText}`,
      founderFact: `Founder background: ${ctx.founderPastCompany ?? ctx.companyMatchLabel}`,
      usedInSentence: sentence,
    });
    return sentence;
  }

  if (ctx.eduMatchLabel && ctx.userEduText) {
    const sentence = `As a ${ctx.userEduText} grad following ${ctx.startupName}, I really admire what you are shipping around ${lowercaseFirst(ctx.oneLiner)}`;
    ctx.citations.push({
      userFact: `Education: ${ctx.userEduText}`,
      founderFact: `Founder education: ${ctx.founderEducation ?? ctx.eduMatchLabel}`,
      usedInSentence: sentence,
    });
    return sentence;
  }

  const sentence = `I have been following ${ctx.startupName} closely — especially your focus on ${lowercaseFirst(ctx.oneLiner)}`;
  ctx.citations.push({
    userFact: `Sector interest: ${ctx.startupName}`,
    founderFact: `Startup mission: ${ctx.oneLiner}`,
    usedInSentence: sentence,
  });
  return sentence;
}

interface ValueContext {
  user: UserProfile;
  startupName: string;
  sector: string;
  skillOverlap: string[];
  citations: GroundingCitation[];
}

function buildValueSentence(ctx: ValueContext): string {
  const { user, startupName, sector, skillOverlap, citations } = ctx;
  const roleContext = user.currentRole ? `currently working as ${user.currentRole}` : `targeting a ${user.targetRole} role`;

  if (skillOverlap.length > 0) {
    const topSkills = skillOverlap.slice(0, 3).join(', ');
    const pitchSnippet = user.quickPitch
      ? ` ${ensurePeriod(user.quickPitch)}`
      : '';
    const sentence = `I am ${roleContext} with hands-on experience in ${topSkills}.${pitchSnippet}`;
    citations.push({
      userFact: `Skills: ${topSkills}`,
      founderFact: `${startupName} focus: ${topSkills}`,
      usedInSentence: sentence,
    });
    return sentence;
  }

  const userTopSkills = user.extractedFacts.skills.slice(0, 3).join(', ') || 'full-stack product execution';
  const sentence = `I am ${roleContext} bringing ${userTopSkills} and keen to contribute to a lean ${sector} team like ${startupName}.${user.quickPitch ? ` ${ensurePeriod(user.quickPitch)}` : ''}`;
  citations.push({
    userFact: `Background: ${userTopSkills}`,
    founderFact: `Startup sector: ${sector}`,
    usedInSentence: sentence,
  });
  return sentence;
}

function buildSubjectLine(
  angle: EmailAngle,
  user: UserProfile,
  startupName: string,
  eduLabel?: string,
): string {
  const eduShort = user.extractedFacts.education[0];
  if (angle === 'shared_roots' && eduLabel && eduShort) {
    return `${eduShort} x ${startupName} — quick hello (${user.targetRole})`;
  }
  if (angle === 'direct_short') {
    return `${user.targetRole} for ${startupName}?`;
  }
  return `Building in ${user.extractedFacts.interests[0] ?? 'Indian tech'} — ${user.fullName} <> ${startupName}`;
}

function findSharedSkills(user: UserProfile, founder: FounderMatch['founder']): string[] {
  const userSet = new Set(user.extractedFacts.skills.map((s) => s.toLowerCase()));
  return founder.skillsAndFocus.filter((s) => userSet.has(s.toLowerCase()));
}

function lowercaseFirst(value: string): string {
  if (!value) return value;
  const trimmed = value.trim().replace(/\.$/, '');
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

function ensurePeriod(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

interface AiDraftResponse {
  subject?: unknown;
  body?: unknown;
  followUpDay4?: unknown;
  citations?: unknown;
}

function sanitizeCitations(
  raw: unknown,
  fallback: GroundingCitation[],
): GroundingCitation[] {
  if (!Array.isArray(raw)) return fallback;
  const parsed = raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      userFact: typeof item.userFact === 'string' ? item.userFact.trim() : '',
      founderFact: typeof item.founderFact === 'string' ? item.founderFact.trim() : '',
      usedInSentence: typeof item.usedInSentence === 'string' ? item.usedInSentence.trim() : '',
    }))
    .filter((c) => c.userFact && c.founderFact && c.usedInSentence)
    .slice(0, 4);

  return parsed.length > 0 ? parsed : fallback;
}

/**
 * Enhances email drafting with Groq/Grok when an API key is configured while
 * preserving strict fact-grounding and falling back cleanly to the local engine.
 */
export async function generatePersonalizedDraftWithOptionalAI(
  user: UserProfile,
  match: FounderMatch,
  angle: EmailAngle = 'builder',
): Promise<GeneratedEmailDraft> {
  const baseline = generatePersonalizedDraft(user, match, angle);
  if (!isAiConfigured()) {
    return baseline;
  }

  const { founder, commonalities } = match;
  const targetRolesText =
    user.targetRoles && user.targetRoles.length > 0
      ? user.targetRoles.join(', ')
      : user.targetRole;

  const angleGuidance =
    angle === 'shared_roots'
      ? 'Lead warmly with shared alumni/company ecosystem roots if present, then tie to what the candidate builds.'
      : angle === 'direct_short'
        ? 'Ultra-short (55-80 words), zero fluff, direct value and quick 10-min ask.'
        : 'Lead with builder/stack fit and the candidate highlight, showing genuine understanding of the startup.';

  const aiResult = await generateJsonCompletion<AiDraftResponse>({
    temperature: 0.35,
    maxTokens: 650,
    systemPrompt: [
      'You write crisp, high-signal cold emails from job/internship candidates to Indian startup founders.',
      'STRICT GROUNDING RULE: Only state facts explicitly given in the candidate JSON or founder JSON.',
      'Never invent funding rounds, metrics, mutual friends, or past experience.',
      'Keep body under 115 words, human-sounding, no AI buzzwords ("delve", "tapestry", "synergy", "thrilled").',
      'Return JSON with keys: subject (string), body (string), followUpDay4 (string, ~40-60 words), citations (array of { userFact, founderFact, usedInSentence }).',
    ].join(' '),
    userPrompt: JSON.stringify(
      {
        angle,
        angleGuidance,
        candidate: {
          fullName: user.fullName,
          currentRole: user.currentRole,
          targetRoles: targetRolesText,
          quickPitch: user.quickPitch,
          extractedFacts: user.extractedFacts,
        },
        founder: {
          founderName: founder.founderName,
          role: founder.role,
          startupName: founder.startupName,
          city: founder.city,
          sector: founder.sector,
          stage: founder.stage,
          oneLiner: founder.oneLiner,
          founderBio: founder.founderBio,
          education: founder.education,
          pastCompanies: founder.pastCompanies,
          skillsAndFocus: founder.skillsAndFocus,
        },
        sharedCommonalities: commonalities.map((c) => `${c.label}: ${c.detail}`),
      },
      null,
      2,
    ),
  });

  if (!aiResult) {
    return baseline;
  }

  const subject = typeof aiResult.subject === 'string' ? aiResult.subject.trim() : '';
  const body = typeof aiResult.body === 'string' ? aiResult.body.trim() : '';
  const followUpDay4 =
    typeof aiResult.followUpDay4 === 'string' ? aiResult.followUpDay4.trim() : '';

  if (!subject || !body || !followUpDay4) {
    return baseline;
  }

  const wordCount = countWords(body);
  if (wordCount < 20 || wordCount > 160) {
    return baseline;
  }

  return {
    founderId: founder.id,
    angle,
    subject,
    body,
    wordCount,
    citations: sanitizeCitations(aiResult.citations, baseline.citations),
    followUpDay4,
  };
}

export type PolishMode = 'polish' | 'shorten' | 'formal' | 'casual';

export function polishEmailLocally(input: {
  subject: string;
  body: string;
  mode: PolishMode;
  founderName?: string;
  userName?: string;
}): { subject: string; body: string } {
  const firstName = input.founderName?.split(' ')[0] ?? 'there';
  let text = input.body
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Capitalize first letter of sentences and clean basic filler phrases
  text = text.replace(/(^|[.!?]\s+)([a-z])/g, (_m, p1: string, p2: string) => p1 + p2.toUpperCase());

  if (input.mode === 'shorten') {
    text = text
      .replace(/\b(just wanted to|I am writing to|hope you are doing well|thank you so much for your time)\b[,.!]?\s*/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  if (input.mode === 'formal' && /^hi\b/i.test(text)) {
    text = text.replace(/^hi\b/i, 'Hello');
  } else if (input.mode === 'casual' && /^dear\b|^hello\b/i.test(text)) {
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

export async function polishEmailWithOptionalAI(input: {
  subject: string;
  body: string;
  mode: PolishMode;
  instruction?: string;
  user?: UserProfile;
  founder?: FounderMatch['founder'];
}): Promise<{ subject: string; body: string; source: 'ai' | 'local' }> {
  const fallback = polishEmailLocally({
    subject: input.subject,
    body: input.body,
    mode: input.mode,
    founderName: input.founder?.founderName,
    userName: input.user?.fullName,
  });

  if (!isAiConfigured() || !input.body.trim()) {
    return { ...fallback, source: 'local' };
  }

  const modePrompt: Record<PolishMode, string> = {
    polish: 'Polish grammar, clarity, flow, and tone while preserving the user’s exact meaning and facts.',
    shorten: 'Make it concise and punchy (under 75 words) while keeping the core message and ask intact.',
    formal: 'Refine into a crisp, respectful, professional founder-ready tone without sounding stiff.',
    casual: 'Make it warm, conversational, and natural like a peer builder reaching out.',
  };

  const aiResult = await generateJsonCompletion<{ subject?: unknown; body?: unknown }>({
    temperature: 0.3,
    maxTokens: 550,
    systemPrompt: [
      'You are an expert cold-email editor like Gmail Help Me Write.',
      'Improve the user’s manually typed draft according to their requested mode/instruction.',
      'STRICT RULE: Never invent fake achievements, metrics, or companies not in the user’s draft or profile.',
      'Return valid JSON: { "subject": string, "body": string }.',
    ].join(' '),
    userPrompt: JSON.stringify({
      mode: input.mode,
      guidance: modePrompt[input.mode],
      customInstruction: input.instruction?.trim() || undefined,
      recipientFounder: input.founder
        ? `${input.founder.founderName} (${input.founder.role} at ${input.founder.startupName})`
        : undefined,
      candidateName: input.user?.fullName,
      draftSubject: input.subject,
      draftBody: input.body,
    }),
  });

  if (!aiResult) {
    return { ...fallback, source: 'local' };
  }

  const subject = typeof aiResult.subject === 'string' && aiResult.subject.trim()
    ? aiResult.subject.trim()
    : fallback.subject;
  const body = typeof aiResult.body === 'string' && aiResult.body.trim()
    ? aiResult.body.trim()
    : fallback.body;

  return { subject, body, source: 'ai' };
}
