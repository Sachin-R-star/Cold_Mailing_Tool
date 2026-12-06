import { Router } from 'express';
import multer from 'multer';
import type { ExtractedFacts, StartupSector, StartupStage, UserProfile } from '@proofr/shared';
import { getSavedProfile, saveProfile } from '../../data/store.js';
import { extractTextFromUpload } from './cvParser.js';
import { dedupeStrings, extractFactsFromInput } from './factExtractor.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const profileRouter = Router();

profileRouter.get('/', async (_req, res) => {
  const profile = await getSavedProfile();
  res.json({ profile });
});

profileRouter.post('/extract-facts', (req, res) => {
  const { rawCvText } = req.body as { rawCvText?: string };
  if (!rawCvText || typeof rawCvText !== 'string' || !rawCvText.trim()) {
    res.status(400).json({ error: 'CV text is empty. Please upload a readable file or paste text.' });
    return;
  }

  const extractedFacts = extractFactsFromInput({ rawCvText });
  res.json({ rawCvText: rawCvText.trim(), extractedFacts });
});

profileRouter.post('/parse-cv', upload.single('cv'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Please upload a PDF, TXT, or Markdown CV file.' });
      return;
    }

    const rawCvText = await extractTextFromUpload(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
    );

    const extractedFacts = extractFactsFromInput({ rawCvText });
    res.json({ rawCvText, extractedFacts, fileName: req.file.originalname });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to parse uploaded CV.',
    });
  }
});

interface SaveProfileBody {
  fullName: string;
  email: string;
  currentRole?: string;
  targetRole: string;
  preferredSectors?: StartupSector[];
  preferredStages?: StartupStage[];
  preferredCities?: string[];
  quickPitch?: string;
  rawCvText?: string;
  extractedFacts?: Partial<ExtractedFacts>;
}

profileRouter.post('/', async (req, res) => {
  const body = req.body as Partial<SaveProfileBody>;

  if (!body.fullName?.trim() || !body.targetRole?.trim()) {
    res.status(400).json({ error: 'fullName and targetRole are required.' });
    return;
  }

  const preferredSectors = Array.isArray(body.preferredSectors) ? body.preferredSectors : [];
  const preferredStages = Array.isArray(body.preferredStages) ? body.preferredStages : [];
  const preferredCities = Array.isArray(body.preferredCities) ? body.preferredCities : [];
  const rawCvText = body.rawCvText ?? '';
  const quickPitch = body.quickPitch ?? '';

  // Re-extract automatically unless the user explicitly supplied edited fact pills
  const autoExtracted = extractFactsFromInput({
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
    targetRole: body.targetRole.trim(),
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
