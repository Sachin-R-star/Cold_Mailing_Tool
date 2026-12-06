import { Router } from 'express';
import type { StartupSector, StartupStage } from '@proofr/shared';
import { getSavedProfile } from '../../data/store.js';
import { getFounderById, listStartups } from '../startups/startups.service.js';
import { rankFoundersForUser, scoreFounder } from './matching.service.js';

export const matchingRouter = Router();

matchingRouter.get('/', async (req, res) => {
  const profile = await getSavedProfile();
  if (!profile) {
    res.status(400).json({
      error: 'No user profile saved yet. Complete Step 1 (Add your background) first.',
    });
    return;
  }

  const { sector, stage, city, q } = req.query;
  const startups = listStartups({
    sector: typeof sector === 'string' ? (sector as StartupSector) : undefined,
    stage: typeof stage === 'string' ? (stage as StartupStage) : undefined,
    city: typeof city === 'string' ? city : undefined,
    query: typeof q === 'string' ? q : undefined,
  });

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
