import { Router } from 'express';
import type { StartupSector, StartupStage, UserProfile } from '@proofr/shared';
import { getSavedProfile } from '../../data/store.js';
import { getFounderById, listStartups } from '../startups/startups.service.js';
import { rankFoundersForUser, scoreFounder } from './matching.service.js';

export const matchingRouter = Router();

function filterStartupsFromInput(input: {
  sector?: unknown;
  stage?: unknown;
  city?: unknown;
  q?: unknown;
}) {
  return listStartups({
    sector: typeof input.sector === 'string' ? (input.sector as StartupSector) : undefined,
    stage: typeof input.stage === 'string' ? (input.stage as StartupStage) : undefined,
    city: typeof input.city === 'string' ? input.city : undefined,
    query: typeof input.q === 'string' ? input.q : undefined,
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
    q?: string;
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
  const body = req.body as { profile?: UserProfile };
  const profile = body.profile ?? (await getSavedProfile());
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
