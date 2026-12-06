import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { emailFinderRouter } from './modules/emailFinder/emailFinder.routes.js';
import { emailWriterRouter } from './modules/emailWriter/emailWriter.routes.js';
import { matchingRouter } from './modules/matching/matching.routes.js';
import { outreachRouter } from './modules/outreach/outreach.routes.js';
import { profileRouter } from './modules/profile/profile.routes.js';
import { startupsRouter } from './modules/startups/startups.routes.js';

const app = express();

app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    assignmentSafeMode: config.assignmentSafeMode,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/profile', profileRouter);
app.use('/api/startups', startupsRouter);
app.use('/api/matches', matchingRouter);
app.use('/api/email-finder', emailFinderRouter);
app.use('/api/email-writer', emailWriterRouter);
app.use('/api/outreach', outreachRouter);

app.listen(config.port, () => {
  console.log(
    `[server] Proofr Outreach API listening on http://localhost:${config.port} (Safe Mode: ${config.assignmentSafeMode})`,
  );
});
