import type { ReactNode, SVGProps } from 'react';

type IconProps = { size?: number } & Omit<SVGProps<SVGSVGElement>, 'children'>;

/** Stroke icon on a 24px grid, matching the design's 1.7px line weight. */
function Stroke({ size = 20, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const HudIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="3" />
  </Stroke>
);

export const PlanIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 6h16M4 12h9M4 18h6" />
    <circle cx="17.5" cy="16.5" r="3.5" />
  </Stroke>
);

export const BodyIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M5 4h14c1.8 2 1.8 5.2-.8 7.2L16.8 20H7.2L5.8 11.2C3.2 9.2 3.2 6 5 4z" />
    <path d="M6.3 8.6c1.9 2.2 4.4 2.2 5.7.4 1.3 1.8 3.8 1.8 5.7-.4" />
    <path d="M12 4.5V9" />
    <path d="M10.2 13.5h3.6M10.4 16.5h3.2" />
  </Stroke>
);

export const MindIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M12 4.2c-.8-.9-2.4-1.1-3.5-.2-1.8-.2-3.3 1.2-3.2 3-1.5.7-2 2.6-1.1 3.9-.7 1.4-.1 3.2 1.4 3.8l-.9 4.1 3.9-2.7c1.1.6 2.4.6 3.4-.1 1 .7 2.3.7 3.4.1 1.8.3 3.4-1 3.5-2.8 1.2-.9 1.4-2.6.5-3.7.3-1.8-1-3.4-2.8-3.5-.7-1.4-2.4-2-3.9-1.3-.3.2-.5.4-.7.6z" />
    <path d="M12 4.6v10.8" />
    <path d="M8.4 8.3c1 .1 1.7.9 1.7 1.9M15.6 8.3c-1 .1-1.7.9-1.7 1.9M7.6 12.1c.9-.4 1.9-.2 2.5.5M16.4 12.1c-.9-.4-1.9-.2-2.5.5" />
  </Stroke>
);

export const SkillsIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
    <path d="M12 8v8" />
  </Stroke>
);

export const SettingsIcon = (p: IconProps) => (
  <Stroke size={17} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Stroke>
);

export const CalendarIcon = (p: IconProps) => (
  <Stroke size={16} {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Stroke>
);

export const DumbbellIcon = (p: IconProps) => (
  <Stroke size={15} {...p}>
    <path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11" />
  </Stroke>
);

export const ForkIcon = (p: IconProps) => (
  <Stroke size={15} {...p}>
    <path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M16 21V3c-2 1-3 4-3 7h3" />
  </Stroke>
);

export const SwapIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 8h13l-3-3M20 16H7l3 3" />
  </Stroke>
);

export const MicIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </Stroke>
);

export const CloseIcon = (p: IconProps) => (
  <Stroke size={16} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Stroke>
);

export const PlusIcon = (p: IconProps) => (
  <Stroke size={16} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Stroke>
);

export const CheckIcon = (p: IconProps) => (
  <Stroke size={14} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Stroke>
);

/** Solid "play" triangle used on send buttons. */
export const SendIcon = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden="true" style={{ display: 'block' }}>
    <path d="M3 1.4L9 5L3 8.6Z" fill="currentColor" />
  </svg>
);
