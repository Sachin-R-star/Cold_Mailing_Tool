import { Router } from 'express';
import { getFounderById } from '../startups/startups.service.js';
import { verifyFounderEmailDomain } from './dnsVerifier.js';

export const emailFinderRouter = Router();

emailFinderRouter.get('/:founderId', async (req, res) => {
  const founder = getFounderById(req.params.founderId);
  if (!founder) {
    res.status(404).json({ error: `Founder "${req.params.founderId}" not found.` });
    return;
  }

  const verification = await verifyFounderEmailDomain(
    founder.founderName,
    founder.domain,
    founder.inferredEmailPattern,
  );

  res.json({ verification });
});
