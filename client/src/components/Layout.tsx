import type { ReactNode } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';

export type AppStep = 'about' | 'background' | 'matches' | 'profile' | 'review' | 'tracker';

interface LayoutProps {
  currentStep: AppStep;
  onSelectStep: (step: AppStep) => void;
  hasProfile: boolean;
  hasSelectedFounder: boolean;
  outreachCount: number;
  children: ReactNode;
}

const STEPS: Array<{ id: AppStep; code: string; label: string }> = [
  { id: 'about', code: '00', label: 'About' },
  { id: 'background', code: '01', label: 'Background' },
  { id: 'matches', code: '02', label: 'Founders' },
  { id: 'profile', code: '03', label: 'Profile' },
  { id: 'review', code: '04', label: 'Compose' },
  { id: 'tracker', code: '05', label: 'Tracker' },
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
          background: '#042f2e',
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 4px 20px rgba(2, 24, 23, 0.22)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 0' }}>
            <svg
              width="34"
              height="34"
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M18 2L32 10V26L18 34L4 26V10L18 2Z"
                fill="#0A8276"
                stroke="#5EEAD4"
                strokeWidth="1.5"
              />
              <path
                d="M11 19.5L24.5 12L19.5 25L16.5 19.8L11 19.5Z"
                fill="#FFFFFF"
              />
              <circle cx="25.5" cy="11.5" r="2.5" fill="#F59E0B" />
            </svg>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: 18,
                  letterSpacing: '-0.03em',
                  color: '#ffffff',
                }}
              >
                Founder<span style={{ color: '#5eead4' }}>Reach</span>
              </span>
              <span
                style={{
                  fontFamily: 'var(--mono)',
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: '#fcd34d',
                  border: '1px solid rgba(252, 211, 77, 0.35)',
                  background: 'rgba(245, 158, 11, 0.12)',
                  padding: '2px 6px',
                  borderRadius: 4,
                }}
              >
                IN
              </span>
            </div>
          </div>

          <nav
            aria-label="Outreach workflow"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              overflowX: 'auto',
              flex: '1 1 auto',
            }}
          >
            {STEPS.map((step) => {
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
                  className={`nav-tab ${isActive ? 'is-active' : ''}`}
                >
                  <span className="nav-step-num">{step.code}</span>
                  <span>{step.label}</span>
                  {step.id === 'tracker' && outreachCount > 0 && (
                    <span
                      style={{
                        background: isActive ? '#5eead4' : 'rgba(255, 255, 255, 0.16)',
                        color: isActive ? '#042f2e' : '#ffffff',
                        fontFamily: 'var(--mono)',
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
                    <CheckCircle2 size={13} color="#34d399" />
                  )}
                </button>
              );
            })}
          </nav>

          <div
            title="Real founder emails are never dispatched in assignment mode"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 12px',
              borderRadius: 8,
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(52, 211, 153, 0.3)',
              color: '#a7f3d0',
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: '0.01em',
            }}
          >
            <ShieldCheck size={14} color="#34d399" />
            <span>Safe Mode</span>
          </div>
        </div>
      </header>

      <main className="container" style={{ flex: 1, paddingTop: 24, paddingBottom: 48 }}>
        {children}
      </main>
    </div>
  );
}
