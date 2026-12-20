import { motion } from 'framer-motion';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { transition } from '../design/motion';

/* ------------------------------------------------------------------ */
/* Wordmark                                                            */
/* ------------------------------------------------------------------ */

export function Wordmark({ className = '', size = 'sm' }: { className?: string; size?: 'sm' | 'lg' }) {
  return (
    <span
      className={`wordmark inline-block text-ivory ${size === 'lg' ? 'text-[1.05rem] md:text-[1.2rem]' : 'text-[0.78rem]'} ${className}`}
    >
      The Standard.
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Section header                                                      */
/* ------------------------------------------------------------------ */

export function SectionHeader({
  label,
  meta,
  id,
}: {
  label: string;
  meta?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-5 flex items-baseline justify-between gap-4">
      <h2 id={id} className="eyebrow">
        {label}
      </h2>
      {meta ? <div className="eyebrow numeric text-mute">{meta}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

type Tone = 'primary' | 'quiet' | 'danger';

/** Bordered, restrained button used for confirmations. */
export function Button({
  tone = 'primary',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  const tones: Record<Tone, string> = {
    primary: 'border-gold/70 text-ivory hover:border-gold hover:bg-gold/[0.06]',
    quiet: 'border-line-strong text-mute hover:text-ivory hover:border-ivory/30',
    danger: 'border-line-strong text-caution hover:border-caution/60',
  };
  return (
    <button
      type="button"
      className={`min-h-11 rounded-[var(--radius-hair)] border px-5 text-[0.8125rem] tracking-[0.08em] transition-colors duration-200 disabled:opacity-40 ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Text-only action, small caps. For secondary actions that should stay discreet. */
export function TextButton({
  className = '',
  tone = 'default',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'default' | 'accent' | 'danger' }) {
  const tones = {
    default: 'text-mute hover:text-ivory',
    accent: 'text-gold hover:text-ivory',
    danger: 'text-mute hover:text-caution',
  };
  return (
    <button
      type="button"
      className={`eyebrow min-h-11 px-1 transition-colors duration-200 disabled:opacity-40 ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Square icon button with a comfortable 44px touch target. */
export function IconButton({
  label,
  className = '',
  tone = 'default',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: 'default' | 'danger' }) {
  const tones = {
    default: 'text-mute hover:text-ivory',
    danger: 'text-faint hover:text-caution',
  };
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-11 items-center justify-center rounded-[var(--radius-soft)] transition-[color,opacity] duration-200 ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Toggle                                                              */
/* ------------------------------------------------------------------ */

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-6 py-4 text-left"
    >
      <span>
        <span className="block text-ivory">{label}</span>
        {description ? <span className="mt-0.5 block text-meta leading-snug text-mute">{description}</span> : null}
      </span>
      <span
        aria-hidden
        className={`relative h-[22px] w-[38px] shrink-0 rounded-full border transition-colors duration-300 ${
          checked ? 'border-gold/80' : 'border-line-strong'
        }`}
      >
        <motion.span
          className="absolute top-[3px] left-[3px] size-[14px] rounded-full"
          initial={false}
          animate={{ x: checked ? 16 : 0, backgroundColor: checked ? 'var(--color-gold)' : 'var(--color-mute)' }}
          transition={transition.base}
        />
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Segmented choice                                                    */
/* ------------------------------------------------------------------ */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  layoutId,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
  layoutId: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-x-5 gap-y-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`relative min-h-11 text-[0.8125rem] tracking-[0.06em] transition-colors duration-200 ${
              active ? 'text-ivory' : 'text-mute hover:text-ivory'
            }`}
          >
            {opt.label}
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-x-0 bottom-2 h-px bg-gold"
                transition={transition.indicator}
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
