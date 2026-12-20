import { motion } from 'framer-motion';
import { pad2 } from '../i18n';
import { transition } from '../design/motion';

/** Restrained "03 / 06" counter. */
export function Counter({ done, total }: { done: number; total: number }) {
  return (
    <span className="numeric tracking-[0.14em]">
      <span className="text-ivory">{pad2(done)}</span>
      <span className="mx-1.5 text-faint">/</span>
      <span>{pad2(total)}</span>
    </span>
  );
}

/** Hairline progress with smooth interpolation. */
export function ProgressLine({ value, className = '' }: { value: number; className?: string }) {
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <div className={`relative h-px w-full overflow-hidden bg-line ${className}`} aria-hidden>
      <motion.div
        className="absolute inset-y-0 left-0 w-full origin-left bg-gold"
        initial={false}
        animate={{ scaleX: clamped }}
        transition={transition.indicator}
      />
    </div>
  );
}
