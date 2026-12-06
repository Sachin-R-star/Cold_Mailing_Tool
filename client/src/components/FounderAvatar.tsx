import type { StartupSector } from '@proofr/shared';

const SECTOR_PALETTE: Record<StartupSector, { bg: string; fg: string; border: string }> = {
  'AI & Agents': { bg: '#F0FDFA', fg: '#0F766E', border: '#99F6E4' },
  'Developer Tools': { bg: '#FFF7ED', fg: '#C2410C', border: '#FED7AA' },
  Fintech: { bg: '#ECFDF5', fg: '#047857', border: '#A7F3D0' },
  SaaS: { bg: '#F0F9FF', fg: '#0369A1', border: '#BAE6FD' },
  HealthTech: { bg: '#FEF2F2', fg: '#B91C1C', border: '#FECACA' },
  Consumer: { bg: '#FEFCE8', fg: '#A16207', border: '#FEF08A' },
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
