import type { CommonalityItem } from '@proofr/shared';
import { Briefcase, Code2, Compass, GraduationCap, MapPin, Sparkles } from 'lucide-react';

const ICON_MAP = {
  education: GraduationCap,
  company: Briefcase,
  skill: Code2,
  sector: Compass,
  city: MapPin,
  stage: Sparkles,
};

export function CommonalityList({
  items,
  detailed = false,
}: {
  items: CommonalityItem[];
  detailed?: boolean;
}) {
  if (items.length === 0) {
    return (
      <span className="pill pill-neutral">
        No direct overlap — pitch directly via role & product curiosity
      </span>
    );
  }

  if (!detailed) {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {items.map((item) => {
          const Icon = ICON_MAP[item.category];
          return (
            <span key={`${item.category}-${item.label}`} className="pill pill-accent">
              <Icon size={12} />
              {item.label} (+{item.points})
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {items.map((item) => {
        const Icon = ICON_MAP[item.category];
        return (
          <div
            key={`${item.category}-${item.label}`}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 12,
              padding: 10,
              borderRadius: 9,
              background: 'var(--bg-muted)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <Icon size={16} color="var(--accent)" style={{ marginTop: 2, flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{item.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.detail}</div>
              </div>
            </div>
            <span className="pill pill-accent">+{item.points}</span>
          </div>
        );
      })}
    </div>
  );
}
