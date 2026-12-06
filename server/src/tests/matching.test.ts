import assert from 'node:assert/strict';
import test from 'node:test';
import type { UserProfile } from '@proofr/shared';
import { rankFoundersForUser } from '../modules/matching/matching.service.js';
import { listStartups } from '../modules/startups/startups.service.js';

const sampleUser: UserProfile = {
  id: 'u1',
  fullName: 'Aarav Sharma',
  email: 'aarav@example.com',
  currentRole: 'Full-Stack Engineer',
  targetRole: 'Founding Engineer',
  preferredSectors: ['AI & Agents', 'Developer Tools'],
  preferredStages: ['Seed', 'Series A'],
  preferredCities: ['Bengaluru'],
  quickPitch: 'Built TypeScript AI workflows.',
  rawCvText: '',
  extractedFacts: {
    education: ['IIT Madras'],
    pastCompanies: ['Sarvam AI'],
    skills: ['TypeScript', 'Python', 'React', 'Agentic Workflows', 'Consumer AI'],
    interests: ['AI & Agents', 'Developer Tools'],
    cities: ['Bengaluru'],
  },
  updatedAt: new Date().toISOString(),
};

test('rankFoundersForUser ranks founders with shared alma mater, company, and skills highest', () => {
  const startups = listStartups();
  const ranked = rankFoundersForUser(sampleUser, startups);

  assert.equal(ranked.length, startups.length);
  assert.equal(ranked[0]?.founder.startupName, 'Alma');
  assert.ok((ranked[0]?.score ?? 0) >= 80);
  assert.ok(ranked[0]?.commonalities.some((c) => c.category === 'education'));
  assert.ok(ranked[0]?.commonalities.some((c) => c.category === 'company'));
});
