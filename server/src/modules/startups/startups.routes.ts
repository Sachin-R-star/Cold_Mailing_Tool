import { Router } from 'express';
import type { StartupSector, StartupStage } from '@proofr/shared';
import { getDatasetMetadata, getFounderById, listStartups } from './startups.service.js';

export const startupsRouter = Router();

startupsRouter.get('/', (req, res) => {
  const { sector, stage, city, q } = req.query;
  const startups = listStartups({
    sector: typeof sector === 'string' ? (sector as StartupSector) : undefined,
    stage: typeof stage === 'string' ? (stage as StartupStage) : undefined,
    city: typeof city === 'string' ? city : undefined,
    query: typeof q === 'string' ? q : undefined,
  });
  res.json({ startups, metadata: getDatasetMetadata() });
});

startupsRouter.get('/:id', (req, res) => {
  const founder = getFounderById(req.params.id);
  if (!founder) {
    res.status(404).json({ error: `Founder "${req.params.id}" not found.` });
    return;
  }
  res.json({ founder });
});
