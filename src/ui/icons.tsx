import type { ReactNode } from 'react';

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const SoundIcon = ({ on }: { on: boolean }) => (
  <Icon>
    <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
    {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="m16.5 9.5 5 5m0-5-5 5" />}
  </Icon>
);
export const GlobeIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18" />
  </Icon>
);
export const HelpIcon = () => (
  <Icon>
    <path d="M8.5 8.5a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.200-1.5 2.300" strokeWidth="3" />
    <path d="M12 19h.01" strokeWidth="3.6" />
  </Icon>
);
export const GearIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="3" />
    <circle cx="12" cy="12" r="7" />
    <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2" strokeWidth="3" />
  </Icon>
);
export const CloseIcon = () => (
  <Icon>
    <path d="m6 6 12 12M18 6 6 18" strokeWidth="3" />
  </Icon>
);
export const BackIcon = () => (
  <Icon>
    <path d="m14 5-7 7 7 7" strokeWidth="3.2" />
  </Icon>
);
export const LockIcon = () => (
  <Icon>
    <rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Icon>
);
export const TempleIcon = () => (
  <Icon>
    <path d="M3 9l9-6 9 6zM6 10v8m6-8v8m6-8v8M3 21h18" />
  </Icon>
);
export const MapIcon = () => (
  <Icon>
    <path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14m6-12v14" />
  </Icon>
);
export const SquadIcon = () => (
  <Icon>
    <path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z" />
    <path d="m12 8 1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.500-1.4-2.500 1.4.6-2.8L8 10.900l2.8-.3z" fill="currentColor" strokeWidth="1" />
  </Icon>
);
export const ShopIcon = () => (
  <Icon>
    <path d="M4 10v10h16V10M3 10l2-6h14l2 6c0 3.500-4.500 3.500-4.500 0 0 3.500-4.500 3.500-4.500 0 0 3.500-4.500 3.500-4.500 0 0 3.500-4.500 3.500-4.500 0M10 20v-5h4v5" />
  </Icon>
);
export const PearlIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <defs>
      <radialGradient id="pearlFill" cx="35%" cy="30%" r="75%">
        <stop offset="0" stopColor="#fff" />
        <stop offset=".55" stopColor="#ecd9f6" />
        <stop offset="1" stopColor="#8679bd" />
      </radialGradient>
    </defs>
    <circle cx="12" cy="12" r="10" fill="url(#pearlFill)" />
    <ellipse cx="8.5" cy="7.800" rx="3" ry="2" fill="#fff" transform="rotate(-35 8.5 7.800)" />
  </svg>
);
export const ShellIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <defs>
      <linearGradient id="shellFill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff3b0" />
        <stop offset=".5" stopColor="#ffc23c" />
        <stop offset="1" stopColor="#b96a12" />
      </linearGradient>
    </defs>
    <path d="M12 21 2.500 11C3 6 7 3 12 3s9 3 9.500 8z" fill="url(#shellFill)" />
    <path d="M12 20 6 6.500M12 20V4m0 16 6-13.500" stroke="#c77a14" strokeWidth="1.3" fill="none" />
    <rect x="8" y="18.500" width="8" height="3.500" rx="1.600" fill="#e79a22" />
  </svg>
);

