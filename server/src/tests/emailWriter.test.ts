import assert from 'node:assert/strict';
import test from 'node:test';
import type { UserProfile } from '@proofr/shared';
import { generatePersonalizedDraft } from '../modules/emailWriter/emailWriter.service.js';
import { scoreFounder } from '../modules/matching/matching.service.js';
import { getFounderById } from '../modules/startups/startups.service.js';

const user: UserProfile = {
  id: 'u1',
  fullName: 'Aarav Sharma',
  email: 'aarav@example.com',
  currentRole: 'Full-Stack Engineer',
  targetRole: 'Founding Engineer',
  preferredSectors: ['AI & Agents'],
  preferredStages: ['Seed'],
  preferredCities: ['Bengaluru'],
  quickPitch: 'Shipped an open-source TypeScript agent debugger',
  rawCvText: '',
  extractedFacts: {
    education: ['IIT Madras'],
    pastCompanies: ['Flipkart'],
    skills: ['TypeScript', 'Python', 'React', 'Consumer AI'],
    interests: ['AI & Agents'],
    cities: ['Bengaluru'],
  },
  updatedAt: new Date().toISOString(),
};

test('generatePersonalizedDraft produces concise grounded draft with citations', () => {
  const founder = getFounderById('alma-nischith');
  assert.ok(founder);

  const match = scoreFounder(user, founder);
  const draft = generatePersonalizedDraft(user, match, 'shared_roots');

  assert.ok(draft.subject.includes('IIT Madras'));
  assert.ok(draft.body.includes('Hi Nischith,'));
  assert.ok(draft.body.includes('IIT Madras'));
  assert.ok(draft.wordCount < 130);
  assert.ok(draft.citations.length >= 2);
});
