import type { SVGProps } from 'react';

/** Thin-stroke icon set. Decorative by default; pass a label to make it meaningful. */
type IconName = 'settings' | 'plus' | 'close' | 'grip' | 'chevron-left' | 'chevron-right' | 'arrow-up' | 'arrow-down';

const paths: Record<IconName, React.ReactNode> = {
  settings: (
    <>
      <path d="M4 8h9M17 8h3M4 16h3M11 16h9" />
      <circle cx="15" cy="8" r="2" />
      <circle cx="9" cy="16" r="2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  grip: (
    <>
      <path d="M8 9h8M8 12h8M8 15h8" />
    </>
  ),
  'chevron-left': <path d="M14.5 6.5 9 12l5.5 5.5" />,
  'chevron-right': <path d="M9.5 6.5 15 12l-5.5 5.5" />,
  'arrow-up': <path d="M12 18V6M7 11l5-5 5 5" />,
  'arrow-down': <path d="M12 6v12M7 13l5 5 5-5" />,
};

export function Icon({
  name,
  size = 20,
  label,
  strokeWidth = 1.25,
  ...rest
}: { name: IconName; size?: number; label?: string; strokeWidth?: number } & Omit<SVGProps<SVGSVGElement>, 'name'>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}
