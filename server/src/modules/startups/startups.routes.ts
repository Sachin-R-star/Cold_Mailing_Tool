import { Router } from 'express';
import type {
  CompanySizeBand,
  EstablishedYearBand,
  StartupSector,
  StartupStage,
} from '@proofr/shared';
import { discoverStartupsWithGroq } from './aiStartupDiscovery.js';
import { getDatasetMetadata, getFounderById, listStartups } from './startups.service.js';

export const startupsRouter = Router();

startupsRouter.get('/', (req, res) => {
  const { sector, stage, city, companySize, establishedYearBand, q } = req.query;
  const startups = listStartups({
    sector: typeof sector === 'string' ? (sector as StartupSector) : undefined,
    stage: typeof stage === 'string' ? (stage as StartupStage) : undefined,
    city: typeof city === 'string' ? city : undefined,
    companySize: typeof companySize === 'string' ? (companySize as CompanySizeBand) : undefined,
    establishedYearBand:
      typeof establishedYearBand === 'string'
        ? (establishedYearBand as EstablishedYearBand)
        : undefined,
    query: typeof q === 'string' ? q : undefined,
  });
  res.json({ startups, metadata: getDatasetMetadata() });
});

startupsRouter.post('/discover', async (req, res) => {
  try {
    const body = req.body as {
      query?: string;
      sector?: string;
      stage?: string;
      city?: string;
      companySize?: string;
      establishedYearBand?: EstablishedYearBand;
      existingDomains?: string[];
    };
    const result = await discoverStartupsWithGroq(body ?? {});
    res.json(result);
  } catch (err) {
    res.json({
      startups: [],
      source: 'local',
      message:
        err instanceof Error
          ? `Discovery fallback active (${err.message}).`
          : 'Discovery fallback active.',
    });
  }
});

startupsRouter.get('/:id', (req, res) => {
  const founder = getFounderById(req.params.id);
  if (!founder) {
    res.status(404).json({ error: `Founder "${req.params.id}" not found.` });
    return;
  }
  res.json({ founder });
});
