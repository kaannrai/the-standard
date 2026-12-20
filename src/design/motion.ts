import type { Transition, Variants } from 'framer-motion';

/**
 * Motion tokens. Mirrors the CSS variables in tokens.css.
 * Philosophy: motion should communicate refinement, not attract attention.
 */
export const duration = {
  fast: 0.2,
  base: 0.28,
  slow: 0.35,
  /** Welcome sequence only — slightly more cinematic. */
  ceremony: 1.1,
} as const;

export const ease = {
  standard: [0.22, 1, 0.36, 1] as [number, number, number, number],
  quiet: [0.4, 0, 0.2, 1] as [number, number, number, number],
};

export const transition = {
  fast: { duration: duration.fast, ease: ease.standard } satisfies Transition,
  base: { duration: duration.base, ease: ease.standard } satisfies Transition,
  slow: { duration: duration.slow, ease: ease.standard } satisfies Transition,
  /** Active navigation indicator / progress interpolation */
  indicator: { type: 'tween', duration: duration.slow, ease: ease.standard } satisfies Transition,
};

/** Page crossfade with subtle vertical movement. */
export const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  enter: { opacity: 1, y: 0, transition: { duration: duration.slow, ease: ease.standard } },
  exit: { opacity: 0, y: -4, transition: { duration: duration.fast, ease: ease.quiet } },
};

/** Gentle staggered reveal for sections within a page. */
export const sectionVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  enter: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: duration.slow, ease: ease.standard, delay: 0.04 + i * 0.05 },
  }),
};

/** Modal / sheet: minimal opacity and position change. */
export const sheetVariants: Variants = {
  initial: { opacity: 0, y: 14 },
  enter: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.standard } },
  exit: { opacity: 0, y: 10, transition: { duration: duration.fast, ease: ease.quiet } },
};

export const fadeVariants: Variants = {
  initial: { opacity: 0 },
  enter: { opacity: 1, transition: { duration: duration.base, ease: ease.quiet } },
  exit: { opacity: 0, transition: { duration: duration.fast, ease: ease.quiet } },
};

/** List rows entering/leaving (rituals, priorities). */
export const rowVariants: Variants = {
  initial: { opacity: 0, y: 4 },
  enter: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.standard } },
  exit: { opacity: 0, transition: { duration: duration.fast, ease: ease.quiet } },
};
