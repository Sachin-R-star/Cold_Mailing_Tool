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

test('extractFactsFromInput handles degree-before-college, spaced headers, and skips verb sentences in Experience', () => {
  const facts = extractFactsFromInput({
    rawCvText: `
      E D U C A T I O N
      B.Tech in CSE, ABC Institute of Technology (2021 - 2025)

      W O R K  E X P E R I E N C E
      Software Engineer Intern
      Built microservices in Go and Docker for high-throughput queues.
      Backend Developer Intern at NovaStack Systems
      Designed PostgreSQL schemas and GraphQL APIs.
    `,
  });

  assert.ok(facts.education.some((e) => e.includes('ABC Institute of Technology')));
  assert.ok(facts.pastCompanies.includes('NovaStack Systems'));
  assert.equal(
    facts.pastCompanies.some((c) => c.toLowerCase().includes('built microservices')),
    false,
  );
  assert.ok(facts.skills.includes('Go'));
  assert.ok(facts.skills.includes('Docker'));
});

test('extractFactsFromInput accurately extracts Sachin Rajput resume (companies, university, skills, no Microsoft false positive)', () => {
  const facts = extractFactsFromInput({
    rawCvText: `
      Sachin Rajput
      PROFESSIONAL SUMMARY
      Motivated Computer Science student with hands-on experience in software development.

      WORK EXPERIENCES
      |
      •
      Software Devloper | Internship Jun 2026 - Aug 2026
      Pricium.store On-site • Bangalore
      Contributed to a real-world project by testing API responses and correcting errors.
      Technologies / Skills Used : next.js, fastAPI, Python, AWS, microsoft azure, typescript, react.js, proxy servers, Docker
      |
      •
      Global Leadership & System Thinking Trainee | Internship Jul 2025 - Dec 2025
      Rishihood University Remote • Sonipat Haryana
      Passed the System Thinking assessment.
      Technologies / Skills Used : System Thinking, Root Cause Analysis
      |
      •
      Leadership Scholar | Internship Jun 2023 - Aug 2023
      Competitive Mindset Institute Remote • USA
      Completed a technical and leadership-focused project.
      Technologies / Skills Used : Leadership, Communication

      PROJECTS
      Real Time Collaborative WhiteBoard | Vercel Github
      AI Based Campus Navigation System | ElevenLabs Netlify Github

      SKILLS
      Genai : Basics of Machine Learning, Generative AI, OpenAI API, ElevenLabs
      Databases : MongoDB
      Languages : English, Hindi
      Tools & Platforms : Git, GitHub, VS Code, AWS (Foundations), Kubernetes, Docker
      Web Technologies : React.js, Node.js, Express.js, Tailwind CSS, Socket.IO, REST APIs
      Programming Languages : Java, C++, C, Objective-C

      EDUCATIONS
      Dr. A.P.J. Abdul Kalam Technical University | Lucknow, UP Oct 2023 - Oct 2027
      B.Tech in Computer Science and Engineering CGPA : 7.6/10
    `,
  });

  assert.deepEqual(facts.education, ['Dr. A.P.J. Abdul Kalam Technical University']);
  assert.deepEqual(facts.pastCompanies, [
    'Pricium.store',
    'Rishihood University',
    'Competitive Mindset Institute',
  ]);
  assert.equal(facts.pastCompanies.includes('Microsoft'), false);
  assert.equal(facts.skills.includes('English'), false);
  assert.equal(facts.skills.includes('Hindi'), false);
  assert.ok(facts.skills.includes('Python'));
  assert.ok(facts.skills.includes('TypeScript'));
  assert.ok(facts.skills.includes('FastAPI'));
  assert.ok(facts.cities.includes('Bengaluru'));
});
