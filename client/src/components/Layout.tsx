import type { ReactNode } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';

export type AppStep = 'background' | 'matches' | 'profile' | 'review' | 'tracker';

interface LayoutProps {
  currentStep: AppStep;
  onSelectStep: (step: AppStep) => void;
  hasProfile: boolean;
  hasSelectedFounder: boolean;
  outreachCount: number;
  children: ReactNode;
}

const STEPS: Array<{ id: AppStep; num: number; label: string; icon: typeof Sparkles }> = [
  { id: 'background', num: 1, label: 'Add Background', icon: Sparkles },
  { id: 'matches', num: 2, label: 'Find Founders', icon: Users },
  { id: 'profile', num: 3, label: 'Founder Profile', icon: UserCheck },
  { id: 'review', num: 4, label: 'Review & Send', icon: Mail },
  { id: 'tracker', num: 5, label: 'Track Outreach', icon: ClipboardList },
];

export function Layout({
  currentStep,
  onSelectStep,
  hasProfile,
  hasSelectedFounder,
  outreachCount,
  children,
}: LayoutProps) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          background: '#ffffff',
          borderBottom: '1px solid var(--border)',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            paddingTop: 16,
            paddingBottom: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #0f766e 0%, #115e59 70%, #ea580c 140%)',
                color: '#ffffff',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 15,
                letterSpacing: '-0.02em',
              }}
            >
              FR
            </div>
            <div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 16,
                  letterSpacing: '-0.015em',
                  color: 'var(--text-primary)',
                }}
              >
                FounderReach India
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Curated Indian startup outreach · Zero API keys
              </div>
            </div>
          </div>

          <div
            className="pill pill-emerald"
            title="Real founder emails are never dispatched in assignment mode"
          >
            <ShieldCheck size={14} />
            Safe Mode: Test-Send Only
          </div>
        </div>

        <nav
          className="container"
          aria-label="Outreach workflow"
          style={{
            display: 'flex',
            gap: 8,
            paddingBottom: 12,
            overflowX: 'auto',
          }}
        >
          {STEPS.map((step) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const disabled =
              (step.id === 'matches' && !hasProfile) ||
              ((step.id === 'profile' || step.id === 'review') && !hasSelectedFounder);

            return (
              <button
                key={step.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectStep(step.id)}
                className="btn"
                style={{
                  height: 36,
                  padding: '0 12px',
                  fontSize: 13,
                  fontWeight: 600,
                  borderRadius: 8,
                  background: isActive ? 'var(--accent-soft)' : 'transparent',
                  color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                  borderColor: isActive ? 'var(--accent-border)' : 'transparent',
                  whiteSpace: 'nowrap',
                }}
              >
                <Icon size={15} color="currentColor" />
                <span>
                  {step.num}. {step.label}
                </span>
                {step.id === 'tracker' && outreachCount > 0 && (
                  <span
                    style={{
                      background: isActive ? 'var(--accent)' : 'var(--border)',
                      color: isActive ? '#ffffff' : 'var(--text-secondary)',
                      fontSize: 11,
                      padding: '1px 7px',
                      borderRadius: 999,
                    }}
                  >
                    {outreachCount}
                  </span>
                )}
                {step.id === 'background' && hasProfile && currentStep !== 'background' && (
                  <CheckCircle2 size={14} color="var(--emerald)" />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="container" style={{ flex: 1, paddingTop: 32, paddingBottom: 48 }}>
        {children}
      </main>
    </div>
  );
}
