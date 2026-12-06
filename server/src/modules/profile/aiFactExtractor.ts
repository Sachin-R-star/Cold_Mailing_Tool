import type { ExtractedFacts, StartupSector } from '@proofr/shared';
import { generateJsonCompletion, isAiConfigured } from '../ai/llmClient.js';
import {
  dedupeStrings,
  extractFactsFromInput,
  type FactExtractionInput,
} from './factExtractor.js';

interface AiFactsResponse {
  education?: unknown;
  pastCompanies?: unknown;
  skills?: unknown;
  interests?: unknown;
  cities?: unknown;
}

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

function sanitizeStringArray(value: unknown, maxItems = 10): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length >= 2 && item.length <= 60)
    .slice(0, maxItems);
}

/**
 * Enhances deterministic CV fact extraction with Groq/Grok when an API key is
 * configured. Automatically falls back to `extractFactsFromInput` if no key
 * is set or if the AI request fails.
 */
export async function extractFactsWithOptionalAI(
  input: FactExtractionInput,
): Promise<ExtractedFacts> {
  const baseline = extractFactsFromInput(input);
  const combinedText = `${input.rawCvText ?? ''}\n${input.quickPitch ?? ''}`.trim();

  if (!isAiConfigured() || combinedText.length < 25) {
    return baseline;
  }

  const aiFacts = await generateJsonCompletion<AiFactsResponse>({
    temperature: 0.1,
    maxTokens: 450,
    systemPrompt: [
      'You extract structured career facts strictly from the provided CV/profile text.',
      'Never invent, guess, or infer companies, colleges, or skills not explicitly written in the text.',
      'Return valid JSON with keys: education, pastCompanies, skills, interests, cities (each an array of short strings).',
      `For interests, prefer matching these sectors when supported by the text: ${VALID_SECTORS.join(', ')}.`,
      'Do not include project titles or bullet sentences in pastCompanies — only real employers, labs, or internships.',
    ].join(' '),
    userPrompt: `Extract verified facts from this candidate text:\n\n${combinedText.slice(0, 6000)}`,
  });

  if (!aiFacts) {
    return baseline;
  }

  return {
    education: dedupeStrings([...baseline.education, ...sanitizeStringArray(aiFacts.education, 4)]).slice(0, 5),
    pastCompanies: dedupeStrings([
      ...baseline.pastCompanies,
      ...sanitizeStringArray(aiFacts.pastCompanies, 6),
    ]).slice(0, 8),
    skills: dedupeStrings([...baseline.skills, ...sanitizeStringArray(aiFacts.skills, 12)]).slice(0, 14),
    interests: dedupeStrings([
      ...baseline.interests,
      ...sanitizeStringArray(aiFacts.interests, 5),
    ]).slice(0, 6),
    cities: dedupeStrings([...baseline.cities, ...sanitizeStringArray(aiFacts.cities, 4)]).slice(0, 5),
  };
}
