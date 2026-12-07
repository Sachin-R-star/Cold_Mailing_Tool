import type {
  CompanySizeBand,
  EstablishedYearBand,
  StartupFounderRecord,
  StartupSector,
  StartupStage,
} from '@proofr/shared';
import { INDIAN_STARTUPS } from '../../data/indianStartups.js';

export interface StartupFilters {
  sector?: StartupSector | 'All';
  stage?: StartupStage | 'All';
  city?: string;
  companySize?: CompanySizeBand | 'All';
  establishedYearBand?: EstablishedYearBand;
  query?: string;
  extraStartups?: StartupFounderRecord[];
}

const discoveredRegistry = new Map<string, StartupFounderRecord>();

export function registerDiscoveredStartups(items: StartupFounderRecord[]): void {
  for (const item of items) {
    discoveredRegistry.set(item.id, item);
  }
}

function getAllStartups(extraStartups: StartupFounderRecord[] = []): StartupFounderRecord[] {
  const byId = new Map<string, StartupFounderRecord>();
  for (const item of INDIAN_STARTUPS) {
    byId.set(item.id, item);
  }
  for (const item of discoveredRegistry.values()) {
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  for (const item of extraStartups) {
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  return Array.from(byId.values());
}

const SECTOR_SEARCH_ALIASES: Record<string, string> = {
  Fintech: 'fintech finance financial banking payments upi wealth investing credit',
  SaaS: 'saas software b2b enterprise cloud',
  'AI & Agents': 'ai agents llm machine learning artificial intelligence voice ml',
  'Developer Tools': 'developer tools devtools api sdk infrastructure open source software',
  HealthTech: 'healthtech health healthcare medical biotech diagnostics',
  Consumer: 'consumer d2c ecommerce quick commerce retail delivery',
  'SpaceTech & DeepTech': 'spacetech space aerospace satellite rocket deeptech',
  'EV & Climate': 'ev electric vehicle climate battery mobility clean energy',
};

function matchesYearBand(year: number | undefined, band?: EstablishedYearBand): boolean {
  if (!band || band === 'All') return true;
  if (!year) return false;
  if (band === '2023+') return year >= 2023;
  if (band === '2020-2022') return year >= 2020 && year <= 2022;
  if (band === 'pre-2020') return year < 2020;
  return true;
}

export function listStartups(filters: StartupFilters = {}): StartupFounderRecord[] {
  return getAllStartups(filters.extraStartups).filter((record) => {
    if (filters.sector && filters.sector !== 'All' && record.sector !== filters.sector) {
      return false;
    }
    if (filters.stage && filters.stage !== 'All' && record.stage !== filters.stage) {
      return false;
    }
    if (
      filters.city &&
      filters.city !== 'All' &&
      record.city.toLowerCase() !== filters.city.toLowerCase()
    ) {
      return false;
    }
    if (
      filters.companySize &&
      filters.companySize !== 'All' &&
      record.companySize !== filters.companySize
    ) {
      return false;
    }
    if (!matchesYearBand(record.establishedYear, filters.establishedYearBand)) {
      return false;
    }
    if (filters.query) {
      const q = filters.query.toLowerCase();
      const searchable = [
        record.founderName,
        record.startupName,
        record.oneLiner,
        record.whyWorkHere,
        record.city,
        record.sector,
        SECTOR_SEARCH_ALIASES[record.sector] ?? '',
        record.companySize ?? '',
        record.establishedYear ? String(record.establishedYear) : '',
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

export function getFounderById(
  id: string,
  extraStartups: StartupFounderRecord[] = [],
): StartupFounderRecord | undefined {
  return (
    INDIAN_STARTUPS.find((item) => item.id === id) ??
    discoveredRegistry.get(id) ??
    extraStartups.find((item) => item.id === id)
  );
}

export function getDatasetMetadata() {
  const all = getAllStartups();
  const cities = Array.from(new Set(all.map((s) => s.city))).sort();
  const sectors = Array.from(new Set(all.map((s) => s.sector))).sort();
  const stages = Array.from(new Set(all.map((s) => s.stage)));
  return {
    totalCount: all.length,
    cities,
    sectors,
    stages,
  };
}
