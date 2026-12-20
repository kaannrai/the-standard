import { motion } from 'framer-motion';
import { duration, ease } from '../design/motion';

/**
 * Delicate linear confirmation mark. Completion is conveyed by the drawn check,
 * the filled hairline ring, and the accessible state of the parent control — never by colour alone.
 */
export function Checkmark({ checked, size = 22 }: { checked: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden focusable="false" className="shrink-0">
      <motion.circle
        cx="12"
        cy="12"
        r="10.5"
        strokeWidth="1"
        fill="var(--color-gold-faint)"
        initial={false}
        animate={{
          stroke: checked ? 'var(--color-gold)' : 'var(--color-line-strong)',
          fillOpacity: checked ? 1 : 0,
        }}
        transition={{ duration: duration.base, ease: ease.quiet }}
      />
      <motion.path
        d="M7.6 12.3l3 3 5.8-6.4"
        stroke="var(--color-gold)"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
        transition={{
          pathLength: { duration: duration.slow, ease: ease.standard, delay: checked ? 0.04 : 0 },
          opacity: { duration: duration.fast },
        }}
      />
    </svg>
  );
}
