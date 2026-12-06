import { useEffect, useState } from 'react';
import type { EmailVerificationResult, FounderMatch } from '@proofr/shared';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  MailCheck,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../api/client';
import { getLocalFounderById, buildLocalEmailVerification } from '@proofr/shared/localEngine';
import { CommonalityList } from '../components/CommonalityList';
import { FounderAvatar } from '../components/FounderAvatar';
import { ScoreBadge } from '../components/ScoreBadge';

interface FounderProfilePageProps {
  founderId: string;
  onBack: () => void;
  onDraftEmail: (founderId: string) => void;
}

export function FounderProfilePage({
  founderId,
  onBack,
  onDraftEmail,
}: FounderProfilePageProps) {
  const [match, setMatch] = useState<FounderMatch | null>(null);
  const [verification, setVerification] = useState<EmailVerificationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifyingDns, setVerifyingDns] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const localFounder = getLocalFounderById(founderId);
    if (localFounder) {
      setVerification(buildLocalEmailVerification(localFounder));
    }
    setLoading(true);

    api
      .getMatchByFounderId(founderId)
      .then((matchRes) => {
        if (!active) return;
        setMatch(matchRes.match);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load founder profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    // Silently upgrade with live DNS MX check in background without blocking page render
    api
      .verifyFounderEmail(founderId)
      .then((emailRes) => {
        if (active) setVerification(emailRes.verification);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [founderId]);

  async function recheckDns() {
    setVerifyingDns(true);
    try {
      const res = await api.verifyFounderEmail(founderId);
      setVerification(res.verification);
    } finally {
      setVerifyingDns(false);
    }
  }

  if (loading) {
    return (
      <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading founder profile and checking live DNS MX records...
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="card" style={{ padding: 24, color: 'var(--danger)' }}>
        {error ?? 'Founder not found.'}
      </div>
    );
  }

  const { founder } = match;

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 16 }}>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={15} />
          Back to Ranked Founders
        </button>

        <button type="button" className="btn btn-primary" onClick={() => onDraftEmail(founder.id)}>
          Review & Personalize Cold Email
          <ArrowRight size={15} />
        </button>
      </div>

      <div className="card" style={{ padding: 24, marginBottom: 24 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <FounderAvatar name={founder.founderName} sector={founder.sector} size={56} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {founder.founderName}
                </h1>
                <span className="pill pill-neutral">{founder.role}</span>
              </div>
              <div style={{ marginTop: 4, fontSize: 14.5, color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>{founder.startupName}</strong> · {founder.sector} · {founder.stage} ·{' '}
                {founder.city}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <a
              href={founder.publicLinks.website}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
              style={{ height: 36, fontSize: 13, padding: '0 12px' }}
            >
              Website <ExternalLink size={13} />
            </a>
            {founder.publicLinks.linkedin && (
              <a
                href={founder.publicLinks.linkedin}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
                style={{ height: 36, fontSize: 13, padding: '0 12px' }}
              >
                LinkedIn <ExternalLink size={13} />
              </a>
            )}
          </div>
        </div>

        <p style={{ margin: '16px 0', fontSize: 15, color: 'var(--text-secondary)' }}>{founder.oneLiner}</p>
        <ScoreBadge score={match.score} breakdown={match.breakdown} showBreakdown />
      </div>

      <div className="grid-asymmetric">
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Founder Experience & Background</h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
            {founder.founderBio}
          </p>

          <div>
            <div className="label">
              <GraduationCap size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Education
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {founder.education.map((edu) => (
                <span key={edu} className="pill pill-neutral">{edu}</span>
              ))}
            </div>
          </div>

          <div>
            <div className="label">
              <Briefcase size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Past Companies & Labs
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {founder.pastCompanies.map((co) => (
                <span key={co} className="pill pill-neutral">{co}</span>
              ))}
            </div>
          </div>

          <div>
            <div className="label">Focus Areas & Stack</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {founder.skillsAndFocus.map((skill) => (
                <span key={skill} className="pill pill-neutral">{skill}</span>
              ))}
            </div>
          </div>

          <div
            style={{
              padding: 16,
              borderRadius: 8,
              background: 'var(--bg-muted)',
              border: '1px solid var(--border)',
              fontSize: 13,
            }}
          >
            <strong>Why work at {founder.startupName}:</strong> {founder.whyWorkHere}
            <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
              Source: {founder.sourceNote}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>What You Have in Common</h2>
            <CommonalityList items={match.commonalities} detailed />
          </div>

          <div className="card" style={{ padding: 24 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <MailCheck size={17} color="var(--emerald)" />
                Founder Email Discovery & MX Check
              </h2>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ height: 32, fontSize: 12, padding: '0 10px' }}
                onClick={recheckDns}
                disabled={verifyingDns}
              >
                {verifyingDns ? 'Checking...' : 'Re-verify DNS'}
              </button>
            </div>

            {verification && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 13 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {verification.mxFound ? (
                    <span className="pill pill-emerald">
                      <CheckCircle2 size={13} /> MX Active: {verification.mailProvider}
                    </span>
                  ) : (
                    <span className="pill pill-amber">
                      <ShieldAlert size={13} /> Offline / DNS Unresolved
                    </span>
                  )}
                  {verification.hasSpf && <span className="pill pill-neutral">SPF ✓</span>}
                  {verification.hasDmarc && <span className="pill pill-neutral">DMARC ✓</span>}
                </div>

                <div style={{ color: 'var(--text-secondary)' }}>
                  {verification.verificationSummary}
                </div>

                <div>
                  <div className="label">Candidate Corporate Patterns (Pattern-Inferred)</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {verification.candidates.map((cand) => (
                      <div
                        key={cand.address}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 12px',
                          borderRadius: 8,
                          background:
                            cand.address === verification.recommendedAddress
                              ? 'var(--emerald-soft)'
                              : 'var(--bg-muted)',
                          border: '1px solid var(--border)',
                          fontFamily: 'var(--mono)',
                          fontSize: 12,
                        }}
                      >
                        <span>{cand.address}</span>
                        <span style={{ fontFamily: 'var(--font)', color: 'var(--text-secondary)' }}>
                          {cand.confidence}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
