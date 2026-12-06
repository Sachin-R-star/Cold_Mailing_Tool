import type { StartupFounderRecord, StartupSector, StartupStage } from '@proofr/shared';
import { INDIAN_STARTUPS } from '../../data/indianStartups.js';

export interface StartupFilters {
  sector?: StartupSector | 'All';
  stage?: StartupStage | 'All';
  city?: string;
  query?: string;
}

export function listStartups(filters: StartupFilters = {}): StartupFounderRecord[] {
  return INDIAN_STARTUPS.filter((record) => {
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
  return INDIAN_STARTUPS.find((item) => item.id === id);
}

export function getDatasetMetadata() {
  const cities = Array.from(new Set(INDIAN_STARTUPS.map((s) => s.city))).sort();
  const sectors = Array.from(new Set(INDIAN_STARTUPS.map((s) => s.sector))).sort();
  const stages = Array.from(new Set(INDIAN_STARTUPS.map((s) => s.stage)));
  return {
    totalCount: INDIAN_STARTUPS.length,
    cities,
    sectors,
    stages,
  };
}
