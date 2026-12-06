import { Router } from 'express';
import type { EmailAngle, UserProfile } from '@proofr/shared';
import { getSavedProfile } from '../../data/store.js';
import { getFounderById } from '../startups/startups.service.js';
import { scoreFounder } from '../matching/matching.service.js';
import { generatePersonalizedDraftWithOptionalAI } from './emailWriter.service.js';

export const emailWriterRouter = Router();

emailWriterRouter.post('/draft', async (req, res) => {
  const { founderId, angle, profile: bodyProfile, founder: bodyFounder } = req.body as {
    founderId?: string;
    angle?: EmailAngle;
    profile?: UserProfile;
    founder?: import('@proofr/shared').StartupFounderRecord;
  };

  if (!founderId) {
    res.status(400).json({ error: 'founderId is required.' });
    return;
  }

  const profile = bodyProfile ?? (await getSavedProfile());
  if (!profile) {
    res.status(400).json({ error: 'Complete Step 1 (Add your background) first.' });
    return;
  }

  const founder = getFounderById(founderId, bodyFounder ? [bodyFounder] : []);
  if (!founder) {
    res.status(404).json({ error: `Founder "${founderId}" not found.` });
    return;
  }

  const match = scoreFounder(profile, founder);
  const validAngle: EmailAngle =
    angle === 'shared_roots' || angle === 'direct_short' ? angle : 'builder';

  const draft = await generatePersonalizedDraftWithOptionalAI(profile, match, validAngle);
  res.json({ draft, match });
});
