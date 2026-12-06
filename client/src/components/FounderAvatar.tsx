import type { StartupSector } from '@proofr/shared';

const SECTOR_PALETTE: Record<StartupSector, { bg: string; fg: string; border: string }> = {
  'AI & Agents': { bg: '#EFF6FF', fg: '#1D4ED8', border: '#BFDBFE' },
  'Developer Tools': { bg: '#F1F5F9', fg: '#0F172A', border: '#CBD5E1' },
  Fintech: { bg: '#ECFDF5', fg: '#047857', border: '#A7F3D0' },
  SaaS: { bg: '#F0F9FF', fg: '#0369A1', border: '#BAE6FD' },
  HealthTech: { bg: '#FEF2F2', fg: '#B91C1C', border: '#FECACA' },
  Consumer: { bg: '#FFFBEB', fg: '#B45309', border: '#FDE68A' },
  'SpaceTech & DeepTech': { bg: '#F5F3FF', fg: '#6D28D9', border: '#DDD6FE' },
  'EV & Climate': { bg: '#F0FDF4', fg: '#15803D', border: '#BBF7D0' },
};

export function FounderAvatar({
  name,
  sector,
  size = 44,
}: {
  name: string;
  sector: StartupSector;
  size?: number;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const palette = SECTOR_PALETTE[sector] ?? {
    bg: '#F4F2EC',
    fg: '#14181F',
    border: '#E7E5E0',
  };

  return (
    <div
      className="founder-avatar"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.34),
        background: palette.bg,
        color: palette.fg,
        border: `1px solid ${palette.border}`,
      }}
    >
      {initials}
    </div>
  );
}
