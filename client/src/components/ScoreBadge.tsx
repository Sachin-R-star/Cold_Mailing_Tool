import type { ScoreBreakdown } from '@proofr/shared';

interface ScoreBadgeProps {
  score: number;
  breakdown?: ScoreBreakdown;
  showBreakdown?: boolean;
}

export function ScoreBadge({ score, breakdown, showBreakdown = false }: ScoreBadgeProps) {
  const tone =
    score >= 65
      ? { bg: 'var(--emerald-soft)', border: '#a7f3d0', text: 'var(--emerald)', label: 'Strong Fit' }
      : score >= 35
        ? { bg: 'var(--accent-soft)', border: 'var(--accent-border)', text: 'var(--accent)', label: 'Good Fit' }
        : { bg: 'var(--bg-subtle)', border: 'var(--border)', text: 'var(--text-secondary)', label: 'Explore' };

  return (
    <div>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 12px',
          borderRadius: 10,
          background: tone.bg,
          border: `1px solid ${tone.border}`,
          color: tone.text,
          fontWeight: 700,
          fontSize: 14,
        }}
      >
        <span>{score}/100</span>
        <span style={{ fontWeight: 600, fontSize: 12 }}>· {tone.label}</span>
      </div>

      {showBreakdown && breakdown && (
        <div
          style={{
            marginTop: 10,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: 8,
            fontSize: 12,
          }}
        >
          <BreakdownBar label="Education" value={breakdown.education} max={28} />
          <BreakdownBar label="Skills" value={breakdown.skillsAndDomain} max={28} />
          <BreakdownBar label="Sector" value={breakdown.sectorFit} max={20} />
          <BreakdownBar label="Company" value={breakdown.pastCompanyEcosystem} max={14} />
          <BreakdownBar label="City & Stage" value={breakdown.cityAndStageFit} max={10} />
        </div>
      )}
    </div>
  );
}

function BreakdownBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.round((value / max) * 100);
  return (
    <div
      style={{
        background: 'var(--bg-muted)',
        borderRadius: 8,
        padding: '6px 8px',
        border: '1px solid var(--border)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
        <strong>
          {value}/{max}
        </strong>
      </div>
      <div style={{ height: 5, borderRadius: 99, background: '#e2e8f0', overflow: 'hidden' }}>
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: value > 0 ? 'var(--accent)' : 'transparent',
          }}
        />
      </div>
    </div>
  );
}
