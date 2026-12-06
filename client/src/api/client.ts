import type {
  EmailAngle,
  EmailVerificationResult,
  ExtractedFacts,
  FounderMatch,
  GeneratedEmailDraft,
  OutreachRecord,
  OutreachStatus,
  StartupFounderRecord,
  UserProfile,
} from '@proofr/shared';
import {
  buildLocalEmailVerification,
  filterLocalStartups,
  generateDraftLocally,
  getLocalFounderById,
  rankFoundersLocally,
  scoreFounderLocally,
} from '@proofr/shared/localEngine';

function isServerUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : '';
  return (
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('FUNCTION_INVOCATION_FAILED') ||
    msg.includes('Failed to fetch')
  );
}

const PROFILE_STORAGE_KEY = 'founderreach_profile_v1';
const OUTREACH_STORAGE_KEY = 'founderreach_outreach_v1';

export function getCachedProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function setCachedProfile(profile: UserProfile | null): void {
  try {
    if (profile) {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function getCachedOutreach(): OutreachRecord[] {
  try {
    const raw = localStorage.getItem(OUTREACH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OutreachRecord[]) : [];
  } catch {
    return [];
  }
}

export function setCachedOutreach(records: OutreachRecord[]): void {
  try {
    localStorage.setItem(OUTREACH_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: options?.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...options,
  });

  const rawText = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }

  if (!res.ok) {
    const snippet = rawText ? rawText.replace(/\s+/g, ' ').slice(0, 160) : '';
    const message =
      (typeof data.error === 'string' && data.error) ||
      (snippet && !snippet.startsWith('<') ? `${res.status}: ${snippet}` : `Request failed (${res.status})`);
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  getProfile: () => request<{ profile: UserProfile | null }>('/api/profile'),

  extractFactsFromText: (rawCvText: string) =>
    request<{ rawCvText: string; extractedFacts: ExtractedFacts }>('/api/profile/extract-facts', {
      method: 'POST',
      body: JSON.stringify({ rawCvText }),
    }),

  parseCvFile: (file: File) => {
    const formData = new FormData();
    formData.append('cv', file);
    return request<{ rawCvText: string; extractedFacts: ExtractedFacts; fileName: string }>(
      '/api/profile/parse-cv',
      { method: 'POST', body: formData },
    );
  },

  saveProfile: async (
    payload: Omit<UserProfile, 'id' | 'updatedAt' | 'extractedFacts'> & {
      extractedFacts?: ExtractedFacts;
    },
  ) => {
    try {
      const res = await request<{ profile: UserProfile }>('/api/profile', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setCachedProfile(res.profile);
      return res;
    } catch (err) {
      // Only fall back to localStorage on 5xx / network errors; rethrow 4xx validation errors
      const msg = err instanceof Error ? err.message : '';
      if (msg && !msg.includes('500') && !msg.includes('FUNCTION_INVOCATION_FAILED') && !msg.includes('Failed to fetch')) {
        throw err;
      }
      const fallbackProfile: UserProfile = {
        id: 'active-user',
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        currentRole: payload.currentRole.trim(),
        targetRole: payload.targetRole.trim(),
        targetRoles: payload.targetRoles,
        preferredSectors: payload.preferredSectors,
        preferredStages: payload.preferredStages,
        preferredCities: payload.preferredCities,
        quickPitch: payload.quickPitch.trim(),
        rawCvText: payload.rawCvText.trim(),
        extractedFacts: payload.extractedFacts ?? {
          education: [],
          pastCompanies: [],
          skills: [],
          interests: [],
          cities: [],
        },
        updatedAt: new Date().toISOString(),
      };
      setCachedProfile(fallbackProfile);
      return { profile: fallbackProfile };
    }
  },

  getStartups: () =>
    request<{
      startups: StartupFounderRecord[];
      metadata: { totalCount: number; cities: string[]; sectors: string[]; stages: string[] };
    }>('/api/startups'),

  getMatches: async (params?: { sector?: string; stage?: string; city?: string; q?: string }) => {
    const cachedProfile = getCachedProfile();
    try {
      if (cachedProfile) {
        return await request<{ matches: FounderMatch[]; profile: UserProfile }>('/api/matches', {
          method: 'POST',
          body: JSON.stringify({
            profile: cachedProfile,
            sector: params?.sector,
            stage: params?.stage,
            city: params?.city,
            q: params?.q,
          }),
        });
      }

      const search = new URLSearchParams();
      if (params?.sector && params.sector !== 'All') search.set('sector', params.sector);
      if (params?.stage && params.stage !== 'All') search.set('stage', params.stage);
      if (params?.city && params.city !== 'All') search.set('city', params.city);
      if (params?.q) search.set('q', params.q);
      const qs = search.toString();
      return await request<{ matches: FounderMatch[]; profile: UserProfile }>(
        `/api/matches${qs ? `?${qs}` : ''}`,
      );
    } catch (err) {
      if (cachedProfile && isServerUnavailableError(err)) {
        const startups = filterLocalStartups(params ?? {});
        return { matches: rankFoundersLocally(cachedProfile, startups), profile: cachedProfile };
      }
      throw err;
    }
  },

  getMatchByFounderId: async (founderId: string) => {
    const cachedProfile = getCachedProfile();
    try {
      if (cachedProfile) {
        return await request<{ match: FounderMatch }>(`/api/matches/${encodeURIComponent(founderId)}`, {
          method: 'POST',
          body: JSON.stringify({ profile: cachedProfile }),
        });
      }
      return await request<{ match: FounderMatch }>(`/api/matches/${encodeURIComponent(founderId)}`);
    } catch (err) {
      const founder = getLocalFounderById(founderId);
      if (cachedProfile && founder && isServerUnavailableError(err)) {
        return { match: scoreFounderLocally(cachedProfile, founder) };
      }
      throw err;
    }
  },

  verifyFounderEmail: async (founderId: string) => {
    try {
      return await request<{ verification: EmailVerificationResult }>(
        `/api/email-finder/${encodeURIComponent(founderId)}`,
      );
    } catch (err) {
      const founder = getLocalFounderById(founderId);
      if (founder && isServerUnavailableError(err)) {
        return { verification: buildLocalEmailVerification(founder) };
      }
      throw err;
    }
  },

  generateDraft: async (founderId: string, angle: EmailAngle) => {
    const cachedProfile = getCachedProfile();
    try {
      return await request<{ draft: GeneratedEmailDraft; match: FounderMatch }>('/api/email-writer/draft', {
        method: 'POST',
        body: JSON.stringify({ founderId, angle, profile: cachedProfile ?? undefined }),
      });
    } catch (err) {
      const founder = getLocalFounderById(founderId);
      if (cachedProfile && founder && isServerUnavailableError(err)) {
        const match = scoreFounderLocally(cachedProfile, founder);
        return { draft: generateDraftLocally(cachedProfile, match, angle), match };
      }
      throw err;
    }
  },

  listOutreach: () => request<{ records: OutreachRecord[] }>('/api/outreach'),

  sendTestOrSaveDraft: async (payload: {
    founderId: string;
    testRecipientEmail: string;
    targetInferredEmail: string;
    angle: EmailAngle;
    subject: string;
    body: string;
    saveAsDraftOnly?: boolean;
  }) => {
    try {
      const res = await request<{ record: OutreachRecord }>('/api/outreach/send-test', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const next = [res.record, ...getCachedOutreach().filter((r) => r.id !== res.record.id)];
      setCachedOutreach(next);
      return res;
    } catch (err) {
      const founder = getLocalFounderById(payload.founderId);
      if (!founder || !isServerUnavailableError(err)) {
        throw err;
      }

      if (!payload.saveAsDraftOnly) {
        const recipientDomain = payload.testRecipientEmail.split('@')[1]?.toLowerCase() ?? '';
        const founderDomains = new Set(filterLocalStartups({}).map((s) => s.domain.toLowerCase()));
        if (
          payload.testRecipientEmail.toLowerCase() === payload.targetInferredEmail.toLowerCase() ||
          founderDomains.has(recipientDomain)
        ) {
          throw new Error(
            `Blocked by Assignment Safe Mode: "${payload.testRecipientEmail}" belongs to a startup founder domain. Enter your own personal test email address instead.`,
          );
        }
      }

      const now = new Date();
      const followUp = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);
      const record: OutreachRecord = {
        id: crypto.randomUUID(),
        founderId: founder.id,
        founderName: founder.founderName,
        startupName: founder.startupName,
        role: founder.role,
        targetInferredEmail: payload.targetInferredEmail || founder.inferredEmailPattern,
        testRecipientEmail: payload.testRecipientEmail || 'draft@local',
        angle: payload.angle,
        subject: payload.subject.trim(),
        body: payload.body.trim(),
        status: payload.saveAsDraftOnly ? 'Drafted' : 'Test Sent',
        notes: payload.saveAsDraftOnly
          ? 'Saved as draft for review.'
          : 'Test send logged locally (local_outbox).',
        followUpDueAt: followUp.toISOString(),
        deliveryMode: 'local_outbox',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      setCachedOutreach([record, ...getCachedOutreach()]);
      return { record };
    }
  },

  updateOutreach: async (id: string, patch: { status?: OutreachStatus; notes?: string }) => {
    try {
      const res = await request<{ record: OutreachRecord }>(`/api/outreach/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setCachedOutreach(
        getCachedOutreach().map((r) => (r.id === id ? res.record : r)),
      );
      return res;
    } catch (err) {
      // If serverless cold-started and lost /tmp record, update browser cache cleanly
      const cached = getCachedOutreach().find((r) => r.id === id);
      if (cached) {
        const updated: OutreachRecord = { ...cached, ...patch, updatedAt: new Date().toISOString() };
        setCachedOutreach(getCachedOutreach().map((r) => (r.id === id ? updated : r)));
        return { record: updated };
      }
      throw err;
    }
  },

  deleteOutreach: async (id: string) => {
    setCachedOutreach(getCachedOutreach().filter((r) => r.id !== id));
    try {
      return await request<{ ok: boolean }>(`/api/outreach/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch {
      return { ok: true };
    }
  },
};
