import { useEffect, useState } from 'react';
import type { FounderMatch } from '@proofr/shared';
import { ArrowRight, MapPin, Search, UserCheck } from 'lucide-react';
import { api } from '../api/client';
import { CommonalityList } from '../components/CommonalityList';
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
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 16,
          marginBottom: 20,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 26, letterSpacing: '-0.02em' }}>
            Step 2 · Find the right founders
          </h1>
          <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
            Indian startup founders ranked by shared alma mater, overlapping skills, prior
            company circles, and sector/city fit.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onEditBackground}>
          Edit Background
        </button>
      </div>

      <div
        className="card"
        style={{
          padding: 14,
          marginBottom: 20,
          display: 'grid',
          gridTemplateColumns: '2fr 1fr 1fr 1fr',
          gap: 10,
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            color="var(--text-muted)"
            style={{ position: 'absolute', left: 11, top: 12 }}
          />
          <input
            className="input"
            style={{ paddingLeft: 34 }}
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
        <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
          Ranking Indian startup founders for your profile...
        </div>
      ) : matches.length === 0 ? (
        <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
          No startups match these filters. Try widening Sector, Stage, or City.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {matches.map((match, idx) => {
            const { founder } = match;
            return (
              <div
                key={founder.id}
                className="card"
                style={{
                  padding: 18,
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 18,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <div style={{ flex: '1 1 520px', minWidth: 260 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontFamily: 'var(--mono)',
                        fontSize: 12,
                        color: 'var(--text-muted)',
                        fontWeight: 700,
                      }}
                    >
                      #{idx + 1}
                    </span>
                    <strong style={{ fontSize: 17 }}>{founder.founderName}</strong>
                    <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                      {founder.role} @ <strong>{founder.startupName}</strong>
                    </span>
                    <span className="pill pill-neutral">{founder.sector}</span>
                    <span className="pill pill-neutral">{founder.stage}</span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 12,
                        color: 'var(--text-muted)',
                      }}
                    >
                      <MapPin size={12} /> {founder.city}
                    </span>
                  </div>

                  <p style={{ margin: '8px 0 10px', fontSize: 14, color: 'var(--text-secondary)' }}>
                    {founder.oneLiner}
                  </p>

                  <CommonalityList items={match.commonalities} />
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: 10,
                  }}
                >
                  <ScoreBadge score={match.score} />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => onSelectProfile(founder.id)}
                    >
                      <UserCheck size={15} />
                      View Profile
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onDirectDraft(founder.id)}
                    >
                      Draft Email
                      <ArrowRight size={15} />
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