export const PauseIcon = () => (
  <Icon>
    <path d="M8 5v14M16 5v14" strokeWidth="4.2" />
  </Icon>
);
export const SummonIcon = () => (
  <Icon>
    <circle cx="10" cy="13" r="7" />
    <circle cx="18" cy="6" r="3" />
    <path d="M10 9.5v7M6.5 13h7" strokeWidth="2.8" />
  </Icon>
);
export const LaunchIcon = () => (
  <Icon>
    <path d="M7 4.5 20 12 7 19.500z" fill="currentColor" />
  </Icon>
);
export const RecoverIcon = () => (
  <Icon>
    <path d="M12 3v9m-4-3.500 4 4 4-4" strokeWidth="2.8" />
    <path d="M3 14c1 5 5 7 9 7s8-2 9-7c-3 2-6 2.500-9 1-3 1.500-6 1-9-1z" fill="currentColor" />
  </Icon>
);
export const VortexIcon = () => (
  <Icon>
    <path d="M12 12a2 2 0 1 1 2 2c-3 0-5-2-5-4.500S11.500 5 14.500 5 20 8 20 12s-3.500 8-8.500 8S3 16 3 11" />
  </Icon>
);
export const ShieldIcon = () => (
  <Icon>
    <path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z" />
    <circle cx="12" cy="11.500" r="3" fill="currentColor" />
  </Icon>
);
export const TideIcon = ({ up }: { up: boolean }) => (
  <Icon>
    <path d="M2 18c2.500-2.500 4.500-2.500 7 0s4.500 2.500 7 0 4.500-2.500 6 0" />
    {up ? <path d="M12 13V3m-4 4 4-4 4 4" /> : <path d="M12 3v10m-4-4 4 4 4-4" />}
  </Icon>
);
const TAG_PATHS = {
  light: <path d="M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.500 2.500m7 7L18 18M18 6l-2.500 2.500m-7 7L6 18M12 10v4m-2-2h4" />,
  frost: <path d="M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 4l3 2.500L15 4M9 20l3-2.500 3 2.500" />,
  hammer: <path d="m14 4 6 6-3.500 3.500-6-6zM12.500 9.500 4 18l2 2 8.500-8.500" />,
  tide: <path d="M2 9c2.500-2.500 4.500-2.500 7 0s4.500 2.500 7 0 4.500-2.500 6 0M2 16c2.500-2.500 4.500-2.500 7 0s4.500 2.500 7 0 4.500-2.500 6 0" />,
  pearl: (
    <>
      <circle cx="12" cy="12" r="7.500" fill="currentColor" />
      <path d="M9 9.500c.8-1 1.800-1.500 3-1.500" stroke="#7a6bb0" />
    </>
  ),
};
export const InkIcon = () => (
  <Icon>
    <path d="M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13z" fill="#a855f7" stroke="#fff" strokeWidth="1.5" />
  </Icon>
);
export const CrackIcon = () => (
  <Icon>
    <path d="M4 4l8 2 8-2c0 9-3 14-8 16-5-2-8-7-8-16z" fill="#8b7a86" stroke="#fff" strokeWidth="1.5" />
    <path d="M13 5l-3 6 4 2-3 7" fill="none" stroke="#ff5a4a" strokeWidth="2" />
  </Icon>
);
export const TagIcon = ({ tag }: { tag: keyof typeof TAG_PATHS }) => <Icon>{TAG_PATHS[tag]}</Icon>;
export const VideoIcon = () => (
  <Icon>
    <rect x="3" y="6" width="13" height="12" rx="3" fill="currentColor" />
    <path d="m16 10 5-3v10l-5-3z" fill="currentColor" />
  </Icon>
);
export const MissionIcon = () => (
  <Icon>
    <rect x="5" y="5" width="14" height="16" rx="2.5" />
    <path d="M9 5V3.500h6V5M8.500 11l1.500 1.500 2.500-3M8.500 17h7M15 11.500h1" />
  </Icon>
);
export const HomeIcon = () => (
  <Icon>
    <path d="M3 11.500 12 4l9 7.500" strokeWidth="2.8" />
    <path d="M6 10.500V20h12v-9.500" />
    <path d="M10 20v-5h4v5" fill="currentColor" />
  </Icon>
);
export const RestartIcon = () => (
  <Icon>
    <path d="M20 12a8 8 0 1 1-2.6-5.900" strokeWidth="2.8" />
    <path d="M19 2.500V7h-4.500" strokeWidth="2.8" />
  </Icon>
);
export const FlagIcon = () => (
  <Icon>
    <path d="M5 21V4" strokeWidth="2.8" />
    <path d="M5 5c4-2.500 7 2 13 0v9c-6 2-9-2.500-13 0z" fill="#fff" />
  </Icon>
);
export const MusicIcon = ({ on }: { on: boolean }) => (
  <Icon>
    <path d="M9 18V6l10-2v12" />
    <circle cx="6.500" cy="18" r="2.500" fill="currentColor" />
    <circle cx="16.500" cy="16" r="2.500" fill="currentColor" />
    {!on && <path d="M4 4l16 16" strokeWidth="3" />}
  </Icon>
);
