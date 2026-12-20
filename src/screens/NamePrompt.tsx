import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui';
import { duration, ease } from '../design/motion';
import { useT } from '../i18n';
import { actions } from '../state/store';

/**
 * Shown once per device, on the very first opening: asks how to address the person.
 * Leaving it empty is fine; the greeting then has no name. Either way it is never asked again.
 */
export function NamePrompt({ onDone, reduced }: { onDone: () => void; reduced: boolean }) {
  const t = useT();
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // A short delay lets the screen settle before the keyboard opens on phones.
    const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), reduced ? 0 : 600);
    return () => window.clearTimeout(timer);
  }, [reduced]);

  const enter = (i: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? duration.base : duration.slow, ease: ease.standard, delay: reduced ? 0 : 0.2 + i * 0.25 },
  });

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-obsidian px-8 text-center"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduced ? duration.fast : 0.5, ease: ease.quiet } }}
    >
      <form
        className="flex w-full max-w-[20rem] flex-col items-center"
        onSubmit={(e) => {
          e.preventDefault();
          actions.completeNamePrompt(name);
          onDone();
        }}
      >
        <motion.p {...enter(0)}>
          <span className="wordmark block text-[0.82rem] text-ivory md:text-[0.95rem]">The Standard.</span>
        </motion.p>

        <motion.span {...enter(0)} aria-hidden className="my-9 block h-px w-10 bg-gold/80" />

        <motion.h1 {...enter(1)} className="display text-[2rem] leading-[1.15] text-ivory md:text-[2.6rem]">
          <label htmlFor="first-name">{t.namePrompt.title}</label>
        </motion.h1>

        <motion.div {...enter(2)} className="mt-10 w-full">
          <input
            id="first-name"
            ref={inputRef}
            value={name}
            maxLength={40}
            autoComplete="given-name"
            autoCapitalize="words"
            enterKeyHint="done"
            placeholder={t.namePrompt.placeholder}
            onChange={(e) => setName(e.target.value)}
            className="field text-center font-display text-[1.5rem]"
          />
          <p className="mt-4 text-meta text-mute">{t.namePrompt.hint}</p>
        </motion.div>

        <motion.div {...enter(3)} className="mt-10">
          <Button type="submit">{t.welcome.continue}</Button>
        </motion.div>
      </form>
    </motion.div>
  );
}
