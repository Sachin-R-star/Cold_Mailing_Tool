/**
 * Shared domain types for the Indian Startup Cold-Emailing Tool.
 *
 * Keeping all core contracts in `shared/` guarantees the React UI and Express API
 * stay in sync without duplicating interfaces.
 */

export type StartupStage = 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B' | 'Growth';

export type CompanySizeBand = '1-10' | '11-50' | '51-200' | '201-500' | '500+';

export type EstablishedYearBand = 'All' | '2023+' | '2020-2022' | 'pre-2020';

export type StartupSector =
  | 'AI & Agents'
  | 'Developer Tools'
  | 'Fintech'
  | 'SaaS'
  | 'HealthTech'
  | 'Consumer'
  | 'SpaceTech & DeepTech'
  | 'EV & Climate';

export interface StartupFounderRecord {
  id: string;
  founderName: string;
  role: string;
  startupName: string;
  domain: string;
  city: string;
  sector: StartupSector;
  stage: StartupStage;
  companySize?: CompanySizeBand;
  establishedYear?: number;
  sourceType?: 'curated' | 'ai_discovered';
  oneLiner: string;
  whyWorkHere: string;
  sourceNote: string;
  founderBio: string;
  education: string[];
  pastCompanies: string[];
  skillsAndFocus: string[];
  /** Standard pattern derived from domain (never scraped private email) */
  inferredEmailPattern: string;
  publicLinks: {
    website: string;
    linkedin?: string;
    x?: string;
  };
}

/** Structured facts extracted from a user's CV or profile answers */
export interface ExtractedFacts {
  education: string[];
  pastCompanies: string[];
  skills: string[];
  interests: string[];
  cities: string[];
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  currentRole: string;
  targetRole: string;
  targetRoles?: string[];
  preferredSectors: StartupSector[];
  preferredStages: StartupStage[];
  preferredCities: string[];
  quickPitch: string;
  rawCvText: string;
  extractedFacts: ExtractedFacts;
  updatedAt: string;
}

export interface CommonalityItem {
  category: 'education' | 'company' | 'skill' | 'sector' | 'city' | 'stage';
  label: string;
  detail: string;
  points: number;
}

export interface ScoreBreakdown {
  education: number;
  skillsAndDomain: number;
  sectorFit: number;
  pastCompanyEcosystem: number;
  cityAndStageFit: number;
  total: number;
}

export interface FounderMatch {
  founder: StartupFounderRecord;
  score: number;
  breakdown: ScoreBreakdown;
  commonalities: CommonalityItem[];
  relevanceSummary: string;
}

export interface EmailCandidatePattern {
  address: string;
  patternName: string;
  confidence: 'High' | 'Medium' | 'Low';
}

export interface EmailVerificationResult {
  domain: string;
  mxFound: boolean;
  mxRecords: string[];
  mailProvider: string;
  hasSpf: boolean;
  hasDmarc: boolean;
  recommendedAddress: string;
  candidates: EmailCandidatePattern[];
  verificationSummary: string;
  checkedAt: string;
}

export type EmailAngle = 'builder' | 'shared_roots' | 'direct_short';

export interface GroundingCitation {
  userFact: string;
  founderFact: string;
  usedInSentence: string;
}

export interface GeneratedEmailDraft {
  founderId: string;
  angle: EmailAngle;
  subject: string;
  body: string;
  wordCount: number;
  citations: GroundingCitation[];
  followUpDay4: string;
}

export type OutreachStatus =
  | 'Drafted'
  | 'Test Sent'
  | 'Sent'
  | 'Replied'
  | 'Coffee Chat Scheduled'
  | 'No Response';

export interface OutreachRecord {
  id: string;
  founderId: string;
  founderName: string;
  startupName: string;
  role: string;
  targetInferredEmail: string;
  testRecipientEmail: string;
  angle: EmailAngle;
  subject: string;
  body: string;
  status: OutreachStatus;
  notes: string;
  followUpDueAt: string;
  previewUrl?: string;
  deliveryMode: 'ethereal_smtp' | 'custom_smtp' | 'local_outbox';
  createdAt: string;
  updatedAt: string;
}
