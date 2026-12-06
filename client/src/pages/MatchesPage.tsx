import { useEffect, useState } from 'react';
import type { FounderMatch } from '@proofr/shared';
import { ArrowRight, MapPin, Search, UserCheck } from 'lucide-react';
import { api } from '../api/client';
import { CommonalityList } from '../components/CommonalityList';
import { FounderAvatar } from '../components/FounderAvatar';
import { ScoreBadge } from '../components/ScoreBadge';

interface MatchesPageProps {
  onSelectProfile: (founderId: string) => void;
  onDirectDraft: (founderId: string) => void;
  onEditBackground: () => void;
}

const SECTORS = [
  'All',
  'AI & Agents',
  'Developer Tools',
  'Fintech',
  'SaaS',
  'HealthTech',
  'Consumer',
  'SpaceTech & DeepTech',
  'EV & Climate',
];
const STAGES = ['All', 'Pre-Seed', 'Seed', 'Series A', 'Series B', 'Growth'];
const CITIES = ['All', 'Bengaluru', 'Mumbai', 'Chennai', 'Delhi NCR', 'Hyderabad', 'Pune'];

export function MatchesPage({
  onSelectProfile,
  onDirectDraft,
  onEditBackground,
}: MatchesPageProps) {
  const [matches, setMatches] = useState<FounderMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sector, setSector] = useState('All');
  const [stage, setStage] = useState('All');
  const [city, setCity] = useState('All');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getMatches({ sector, stage, city, q: query.trim() || undefined })
      .then((res) => {
        if (!active) return;
        setMatches(res.matches);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load matches.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sector, stage, city, query]);

  return (
    <div>
      <div className="hero-card">
        <div style={{ flex: '1 1 480px' }}>
          <span className="pill pill-accent" style={{ marginBottom: 10 }}>
            Ranked by Common Ground
          </span>
          <h1 className="hero-title">
            Find the <span className="gradient-text">right founders</span>
          </h1>
          <p style={{ margin: '8px 0 0', fontSize: 14.5, color: 'var(--text-secondary)', maxWidth: 560 }}>
            Indian startup founders ranked by shared alma mater, overlapping skills, prior
            company circles, and sector/city fit.
          </p>
          <div style={{ marginTop: 16 }}>
            <button type="button" className="btn btn-secondary" onClick={onEditBackground}>
              Edit Background
            </button>
          </div>
        </div>

        <img
          src="/images/startup-network.jpg"
          alt="Indian startup founder network illustration"
          style={{
            width: 256,
            height: 150,
            objectFit: 'cover',
            borderRadius: 12,
            border: '1px solid var(--border)',
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
            flexShrink: 0,
          }}
        />
      </div>

      <div
        className="card filter-grid"
        style={{
          padding: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            color="var(--placeholder)"
            style={{ position: 'absolute', left: 12, top: 14 }}
          />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="Search startup, founder, skill, or college..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select className="select" value={sector} onChange={(e) => setSector(e.target.value)}>
          {SECTORS.map((s) => (
            <option key={s} value={s}>
              Sector: {s}
            </option>
          ))}
        </select>

        <select className="select" value={stage} onChange={(e) => setStage(e.target.value)}>
          {STAGES.map((s) => (
            <option key={s} value={s}>
              Stage: {s}
            </option>
          ))}
        </select>

        <select className="select" value={city} onChange={(e) => setCity(e.target.value)}>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              City: {c}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="card" style={{ padding: 16, color: 'var(--danger)' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
          Ranking Indian startup founders for your profile...
        </div>
      ) : matches.length === 0 ? (
        <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
          No startups match these filters. Try widening Sector, Stage, or City.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {matches.map((match, idx) => {
            const { founder } = match;
            return (
              <div key={founder.id} className="card" style={{ overflow: 'hidden' }}>
                <div style={{ padding: 20 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 16,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flex: '1 1 480px' }}>
                      <FounderAvatar name={founder.founderName} sector={founder.sector} size={46} />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontFamily: 'var(--mono)',
                              fontSize: 12,
                              color: 'var(--text-muted)',
                              fontWeight: 600,
                            }}
                          >
                            #{idx + 1}
                          </span>
                          <strong style={{ fontSize: 17 }}>{founder.founderName}</strong>
                          <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                            {founder.role} at <strong style={{ color: 'var(--text-primary)' }}>{founder.startupName}</strong>
                          </span>
                        </div>

                        <div
                          style={{
                            marginTop: 4,
                            fontSize: 12.5,
                            color: 'var(--text-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span>{founder.sector}</span>
                          <span>·</span>
                          <span>{founder.stage}</span>
                          <span>·</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <MapPin size={12} /> {founder.city}
                          </span>
                        </div>

                        <p style={{ margin: '10px 0 0', fontSize: 14, color: 'var(--text-secondary)' }}>
                          {founder.oneLiner}
                        </p>
                      </div>
                    </div>

                    <ScoreBadge score={match.score} />
                  </div>
                </div>

                <div
                  style={{
                    padding: '12px 20px',
                    background: 'var(--bg-subtle)',
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: '1 1 360px' }}>
                    <CommonalityList items={match.commonalities} />
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => onSelectProfile(founder.id)}
                    >
                      <UserCheck size={14} />
                      View Profile
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onDirectDraft(founder.id)}
                    >
                      Draft Email
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
