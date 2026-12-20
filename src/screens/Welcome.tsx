import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { duration, ease } from '../design/motion';
import { formatLongDate, useT } from '../i18n';
import { greeting } from '../lib/greeting';
import { useStore } from '../state/store';

/**
 * The daily welcome. Plays once per local day, transitions into Today on its own,
 * and can be skipped with a tap, click or any key.
 */
export function Welcome({ onDone, reduced }: { onDone: () => void; reduced: boolean }) {
  const t = useT();
  const name = useStore((s) => s.data.preferences.displayName);
  const today = useStore((s) => s.today);
  const doneRef = useRef(false);
  const continueRef = useRef<HTMLButtonElement>(null);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  useEffect(() => {
    const total = reduced ? 2200 : 3900;
    const timer = window.setTimeout(finish, total);
    const onKey = () => finish();
    window.addEventListener('keydown', onKey);
    continueRef.current?.focus({ preventScroll: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  const line = (i: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : 10, filter: reduced ? 'none' : 'blur(3px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: {
      duration: reduced ? duration.base : duration.ceremony,
      ease: ease.standard,
      delay: reduced ? i * 0.08 : 0.25 + i * 0.38,
    },
  });

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex cursor-default flex-col items-center justify-center bg-obsidian px-8 text-center select-none"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduced ? duration.fast : 0.7, ease: ease.quiet } }}
      onClick={finish}
      role="presentation"
    >
      <div className="flex flex-col items-center" aria-live="polite">
        <motion.p {...line(0)}>
          <span className="wordmark block text-[0.82rem] text-ivory md:text-[0.95rem]">The Standard.</span>
        </motion.p>

        <motion.span
          aria-hidden
          className="my-9 block h-px w-10 origin-center bg-gold/80"
          initial={{ scaleX: reduced ? 1 : 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: reduced ? duration.base : 1.2, ease: ease.standard, delay: reduced ? 0 : 0.55 }}
        />

        <motion.h1 {...line(1)} className="display text-[2.4rem] leading-[1.1] text-ivory md:text-[3.4rem]">
          {greeting(new Date(), name, t)}
        </motion.h1>

        <motion.p {...line(2)} className="mt-4 text-meta tracking-[0.08em] text-mute">
          {formatLongDate(today, t)}
        </motion.p>

        <motion.p {...line(3)} className="display mt-14 text-[1.2rem] text-ivory/80 italic md:text-[1.35rem]">
          {t.brandStatement}
        </motion.p>
      </div>

      <motion.button
        ref={continueRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
        className="eyebrow absolute inset-x-0 mx-auto min-h-11 w-max px-4 text-faint transition-colors hover:text-mute"
        style={{ bottom: 'calc(2.5rem + var(--safe-bottom))' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: reduced ? 0.2 : 1.6, duration: duration.slow }}
        aria-label={t.welcome.continue}
      >
        {t.welcome.skipHint}
      </motion.button>
    </motion.div>
  );
}
