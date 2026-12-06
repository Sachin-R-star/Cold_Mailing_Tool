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
  { id: 'background', num: 1, label: 'Background', icon: Sparkles },
  { id: 'matches', num: 2, label: 'Founders', icon: Users },
  { id: 'profile', num: 3, label: 'Profile', icon: UserCheck },
  { id: 'review', num: 4, label: 'Email', icon: Mail },
  { id: 'tracker', num: 5, label: 'Tracker', icon: ClipboardList },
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
          background: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 2px 12px rgba(4, 47, 46, 0.1)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div
          className="container"
          style={{
            minHeight: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
            paddingTop: 8,
            paddingBottom: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'var(--brand)',
                color: '#ffffff',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 13,
                letterSpacing: '-0.02em',
              }}
            >
              FR
            </div>
            <span
              style={{
                fontWeight: 700,
                fontSize: 15,
                letterSpacing: '-0.02em',
                color: 'var(--text-primary)',
              }}
            >
              FounderReach
            </span>
          </div>

          <nav
            aria-label="Outreach workflow"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              background: 'var(--bg-subtle)',
              padding: 4,
              borderRadius: 10,
              border: '1px solid var(--border)',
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
                    height: 32,
                    padding: '0 12px',
                    fontSize: 13,
                    fontWeight: 600,
                    borderRadius: 7,
                    background: isActive ? '#ffffff' : 'transparent',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                    borderColor: isActive ? 'var(--border)' : 'transparent',
                    boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Icon size={14} color={isActive ? 'var(--accent)' : 'currentColor'} />
                  <span>
                    {step.num}. {step.label}
                  </span>
                  {step.id === 'tracker' && outreachCount > 0 && (
                    <span
                      style={{
                        background: isActive ? 'var(--accent)' : 'var(--border-strong)',
                        color: isActive ? '#ffffff' : 'var(--text-primary)',
                        fontSize: 11,
                        padding: '0 6px',
                        borderRadius: 999,
                        lineHeight: '18px',
                      }}
                    >
                      {outreachCount}
                    </span>
                  )}
                  {step.id === 'background' && hasProfile && currentStep !== 'background' && (
                    <CheckCircle2 size={13} color="var(--emerald)" />
                  )}
                </button>
              );
            })}
          </nav>

          <div
            className="pill pill-emerald"
            title="Real founder emails are never dispatched in assignment mode"
          >
            <ShieldCheck size={13} />
            Safe Mode
          </div>
        </div>
      </header>

      <main className="container" style={{ flex: 1, paddingTop: 28, paddingBottom: 48 }}>
        {children}
      </main>
    </div>
  );
}
