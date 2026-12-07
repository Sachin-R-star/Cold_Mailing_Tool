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
  discoverLocalFallbackStartups,
  filterLocalStartups,
  generateDraftLocally,
  getLocalFounderById,
  polishEmailLocally,
  rankFoundersLocally,
  scoreFounderLocally,
} from '@proofr/shared/localEngine';

function isServerUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : '';
  const name = err instanceof Error ? err.name : '';
  return (
    name === 'AbortError' ||
    msg.includes('aborted') ||
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('404') ||
    msg.includes('FUNCTION_INVOCATION_FAILED') ||
    msg.includes('Failed to fetch') ||
    msg.includes('not found')
  );
}

const PROFILE_STORAGE_KEY = 'founderreach_profile_v1';
const OUTREACH_STORAGE_KEY = 'founderreach_outreach_v1';
const DISCOVERED_STARTUPS_KEY = 'founderreach_discovered_startups_v1';

export function getDiscoveredStartups(): StartupFounderRecord[] {
  try {
    const raw = localStorage.getItem(DISCOVERED_STARTUPS_KEY);
    return raw ? (JSON.parse(raw) as StartupFounderRecord[]) : [];
  } catch {
    return [];
  }
}

export function addDiscoveredStartups(items: StartupFounderRecord[]): StartupFounderRecord[] {
  const existing = getDiscoveredStartups();
  const byDomain = new Map<string, StartupFounderRecord>();
  for (const s of existing) byDomain.set(s.domain.toLowerCase(), s);
  for (const s of items) byDomain.set(s.domain.toLowerCase(), s);
  const merged = Array.from(byDomain.values());
  try {
    localStorage.setItem(DISCOVERED_STARTUPS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
  return merged;
}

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

async function request<T>(url: string, options?: RequestInit, timeoutMs = 4500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(url, {
      headers: options?.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
      signal: controller.signal,
      ...options,
    });
  } finally {
    window.clearTimeout(timer);
  }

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
    const immediateProfile: UserProfile = {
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

    // Save locally immediately so navigation to Step 2 is 0ms instant, and sync server in background
    setCachedProfile(immediateProfile);
    void request<{ profile: UserProfile }>('/api/profile', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
      .then((res) => setCachedProfile(res.profile))
      .catch(() => {});

    return { profile: immediateProfile };
  },

  getStartups: () =>
    request<{
      startups: StartupFounderRecord[];
      metadata: { totalCount: number; cities: string[]; sectors: string[]; stages: string[] };
    }>('/api/startups'),

  discoverStartupsWithGroq: async (params: {
    query?: string;
    sector?: string;
    stage?: string;
    city?: string;
    companySize?: string;
    establishedYearBand?: string;
  }) => {
    const existingDomains = [
      ...filterLocalStartups({}).map((s) => s.domain),
      ...getDiscoveredStartups().map((s) => s.domain),
    ];
    try {
      const res = await request<{
        startups: StartupFounderRecord[];
        source: 'groq' | 'local';
        message: string;
      }>(
        '/api/startups/discover',
        {
          method: 'POST',
          body: JSON.stringify({ ...params, existingDomains }),
        },
        15000,
      );
      if (res.startups.length > 0) {
        addDiscoveredStartups(res.startups);
        return res;
      }
      // If server had no GROQ_API_KEY configured, load extended local startup pool seamlessly
      const fallback = discoverLocalFallbackStartups({ ...params, existingDomains });
      if (fallback.length > 0) {
        addDiscoveredStartups(fallback);
        return {
          startups: fallback,
          source: 'local' as const,
          message: `Added ${fallback.length} more Indian startups & founder emails from the extended directory.`,
        };
      }
      return res;
    } catch {
      const fallback = discoverLocalFallbackStartups({ ...params, existingDomains });
      if (fallback.length > 0) {
        addDiscoveredStartups(fallback);
        return {
          startups: fallback,
          source: 'local' as const,
          message: `Added ${fallback.length} more Indian startups & founder emails from the extended directory.`,
        };
      }
      return {
        startups: [],
        source: 'local' as const,
        message: 'All curated + extended startups are already loaded.',
      };
    }
  },

  getMatches: async (params?: {
    sector?: string;
    stage?: string;
    city?: string;
    companySize?: string;
    establishedYearBand?: string;
    q?: string;
  }) => {
    const cachedProfile = getCachedProfile();
    const extraStartups = getDiscoveredStartups();
    if (cachedProfile) {
      // Pure deterministic matching: compute instantly in <1ms with zero network wait
      const startups = filterLocalStartups({ ...(params ?? {}), extraStartups });
      return { matches: rankFoundersLocally(cachedProfile, startups), profile: cachedProfile };
    }

    const search = new URLSearchParams();
    if (params?.sector && params.sector !== 'All') search.set('sector', params.sector);
    if (params?.stage && params.stage !== 'All') search.set('stage', params.stage);
    if (params?.city && params.city !== 'All') search.set('city', params.city);
    if (params?.companySize && params.companySize !== 'All') {
      search.set('companySize', params.companySize);
    }
    if (params?.establishedYearBand && params.establishedYearBand !== 'All') {
      search.set('establishedYearBand', params.establishedYearBand);
    }
    if (params?.q) search.set('q', params.q);
    const qs = search.toString();
    return request<{ matches: FounderMatch[]; profile: UserProfile }>(
      `/api/matches${qs ? `?${qs}` : ''}`,
    );
  },

  getMatchByFounderId: async (founderId: string) => {
    const cachedProfile = getCachedProfile();
    const localFounder = getLocalFounderById(founderId, getDiscoveredStartups());
    if (cachedProfile && localFounder) {
      return { match: scoreFounderLocally(cachedProfile, localFounder) };
    }
    return request<{ match: FounderMatch }>(`/api/matches/${encodeURIComponent(founderId)}`);
  },

  verifyFounderEmail: async (founderId: string) => {
    const founder = getLocalFounderById(founderId, getDiscoveredStartups());
    try {
      return await request<{ verification: EmailVerificationResult }>(
        `/api/email-finder/${encodeURIComponent(founderId)}`,
        undefined,
        2200,
      );
    } catch {
      if (founder) {
        return { verification: buildLocalEmailVerification(founder) };
      }
      throw new Error(`Founder "${founderId}" not found.`);
    }
  },

  generateDraft: async (founderId: string, angle: EmailAngle) => {
    const cachedProfile = getCachedProfile();
    const localFounder = getLocalFounderById(founderId, getDiscoveredStartups());
    try {
      return await request<{ draft: GeneratedEmailDraft; match: FounderMatch }>(
        '/api/email-writer/draft',
        {
          method: 'POST',
          body: JSON.stringify({
            founderId,
            angle,
            profile: cachedProfile ?? undefined,
            founder: localFounder ?? undefined,
          }),
        },
        7500,
      );
    } catch {
      if (cachedProfile && localFounder) {
        const match = scoreFounderLocally(cachedProfile, localFounder);
        return { draft: generateDraftLocally(cachedProfile, match, angle), match };
      }
      throw new Error(`Failed to draft email for "${founderId}".`);
    }
  },

  polishEmail: async (params: {
    founderId: string;
    subject: string;
    body: string;
    mode: 'polish' | 'shorten' | 'formal' | 'casual';
    instruction?: string;
  }): Promise<{ subject: string; body: string; source: 'ai' | 'local' }> => {
    const cachedProfile = getCachedProfile();
    const localFounder = getLocalFounderById(params.founderId, getDiscoveredStartups());
    try {
      return await request<{ subject: string; body: string; source: 'ai' | 'local' }>(
        '/api/email-writer/polish',
        {
          method: 'POST',
          body: JSON.stringify({
            ...params,
            profile: cachedProfile ?? undefined,
            founder: localFounder ?? undefined,
          }),
        },
        8500,
      );
    } catch {
      const polished = polishEmailLocally({
        subject: params.subject,
        body: params.body,
        mode: params.mode,
        founderName: localFounder?.founderName,
        userName: cachedProfile?.fullName,
      });
      return { ...polished, source: 'local' };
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
    const localFounder = getLocalFounderById(payload.founderId, getDiscoveredStartups());
    try {
      const res = await request<{ record: OutreachRecord }>('/api/outreach/send-test', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          founder: localFounder ?? undefined,
        }),
      });
      const next = [res.record, ...getCachedOutreach().filter((r) => r.id !== res.record.id)];
      setCachedOutreach(next);
      return res;
    } catch (err) {
      const founder = localFounder;
      if (!founder) {
        throw err;
      }
      if (!payload.saveAsDraftOnly && !isServerUnavailableError(err)) {
        throw err;
      }
      if (!payload.subject.trim() || !payload.body.trim()) {
        throw err;
      }

      if (!payload.saveAsDraftOnly) {
        const recipientDomain = payload.testRecipientEmail.split('@')[1]?.toLowerCase() ?? '';
        const founderDomains = new Set(
          filterLocalStartups({ extraStartups: getDiscoveredStartups() }).map((s) =>
            s.domain.toLowerCase(),
          ),
        );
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
