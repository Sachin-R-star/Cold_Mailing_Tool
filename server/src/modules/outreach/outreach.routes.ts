import { Router } from 'express';
import type { EmailAngle, OutreachStatus } from '@proofr/shared';
import {
  createOrSendOutreach,
  getAllOutreach,
  patchOutreach,
  removeOutreach,
} from './outreach.service.js';

export const outreachRouter = Router();

const VALID_STATUSES: OutreachStatus[] = [
  'Drafted',
  'Test Sent',
  'Sent',
  'Replied',
  'Coffee Chat Scheduled',
  'No Response',
];

outreachRouter.get('/', async (_req, res) => {
  const records = await getAllOutreach();
  res.json({ records });
});

outreachRouter.post('/send-test', async (req, res) => {
  try {
    const body = req.body as {
      founderId?: string;
      testRecipientEmail?: string;
      targetInferredEmail?: string;
      angle?: EmailAngle;
      subject?: string;
      body?: string;
      saveAsDraftOnly?: boolean;
      founder?: import('@proofr/shared').StartupFounderRecord;
    };

    if (!body.founderId || !body.subject?.trim() || !body.body?.trim()) {
      res.status(400).json({ error: 'founderId, subject, and body are required.' });
      return;
    }

    const record = await createOrSendOutreach({
      founderId: body.founderId,
      testRecipientEmail: body.testRecipientEmail ?? '',
      targetInferredEmail: body.targetInferredEmail ?? '',
      angle: body.angle ?? 'builder',
      subject: body.subject,
      body: body.body,
      saveAsDraftOnly: body.saveAsDraftOnly,
      founder: body.founder,
    });

    res.status(201).json({ record });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to process test outreach.',
    });
  }
});

outreachRouter.patch('/:id', async (req, res) => {
  const { status, notes } = req.body as { status?: OutreachStatus; notes?: string };

  if (status && !VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: `Invalid status "${status}".` });
    return;
  }

  const updated = await patchOutreach(req.params.id, { status, notes });
  if (!updated) {
    res.status(404).json({ error: `Outreach record "${req.params.id}" not found.` });
    return;
  }

  res.json({ record: updated });
});

outreachRouter.delete('/:id', async (req, res) => {
  const removed = await removeOutreach(req.params.id);
  if (!removed) {
    res.status(404).json({ error: `Outreach record "${req.params.id}" not found.` });
    return;
  }
  res.json({ ok: true });
});
