import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { Counter, ProgressLine } from '../components/Progress';
import { SectionHeader, TextButton } from '../components/ui';
import { sectionVariants } from '../design/motion';
import { perspectiveFor } from '../content';
import { formatLongDate, useLanguage, useT } from '../i18n';
import { greeting } from '../lib/greeting';
import { challengeStatus, sortCurrent } from '../lib/challenges';
import { dayTally } from '../lib/stats';
import { useNow } from '../lib/useNow';
import { useStore } from '../state/store';
import { Intention } from './today/Intention';
import { TodayChallenges } from './today/TodayChallenges';
import { TodayRituals } from './today/TodayRituals';

export function Today({ onNavigate }: { onNavigate: (route: 'rituals') => void }) {
  const t = useT();
  const lang = useLanguage();
  const today = useStore((s) => s.today);
  const day = useStore((s) => s.data.days[s.today]);
  const name = useStore((s) => s.data.preferences.displayName);
  const hasRoutines = useStore((s) => s.data.routines.some((r) => !r.archived));
  const challenges = useStore((s) => s.data.challenges);
  const now = useNow();

  const activeChallenges = useMemo(() => sortCurrent(challenges.filter((c) => challengeStatus(c, today) === 'active')), [challenges, today]);

  if (!day) return null;
  const { done, total } = dayTally(day);

  return (
    <div className="column pb-10">
      <motion.header variants={sectionVariants} custom={0} initial="initial" animate="enter" className="pt-10 md:pt-16">
        <p className="eyebrow">{formatLongDate(today, t)}</p>
        <h1 className="display mt-4 text-[2.35rem] text-ivory md:text-hero">{greeting(now, name, t)}</h1>
      </motion.header>

      {/* Daily Perspective */}
      <motion.section
        variants={sectionVariants}
        custom={1}
        initial="initial"
        animate="enter"
        aria-labelledby="perspective-label"
        style={{ marginTop: 'var(--section-gap)' }}
      >
        <SectionHeader id="perspective-label" label={t.today.perspective} />
        <span aria-hidden className="mb-5 block h-px w-6 bg-gold" />
        <p className="display text-[1.85rem] leading-[1.22] text-ivory md:text-[2.15rem]">{perspectiveFor(today, lang)}</p>
      </motion.section>

      {/* Morning Intention */}
      <motion.section
        variants={sectionVariants}
        custom={2}
        initial="initial"
        animate="enter"
        aria-labelledby="intention-label"
        style={{ marginTop: 'var(--section-gap)' }}
      >
        <SectionHeader id="intention-label" label={t.today.intention} />
        <Intention date={today} intention={day.intention} />
      </motion.section>

      {/* Your Rituals */}
      <motion.section
        variants={sectionVariants}
        custom={3}
        initial="initial"
        animate="enter"
        aria-labelledby="rituals-label"
        style={{ marginTop: 'var(--section-gap)' }}
      >
        <SectionHeader
          id="rituals-label"
          label={t.today.rituals}
          meta={
            total > 0 ? (
              <span role="status" aria-label={t.today.ritualsComplete(done, total)}>
                <Counter done={done} total={total} />
              </span>
            ) : null
          }
        />
        {total > 0 ? (
          <>
            <ProgressLine value={done / total} className="mb-2" />
            <TodayRituals date={today} entries={day.rituals} />
          </>
        ) : (
          <div className="border-y border-line py-6">
            <p className="text-meta text-faint">{hasRoutines ? t.today.nothingToday : t.today.noRoutines}</p>
            {!hasRoutines ? (
              <TextButton tone="accent" className="mt-2 -ml-1" onClick={() => onNavigate('rituals')}>
                {t.today.defineRituals}
              </TextButton>
            ) : null}
          </div>
        )}
      </motion.section>

      {/* Challenges — only while one is running */}
      {activeChallenges.length > 0 ? (
        <motion.section
          variants={sectionVariants}
          custom={4}
          initial="initial"
          animate="enter"
          aria-labelledby="challenges-today-label"
          style={{ marginTop: 'var(--section-gap)' }}
        >
          <SectionHeader id="challenges-today-label" label={t.challenges.title} />
          <TodayChallenges today={today} challenges={activeChallenges} />
        </motion.section>
      ) : null}

    </div>
  );
}
