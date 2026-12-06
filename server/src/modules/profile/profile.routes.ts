import { Router } from 'express';
import type { ExtractedFacts, StartupSector, StartupStage, UserProfile } from '@proofr/shared';
import { getSavedProfile, saveProfile } from '../../data/store.js';
import { extractFactsWithOptionalAI } from './aiFactExtractor.js';
import { dedupeStrings } from './factExtractor.js';

export const profileRouter = Router();

profileRouter.get('/', async (_req, res) => {
  const profile = await getSavedProfile();
  res.json({ profile });
});

profileRouter.post('/extract-facts', async (req, res) => {
  const { rawCvText } = req.body as { rawCvText?: string };
  if (!rawCvText || typeof rawCvText !== 'string' || !rawCvText.trim()) {
    res.status(400).json({ error: 'CV text is empty. Please upload a readable file or paste text.' });
    return;
  }

  const extractedFacts = await extractFactsWithOptionalAI({ rawCvText });
  res.json({ rawCvText: rawCvText.trim(), extractedFacts });
});

interface SaveProfileBody {
  fullName: string;
  email: string;
  currentRole?: string;
  targetRole?: string;
  targetRoles?: string[];
  preferredSectors?: StartupSector[];
  preferredStages?: StartupStage[];
  preferredCities?: string[];
  quickPitch?: string;
  rawCvText?: string;
  extractedFacts?: Partial<ExtractedFacts>;
}

profileRouter.post('/', async (req, res) => {
  const body = req.body as Partial<SaveProfileBody>;

  const targetRoles = Array.isArray(body.targetRoles)
    ? dedupeStrings(body.targetRoles)
    : body.targetRole?.trim()
      ? [body.targetRole.trim()]
      : [];

  const primaryTargetRole = body.targetRole?.trim() || targetRoles[0] || '';

  if (!body.fullName?.trim() || !primaryTargetRole) {
    res.status(400).json({ error: 'Please enter your Full Name and at least one Target Role.' });
    return;
  }

  const preferredSectors = Array.isArray(body.preferredSectors) ? body.preferredSectors : [];
  const preferredStages = Array.isArray(body.preferredStages) ? body.preferredStages : [];
  const preferredCities = Array.isArray(body.preferredCities) ? body.preferredCities : [];
  const rawCvText = body.rawCvText ?? '';
  const quickPitch = body.quickPitch ?? '';

  const autoExtracted = await extractFactsWithOptionalAI({
    rawCvText,
    quickPitch,
    preferredSectors,
    preferredCities,
  });

  const mergedFacts: ExtractedFacts = body.extractedFacts
    ? {
        education: dedupeStrings(body.extractedFacts.education ?? autoExtracted.education),
        pastCompanies: dedupeStrings(body.extractedFacts.pastCompanies ?? autoExtracted.pastCompanies),
        skills: dedupeStrings(body.extractedFacts.skills ?? autoExtracted.skills),
        interests: dedupeStrings(body.extractedFacts.interests ?? autoExtracted.interests),
        cities: dedupeStrings(body.extractedFacts.cities ?? autoExtracted.cities),
      }
    : autoExtracted;

  const profile: UserProfile = {
    id: 'active-user',
    fullName: body.fullName.trim(),
    email: (body.email ?? '').trim(),
    currentRole: (body.currentRole ?? '').trim(),
    targetRole: primaryTargetRole,
    targetRoles: targetRoles.length > 0 ? targetRoles : [primaryTargetRole],
    preferredSectors,
    preferredStages,
    preferredCities,
    quickPitch: quickPitch.trim(),
    rawCvText: rawCvText.trim(),
    extractedFacts: mergedFacts,
    updatedAt: new Date().toISOString(),
  };

  const saved = await saveProfile(profile);
  res.json({ profile: saved });
});
