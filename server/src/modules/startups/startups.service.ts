import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StartupFounderRecord, StartupSector, StartupStage } from '@proofr/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRIMARY_DATASET_PATH = path.resolve(__dirname, '../../data/indianStartups.json');
const FALLBACK_DATASET_PATH = path.resolve(__dirname, '../../../src/data/indianStartups.json');
const DATASET_PATH = existsSync(PRIMARY_DATASET_PATH) ? PRIMARY_DATASET_PATH : FALLBACK_DATASET_PATH;

const cachedStartups: StartupFounderRecord[] = JSON.parse(
  readFileSync(DATASET_PATH, 'utf8'),
) as StartupFounderRecord[];

export interface StartupFilters {
  sector?: StartupSector | 'All';
  stage?: StartupStage | 'All';
  city?: string;
  query?: string;
}

export function listStartups(filters: StartupFilters = {}): StartupFounderRecord[] {
  return cachedStartups.filter((record) => {
    if (filters.sector && filters.sector !== 'All' && record.sector !== filters.sector) {
      return false;
    }
    if (filters.stage && filters.stage !== 'All' && record.stage !== filters.stage) {
      return false;
    }
    if (filters.city && filters.city !== 'All' && record.city.toLowerCase() !== filters.city.toLowerCase()) {
      return false;
    }
    if (filters.query) {
      const q = filters.query.toLowerCase();
      const searchable = [
        record.founderName,
        record.startupName,
        record.oneLiner,
        record.city,
        record.sector,
        ...record.education,
        ...record.pastCompanies,
        ...record.skillsAndFocus,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }
    return true;
  });
}

export function getFounderById(id: string): StartupFounderRecord | undefined {
  return cachedStartups.find((item) => item.id === id);
}

export function getDatasetMetadata() {
  const cities = Array.from(new Set(cachedStartups.map((s) => s.city))).sort();
  const sectors = Array.from(new Set(cachedStartups.map((s) => s.sector))).sort();
  const stages = Array.from(new Set(cachedStartups.map((s) => s.stage)));
  return {
    totalCount: cachedStartups.length,
    cities,
    sectors,
    stages,
  };
}
