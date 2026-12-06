import assert from 'node:assert/strict';
import test from 'node:test';
import { extractFactsFromInput } from '../modules/profile/factExtractor.js';

test('extractFactsFromInput extracts Indian colleges, companies, skills, and cities cleanly', () => {
  const facts = extractFactsFromInput({
    rawCvText: `
      B.Tech Computer Science, IIT Madras.
      Software Intern at Flipkart and Razorpay.
      Built services in TypeScript, React, Node.js, Python, and LLMs.
    `,
    quickPitch: 'Excited about AI Agents and Developer Tools in Bengaluru.',
    preferredSectors: ['AI & Agents'],
    preferredCities: ['Bengaluru'],
  });

  assert.deepEqual(facts.education, ['IIT Madras']);
  assert.ok(facts.pastCompanies.includes('Flipkart'));
  assert.ok(facts.pastCompanies.includes('Razorpay'));
  assert.ok(facts.skills.includes('TypeScript'));
  assert.ok(facts.skills.includes('LLMs'));
  assert.ok(facts.interests.includes('AI & Agents'));
  assert.ok(facts.interests.includes('Developer Tools'));
  assert.deepEqual(facts.cities, ['Bengaluru']);
});
