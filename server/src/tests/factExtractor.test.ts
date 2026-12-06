import assert from 'node:assert/strict';
import test from 'node:test';
import { extractFactsFromInput } from '../modules/profile/factExtractor.js';

test('extractFactsFromInput extracts Indian colleges, companies, skills, and cities cleanly', () => {
  const facts = extractFactsFromInput({
    rawCvText: `
      Education
      B.Tech Computer Science, IIT Madras (2020 - 2024)

      Experience
      Software Intern at Flipkart (May 2023 - Aug 2023)
      Backend Intern | Razorpay | Bengaluru

      Skills
      TypeScript, React, Node.js, Python, LLMs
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

test('extractFactsFromInput parses unlisted universities & startups and ignores project mentions in pastCompanies', () => {
  const facts = extractFactsFromInput({
    rawCvText: `
      Rohan Verma
      Bengaluru, India

      EDUCATION
      Galgotias University, Greater Noida
      B.Tech in Computer Science & Engineering (2021 - 2025) | CGPA: 8.7/10

      EXPERIENCE
      Full Stack Developer Intern | Kodo FinTech Labs | May 2024 - Aug 2024
      - Built REST APIs in FastAPI and PostgreSQL.

      Software Engineering Intern at Zepto
      - Worked on React Native checkout flows.

      PROJECTS
      Flipkart Clone E-Commerce App
      - Built using Next.js, Tailwind CSS, MongoDB, and Docker.

      TECHNICAL SKILLS
      Languages: TypeScript, Python, SQL
      Frameworks: Next.js, FastAPI, Tailwind CSS
    `,
  });

  assert.ok(facts.education.some((e) => e.includes('Galgotias University')));
  assert.ok(facts.pastCompanies.includes('Kodo FinTech Labs'));
  assert.ok(facts.pastCompanies.includes('Zepto'));
  // Project mention ("Flipkart Clone") must NOT be misclassified as a past company!
  assert.equal(facts.pastCompanies.includes('Flipkart'), false);
  assert.ok(facts.skills.includes('FastAPI'));
  assert.ok(facts.skills.includes('Tailwind CSS'));
  assert.ok(facts.skills.includes('Next.js'));
  assert.ok(facts.cities.includes('Bengaluru'));
});
