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
