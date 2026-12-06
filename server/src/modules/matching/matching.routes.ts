import { Router } from 'express';
import type {
  CompanySizeBand,
  EstablishedYearBand,
  StartupFounderRecord,
  StartupSector,
  StartupStage,
  UserProfile,
} from '@proofr/shared';
import { getSavedProfile } from '../../data/store.js';
import { getFounderById, listStartups } from '../startups/startups.service.js';
import { rankFoundersForUser, scoreFounder } from './matching.service.js';

export const matchingRouter = Router();

function filterStartupsFromInput(input: {
  sector?: unknown;
  stage?: unknown;
  city?: unknown;
  companySize?: unknown;
  establishedYearBand?: unknown;
  q?: unknown;
  extraStartups?: unknown;
}) {
  return listStartups({
    sector: typeof input.sector === 'string' ? (input.sector as StartupSector) : undefined,
    stage: typeof input.stage === 'string' ? (input.stage as StartupStage) : undefined,
    city: typeof input.city === 'string' ? input.city : undefined,
    companySize:
      typeof input.companySize === 'string' ? (input.companySize as CompanySizeBand) : undefined,
    establishedYearBand:
      typeof input.establishedYearBand === 'string'
        ? (input.establishedYearBand as EstablishedYearBand)
        : undefined,
    query: typeof input.q === 'string' ? input.q : undefined,
    extraStartups: Array.isArray(input.extraStartups)
      ? (input.extraStartups as StartupFounderRecord[])
      : undefined,
  });
}

matchingRouter.get('/', async (req, res) => {
  const profile = await getSavedProfile();
  if (!profile) {
    res.status(400).json({
      error: 'No user profile saved yet. Complete Step 1 (Add your background) first.',
    });
    return;
  }

  const startups = filterStartupsFromInput(req.query);
  const matches = rankFoundersForUser(profile, startups);
  res.json({ matches, profile });
});

// Stateless-friendly POST endpoint (used when running on serverless platforms like Vercel)
matchingRouter.post('/', async (req, res) => {
  const body = req.body as {
    profile?: UserProfile;
    sector?: string;
    stage?: string;
    city?: string;
    companySize?: string;
    establishedYearBand?: string;
    q?: string;
    extraStartups?: StartupFounderRecord[];
  };
  const profile = body.profile ?? (await getSavedProfile());
  if (!profile) {
    res.status(400).json({
      error: 'No user profile saved yet. Complete Step 1 (Add your background) first.',
    });
    return;
  }

  const startups = filterStartupsFromInput(body);
  const matches = rankFoundersForUser(profile, startups);
  res.json({ matches, profile });
});

matchingRouter.get('/:founderId', async (req, res) => {
  const profile = await getSavedProfile();
  const founder = getFounderById(req.params.founderId);

  if (!founder) {
    res.status(404).json({ error: `Founder "${req.params.founderId}" not found.` });
    return;
  }
  if (!profile) {
    res.status(400).json({ error: 'Complete Step 1 first to compute personalized match details.' });
    return;
  }

  const match = scoreFounder(profile, founder);
  res.json({ match });
});

matchingRouter.post('/:founderId', async (req, res) => {
  const body = req.body as { profile?: UserProfile; founder?: StartupFounderRecord };
  const profile = body.profile ?? (await getSavedProfile());
  const founder = getFounderById(
    req.params.founderId,
    body.founder ? [body.founder] : [],
  );

  if (!founder) {
    res.status(404).json({ error: `Founder "${req.params.founderId}" not found.` });
    return;
  }
  if (!profile) {
    res.status(400).json({ error: 'Complete Step 1 first to compute personalized match details.' });
    return;
  }

  const match = scoreFounder(profile, founder);
  res.json({ match });
});
