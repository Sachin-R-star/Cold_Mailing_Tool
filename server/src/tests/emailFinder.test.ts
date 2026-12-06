import assert from 'node:assert/strict';
import test from 'node:test';
import { generateEmailCandidates } from '../modules/emailFinder/emailPatterns.js';

test('generateEmailCandidates builds ranked corporate permutations without protocols', () => {
  const candidates = generateEmailCandidates('Soham Ganatra', 'https://www.composio.dev');

  assert.equal(candidates[0]?.address, 'soham@composio.dev');
  assert.equal(candidates[0]?.confidence, 'High');
  assert.ok(candidates.some((c) => c.address === 'soham.ganatra@composio.dev'));
  assert.ok(candidates.some((c) => c.address === 'sganatra@composio.dev'));
});
