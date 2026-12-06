import fs from 'node:fs/promises';
import path from 'node:path';
import type { OutreachRecord, UserProfile } from '@proofr/shared';
import { config } from '../config.js';

interface AppState {
  profile: UserProfile | null;
  outreach: OutreachRecord[];
}

const STATE_FILE = path.join(config.runtimeDataDir, 'app-state.json');

const DEFAULT_STATE: AppState = {
  profile: null,
  outreach: [],
};

/**
 * Lightweight JSON-file repository.
 * Encapsulating persistence behind these small helper functions makes it trivial
 * to swap to SQLite or Postgres later without touching any feature module.
 */
async function readState(): Promise<AppState> {
  try {
    const raw = await fs.readFile(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      profile: parsed.profile ?? null,
      outreach: Array.isArray(parsed.outreach) ? parsed.outreach : [],
    };
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ...DEFAULT_STATE };
    }
    throw err;
  }
}

async function writeState(state: AppState): Promise<void> {
  await fs.mkdir(config.runtimeDataDir, { recursive: true });
  await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

export async function getSavedProfile(): Promise<UserProfile | null> {
  const state = await readState();
  return state.profile;
}

export async function saveProfile(profile: UserProfile): Promise<UserProfile> {
  const state = await readState();
  state.profile = profile;
  await writeState(state);
  return profile;
}

export async function listOutreachRecords(): Promise<OutreachRecord[]> {
  const state = await readState();
  return [...state.outreach].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export async function saveOutreachRecord(record: OutreachRecord): Promise<OutreachRecord> {
  const state = await readState();
  const idx = state.outreach.findIndex((item) => item.id === record.id);
  if (idx >= 0) {
    state.outreach[idx] = record;
  } else {
    state.outreach.unshift(record);
  }
  await writeState(state);
  return record;
}

export async function updateOutreachRecord(
  id: string,
  patch: Partial<Pick<OutreachRecord, 'status' | 'notes' | 'subject' | 'body'>>,
): Promise<OutreachRecord | null> {
  const state = await readState();
  const existing = state.outreach.find((item) => item.id === id);
  if (!existing) return null;

  const updated: OutreachRecord = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  };

  state.outreach = state.outreach.map((item) => (item.id === id ? updated : item));
  await writeState(state);
  return updated;
}

export async function deleteOutreachRecord(id: string): Promise<boolean> {
  const state = await readState();
  const next = state.outreach.filter((item) => item.id !== id);
  if (next.length === state.outreach.length) return false;
  state.outreach = next;
  await writeState(state);
  return true;
}
