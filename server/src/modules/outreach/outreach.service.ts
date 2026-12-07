import crypto from 'node:crypto';
import type {
  EmailAngle,
  OutreachRecord,
  OutreachStatus,
  StartupFounderRecord,
} from '@proofr/shared';
import {
  deleteOutreachRecord,
  listOutreachRecords,
  saveOutreachRecord,
  updateOutreachRecord,
} from '../../data/store.js';
import { getFounderById } from '../startups/startups.service.js';
import { sendSafeTestEmail } from './emailSender.js';

export interface CreateTestSendInput {
  founderId: string;
  testRecipientEmail: string;
  targetInferredEmail: string;
  angle: EmailAngle;
  subject: string;
  body: string;
  saveAsDraftOnly?: boolean;
  founder?: StartupFounderRecord;
}

export async function getAllOutreach(): Promise<OutreachRecord[]> {
  return listOutreachRecords();
}

export async function createOrSendOutreach(
  input: CreateTestSendInput,
): Promise<OutreachRecord> {
  const founder = getFounderById(input.founderId, input.founder ? [input.founder] : []);
  if (!founder) {
    throw new Error(`Founder "${input.founderId}" not found.`);
  }

  const now = new Date();
  const followUpDate = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);

  if (input.saveAsDraftOnly) {
    const draftRecord: OutreachRecord = {
      id: crypto.randomUUID(),
      founderId: founder.id,
      founderName: founder.founderName,
      startupName: founder.startupName,
      role: founder.role,
      targetInferredEmail: input.targetInferredEmail || founder.inferredEmailPattern,
      testRecipientEmail: input.testRecipientEmail || 'draft@local',
      angle: input.angle,
      subject: input.subject.trim(),
      body: input.body.trim(),
      status: 'Drafted',
      notes: 'Saved as draft for review.',
      followUpDueAt: followUpDate.toISOString(),
      deliveryMode: 'local_outbox',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    return saveOutreachRecord(draftRecord);
  }

  const sendResult = await sendSafeTestEmail({
    testRecipientEmail: input.testRecipientEmail,
    intendedFounderName: founder.founderName,
    intendedStartupName: founder.startupName,
    intendedFounderEmail: input.targetInferredEmail || founder.inferredEmailPattern,
    subject: input.subject,
    body: input.body,
  });

  const record: OutreachRecord = {
    id: crypto.randomUUID(),
    founderId: founder.id,
    founderName: founder.founderName,
    startupName: founder.startupName,
    role: founder.role,
    targetInferredEmail: input.targetInferredEmail || founder.inferredEmailPattern,
    testRecipientEmail: input.testRecipientEmail.trim(),
    angle: input.angle,
    subject: input.subject.trim(),
    body: input.body.trim(),
    status: 'Test Sent',
    notes: `Test send delivered via ${sendResult.deliveryMode}.`,
    followUpDueAt: followUpDate.toISOString(),
    previewUrl: sendResult.previewUrl,
    deliveryMode: sendResult.deliveryMode,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  return saveOutreachRecord(record);
}

export async function patchOutreach(
  id: string,
  patch: { status?: OutreachStatus; notes?: string },
): Promise<OutreachRecord | null> {
  return updateOutreachRecord(id, patch);
}

export async function removeOutreach(id: string): Promise<boolean> {
  return deleteOutreachRecord(id);
}
