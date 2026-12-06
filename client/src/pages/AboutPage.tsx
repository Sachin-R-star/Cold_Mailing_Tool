import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Database,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { HeroCarousel } from '../components/HeroCarousel';

interface AboutPageProps {
  hasProfile: boolean;
  onStartBackground: () => void;
  onGoToMatches: () => void;
}

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Sparkles,
    title: 'Add Your Background',
    desc: 'Upload a PDF/TXT/MD resume (parsed 100% in your browser) or load the 1-click sample candidate. Pick multiple target roles, including niche roles via search, and edit extracted facts.',
  },
  {
    step: '02',
    icon: Users,
    title: 'Find Ranked Founders',
    desc: 'See 24 curated Indian startup founders ranked by shared alma mater, overlapping technical skills, prior company circles, and sector/city fit — with transparent score reasons.',
  },
  {
    step: '03',
    icon: UserCheck,
    title: 'Inspect Profile & Email MX',
    desc: 'Review each founder’s bio, startup mission, score breakdown bars, and live corporate email pattern discovery with DNS MX / SPF / DMARC verification.',
  },
  {
    step: '04',
    icon: Mail,
    title: 'Compose & Safe Test-Send',
    desc: 'Generate a concise cold email across 3 angles with Fact-Grounding Proof citations (zero fabricated claims), a Day-4 follow-up, and safe test-sending to your own inbox.',
  },
  {
    step: '05',
    icon: ClipboardList,
    title: 'Track Outreach',
    desc: 'Manage every conversation from Drafted and Test Sent through Replied and Coffee Chat Scheduled with follow-up due dates and personal notes.',
  },
];

export function AboutPage({
  hasProfile,
  onStartBackground,
  onGoToMatches,
}: AboutPageProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="hero-card" style={{ marginBottom: 0 }}>
        <div style={{ flex: '0 1 480px' }}>
          <span className="pill pill-amber" style={{ marginBottom: 12 }}>
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: '#d97706',
                display: 'inline-block',
              }}
            />
            About FounderReach India
          </span>
          <h1 className="hero-title">
            Warm cold outreach for <span className="gradient-text">Indian startups</span>
          </h1>
          <p style={{ margin: '10px 0 0', fontSize: 14.5, color: 'var(--text-secondary)', maxWidth: 480 }}>
            FounderReach extracts real facts from your CV, ranks founders at high-craft Indian
            startups by what you genuinely have in common, and helps you write short, grounded
            emails that actually earn coffee chats.
          </p>

          <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onStartBackground}>
              {hasProfile ? 'Edit Background (Step 01)' : 'Get Started · Add Background'}
              <ArrowRight size={15} />
            </button>
            {hasProfile && (
              <button type="button" className="btn btn-secondary" onClick={onGoToMatches}>
                View Ranked Founders
              </button>
            )}
          </div>
        </div>

        <HeroCarousel />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 16,
        }}
      >
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Database size={17} />
            </div>
            <strong style={{ fontSize: 15 }}>24 Curated Indian Startups</strong>
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
            Hand-curated database across AI & Agents, DevTools, Fintech, SaaS, HealthTech,
            SpaceTech, and EV in Bengaluru, Mumbai, and Chennai — from Seed to Growth.
          </p>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: 'var(--emerald-soft)',
                color: 'var(--emerald)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <CheckCircle2 size={17} />
            </div>
            <strong style={{ fontSize: 15 }}>Zero Hallucinations, Zero API Keys</strong>
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
            Every match score and email sentence maps directly to verified CV + founder facts
            shown in the Fact-Grounding Proof panel, running with zero paid API keys.
          </p>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: 'var(--amber-soft)',
                color: 'var(--amber)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ShieldCheck size={17} />
            </div>
            <strong style={{ fontSize: 15 }}>Assignment Safe Mode Active</strong>
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
            Live sending to real founder domains is strictly blocked in assignment mode — test
            emails only deliver to your own test inbox or local outbox log.
          </p>
        </div>
      </div>

      <div className="card" style={{ padding: 24 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h2 className="section-heading" style={{ fontSize: 18 }}>
              How to use FounderReach in 5 quick steps
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-muted)' }}>
              Follow the tabs in the top navigation bar from 01 to 05.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={onStartBackground}>
            Start Step 01
            <ArrowRight size={15} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 14,
          }}
        >
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  background: '#f8fafc',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="step-chip" style={{ marginRight: 0 }}>
                    {item.step}
                  </span>
                  <Icon size={16} color="var(--accent)" />
                </div>
                <strong style={{ fontSize: 14.5 }}>{item.title}</strong>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
