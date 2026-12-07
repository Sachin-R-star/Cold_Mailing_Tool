import { useEffect, useMemo, useState } from 'react';
import type { FounderMatch } from '@proofr/shared';
import {
  ArrowRight,
  Building2,
  Calendar,
  Mail,
  MapPin,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { api } from '../api/client';
import { CommonalityList } from '../components/CommonalityList';
import { FounderAvatar } from '../components/FounderAvatar';
import { HeroCarousel } from '../components/HeroCarousel';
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
const COMPANY_SIZES = ['All', '1-10', '11-50', '51-200', '201-500', '500+'];
const YEAR_BANDS = [
  { value: 'All', label: 'Est. Year: All' },
  { value: '2023+', label: 'Est. 2023+ (New)' },
  { value: '2020-2022', label: 'Est. 2020–2022' },
  { value: 'pre-2020', label: 'Est. Pre-2020' },
];

type GroupMode = 'ranked' | 'size' | 'year';

function getYearCategoryLabel(year?: number): string {
  if (!year) return 'Year Unknown';
  if (year >= 2023) return 'Founded 2023+ (Early Wave)';
  if (year >= 2020) return 'Founded 2020 – 2022';
  return 'Founded Pre-2020 (Established)';
}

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
  const [companySize, setCompanySize] = useState('All');
  const [establishedYearBand, setEstablishedYearBand] = useState('All');
  const [query, setQuery] = useState('');
  const [groupMode, setGroupMode] = useState<GroupMode>('ranked');

  const [discoverPrompt, setDiscoverPrompt] = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [discoverNote, setDiscoverNote] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getMatches({
        sector,
        stage,
        city,
        companySize,
        establishedYearBand,
        q: query.trim() || undefined,
      })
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
  }, [sector, stage, city, companySize, establishedYearBand, query, refreshTick]);

  async function handleDiscoverMore() {
    setDiscovering(true);
    setDiscoverNote(null);
    const trimmedPrompt = discoverPrompt.trim();
    try {
      const res = await api.discoverStartupsWithGroq({
        query: trimmedPrompt || query.trim() || undefined,
        sector,
        stage,
        city,
        companySize,
        establishedYearBand,
      });
      setDiscoverNote(res.message);
      if (trimmedPrompt && query !== trimmedPrompt) {
        setQuery(trimmedPrompt);
      }
      if (res.startups.length > 0 || trimmedPrompt) {
        setRefreshTick((t) => t + 1);
      }
    } catch (err) {
      setDiscoverNote(err instanceof Error ? err.message : 'Groq AI discovery failed.');
    } finally {
      setDiscovering(false);
    }
  }

  const groupedMatches = useMemo(() => {
    if (groupMode === 'ranked') {
      return [{ title: null as string | null, items: matches }];
    }
    const buckets = new Map<string, FounderMatch[]>();
    for (const m of matches) {
      const key =
        groupMode === 'size'
          ? m.founder.companySize
            ? `${m.founder.companySize} employees`
            : 'Size Unknown'
          : getYearCategoryLabel(m.founder.establishedYear);
      const list = buckets.get(key) ?? [];
      list.push(m);
      buckets.set(key, list);
    }
    const sizeOrder = ['1-10 employees', '11-50 employees', '51-200 employees', '201-500 employees', '500+ employees', 'Size Unknown'];
    const yearOrder = ['Founded 2023+ (Early Wave)', 'Founded 2020 – 2022', 'Founded Pre-2020 (Established)', 'Year Unknown'];
    const order = groupMode === 'size' ? sizeOrder : yearOrder;
    return Array.from(buckets.entries())
      .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
      .map(([title, items]) => ({ title, items }));
  }, [matches, groupMode]);

  function renderMatchCard(match: FounderMatch, idx: number) {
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
                  {founder.sourceType === 'ai_discovered' && (
                    <span className="pill pill-amber">
                      <Sparkles size={11} /> Groq AI
                    </span>
                  )}
                </div>

                <div
                  style={{
                    marginTop: 5,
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
                  {founder.companySize && (
                    <>
                      <span>·</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Building2 size={12} /> {founder.companySize} emp
                      </span>
                    </>
                  )}
                  {founder.establishedYear && (
                    <>
                      <span>·</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={12} /> Est. {founder.establishedYear}
                      </span>
                    </>
                  )}
                  <span>·</span>
                  <span
                    className="pill pill-neutral"
                    style={{ fontFamily: 'var(--mono)', fontSize: 11.5 }}
                  >
                    <Mail size={11} /> {founder.inferredEmailPattern}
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
  }

  return (
    <div>
      <div className="hero-card">
        <div style={{ flex: '0 1 460px' }}>
          <span className="pill pill-accent" style={{ marginBottom: 10 }}>
            Ranked by Common Ground
          </span>
          <h1 className="hero-title">
            Find the <span className="gradient-text">right founders</span>
          </h1>
          <p style={{ margin: '8px 0 0', fontSize: 14.5, color: 'var(--text-secondary)', maxWidth: 460 }}>
            Explore Indian startup founders ranked by shared alma mater, skills, and ecosystem —
            categorized by company size and established year, with Groq AI discovery.
          </p>
          <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={onEditBackground}>
              Edit Background
            </button>
          </div>
        </div>

        <HeroCarousel />
      </div>

      {/* Groq AI Discovery Bar */}
      <div
        className="card"
        style={{
          padding: 16,
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 320px' }}>
          <span className="pill pill-amber" style={{ whiteSpace: 'nowrap' }}>
            <Sparkles size={12} /> Groq AI Discovery
          </span>
          <input
            className="input"
            style={{ height: 38, fontSize: 13 }}
            placeholder="Discover more founders (e.g. B2B SaaS in Pune, AI voice startups, Seed Fintech)..."
            value={discoverPrompt}
            onChange={(e) => setDiscoverPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !discovering) {
                e.preventDefault();
                void handleDiscoverMore();
              }
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ height: 38, fontSize: 13 }}
            disabled={discovering}
            onClick={() => void handleDiscoverMore()}
          >
            <Sparkles size={14} />
            {discovering ? 'Discovering Founders...' : 'Discover More Founders'}
          </button>

          <div className="crm-view-toggle" role="group" aria-label="Categorize founders">
            <button
              type="button"
              className={`crm-view-btn ${groupMode === 'ranked' ? 'is-active' : ''}`}
              onClick={() => setGroupMode('ranked')}
            >
              Ranked
            </button>
            <button
              type="button"
              className={`crm-view-btn ${groupMode === 'size' ? 'is-active' : ''}`}
              onClick={() => setGroupMode('size')}
            >
              By Size
            </button>
            <button
              type="button"
              className={`crm-view-btn ${groupMode === 'year' ? 'is-active' : ''}`}
              onClick={() => setGroupMode('year')}
            >
              By Year
            </button>
          </div>
        </div>

        {discoverNote && (
          <div style={{ width: '100%', fontSize: 12.5, color: 'var(--text-secondary)' }}>
            {discoverNote}
          </div>
        )}
      </div>

      {/* Filters */}
      <div
        className="card"
        style={{
          padding: 16,
          marginBottom: 24,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: 10,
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
            placeholder="Search startup, founder, skill..."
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

        <select
          className="select"
          value={companySize}
          onChange={(e) => setCompanySize(e.target.value)}
        >
          {COMPANY_SIZES.map((sz) => (
            <option key={sz} value={sz}>
              Size: {sz === 'All' ? 'All' : `${sz} emp`}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={establishedYearBand}
          onChange={(e) => setEstablishedYearBand(e.target.value)}
        >
          {YEAR_BANDS.map((y) => (
            <option key={y.value} value={y.value}>
              {y.label}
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
          <div>
            No startups match these filters. Try widening filters or click{' '}
            <strong>Discover More Founders</strong> above.
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginTop: 14 }}
            onClick={() => {
              setSector('All');
              setStage('All');
              setCity('All');
              setCompanySize('All');
              setEstablishedYearBand('All');
              setQuery('');
              setDiscoverPrompt('');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {groupedMatches.map((group) => (
            <div key={group.title ?? 'all'} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {group.title && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 2px',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 16,
                      fontWeight: 700,
                      color: '#ffffff',
                    }}
                  >
                    {group.title}
                  </span>
                  <span className="pill pill-neutral" style={{ fontFamily: 'var(--mono)' }}>
                    {group.items.length} founders
                  </span>
                </div>
              )}
              {group.items.map((match, idx) => renderMatchCard(match, idx))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
