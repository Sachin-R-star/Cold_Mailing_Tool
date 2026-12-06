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

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: options?.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  getProfile: () => request<{ profile: UserProfile | null }>('/api/profile'),

  parseCvFile: (file: File) => {
    const formData = new FormData();
    formData.append('cv', file);
    return request<{ rawCvText: string; extractedFacts: ExtractedFacts; fileName: string }>(
      '/api/profile/parse-cv',
      { method: 'POST', body: formData },
    );
  },

  saveProfile: (
    payload: Omit<UserProfile, 'id' | 'updatedAt' | 'extractedFacts'> & {
      extractedFacts?: ExtractedFacts;
    },
  ) =>
    request<{ profile: UserProfile }>('/api/profile', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getStartups: () =>
    request<{
      startups: StartupFounderRecord[];
      metadata: { totalCount: number; cities: string[]; sectors: string[]; stages: string[] };
    }>('/api/startups'),

  getMatches: (params?: { sector?: string; stage?: string; city?: string; q?: string }) => {
    const search = new URLSearchParams();
    if (params?.sector && params.sector !== 'All') search.set('sector', params.sector);
    if (params?.stage && params.stage !== 'All') search.set('stage', params.stage);
    if (params?.city && params.city !== 'All') search.set('city', params.city);
    if (params?.q) search.set('q', params.q);
    const qs = search.toString();
    return request<{ matches: FounderMatch[]; profile: UserProfile }>(
      `/api/matches${qs ? `?${qs}` : ''}`,
    );
  },

  getMatchByFounderId: (founderId: string) =>
    request<{ match: FounderMatch }>(`/api/matches/${encodeURIComponent(founderId)}`),

  verifyFounderEmail: (founderId: string) =>
    request<{ verification: EmailVerificationResult }>(
      `/api/email-finder/${encodeURIComponent(founderId)}`,
    ),

  generateDraft: (founderId: string, angle: EmailAngle) =>
    request<{ draft: GeneratedEmailDraft; match: FounderMatch }>('/api/email-writer/draft', {
      method: 'POST',
      body: JSON.stringify({ founderId, angle }),
    }),

  listOutreach: () => request<{ records: OutreachRecord[] }>('/api/outreach'),

  sendTestOrSaveDraft: (payload: {
    founderId: string;
    testRecipientEmail: string;
    targetInferredEmail: string;
    angle: EmailAngle;
    subject: string;
    body: string;
    saveAsDraftOnly?: boolean;
  }) =>
    request<{ record: OutreachRecord }>('/api/outreach/send-test', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOutreach: (id: string, patch: { status?: OutreachStatus; notes?: string }) =>
    request<{ record: OutreachRecord }>(`/api/outreach/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteOutreach: (id: string) =>
    request<{ ok: boolean }>(`/api/outreach/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
