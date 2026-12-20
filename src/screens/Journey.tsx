import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Checkmark } from '../components/Checkmark';
import { Counter } from '../components/Progress';
import { SectionHeader } from '../components/ui';
import { fadeVariants, sectionVariants } from '../design/motion';
import { reflectionText } from '../content';
import { formatFullDate, formatShortDate, useLanguage, useT } from '../i18n';
import type { Strings } from '../i18n/en';
import { addDays, fromDateKey, startOfMonth, startOfWeek, toDateKey, type DateKey } from '../lib/date';
import { consistency, dayState, routineHistories, type Consistency } from '../lib/stats';
import type { AppData, DayRecord } from '../state/schema';
import { useStore } from '../state/store';
import { MonthCalendar } from './journey/MonthCalendar';

function shiftMonth(month: DateKey, delta: number): DateKey {
  const d = fromDateKey(month);
  return toDateKey(new Date(d.getFullYear(), d.getMonth() + delta, 1));
}

function endOfMonth(month: DateKey): DateKey {
  return addDays(shiftMonth(month, 1), -1);
}

export function Journey() {
  const t = useT();
  const data = useStore((s) => s.data);
  const today = useStore((s) => s.today);
  const [month, setMonth] = useState(() => startOfMonth(today));
  const [selected, setSelected] = useState(today);

  const earliest = useMemo(() => {
    const keys = Object.keys(data.days).sort();
    const created = toDateKey(new Date(data.meta.createdAt));
    return startOfMonth(keys[0] && keys[0] < created ? keys[0] : created);
  }, [data.days, data.meta.createdAt]);

  const week = consistency(data, startOfWeek(today), addDays(startOfWeek(today), 6), today);
  const monthStats = consistency(data, startOfMonth(today), endOfMonth(startOfMonth(today)), today);
  const histories = useMemo(() => routineHistories(data, today, 28), [data, today]);

  const monthReflections = useMemo(() => {
    const from = month;
    const to = endOfMonth(month);
    return Object.values(data.days)
      .filter((d) => d.date >= from && d.date <= to && hasAnswers(d))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [data.days, month]);

  return (
    <div className="column pb-10">
      <motion.header variants={sectionVariants} custom={0} initial="initial" animate="enter" className="pt-10 md:pt-16">
        <p className="eyebrow">{t.nav.journey}</p>
        <h1 className="display mt-4 text-[2.35rem] text-ivory md:text-hero">{t.journey.title}</h1>
        <p className="mt-3 text-mute">{t.journey.intro}</p>
      </motion.header>

      {/* Consistency */}
      <motion.section
        variants={sectionVariants}
        custom={1}
        initial="initial"
        animate="enter"
        className="grid grid-cols-2 border-y border-line"
        style={{ marginTop: 'var(--section-gap)' }}
      >
        <Figure label={t.journey.thisWeek} c={week} t={t} />
        <Figure label={t.journey.thisMonth} c={monthStats} t={t} className="border-l border-line pl-6" />
      </motion.section>

      {/* Calendar */}
      <motion.section
        variants={sectionVariants}
        custom={2}
        initial="initial"
        animate="enter"
        aria-label={t.journey.title}
        style={{ marginTop: 'var(--section-gap)' }}
      >
        <MonthCalendar
          data={data}
          month={month}
          today={today}
          selected={selected}
          onSelect={setSelected}
          onMonthChange={(delta) => setMonth((m) => shiftMonth(m, delta))}
          canGoBack={month > earliest}
          canGoForward={month < startOfMonth(today)}
        />
      </motion.section>

      {/* Selected day */}
      <motion.section
        variants={sectionVariants}
        custom={3}
        initial="initial"
        animate="enter"
        aria-live="polite"
        style={{ marginTop: 'calc(var(--section-gap) * 0.75)' }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={selected} variants={fadeVariants} initial="initial" animate="enter" exit="exit">
            <DayDetail data={data} date={selected} today={today} />
          </motion.div>
        </AnimatePresence>
      </motion.section>

      {/* By ritual */}
      <motion.section
        variants={sectionVariants}
        custom={4}
        initial="initial"
        animate="enter"
        aria-labelledby="history-label"
        style={{ marginTop: 'var(--section-gap)' }}
      >
        <SectionHeader id="history-label" label={t.journey.history} meta={t.journey.historySpan} />
        {histories.length === 0 ? (
          <p className="border-y border-line py-6 text-meta text-faint">{t.journey.historyEmpty}</p>
        ) : (
          <ul className="border-t border-line">
            {histories.map((h) => (
              <li key={h.routineId} className="border-b border-line py-4">
                <div className="flex items-baseline justify-between gap-4">
                  <p className={`min-w-0 truncate ${h.archived || h.deleted ? 'text-mute' : 'text-ivory'}`}>
                    {h.title}
                    {h.archived || h.deleted ? (
                      <span className="eyebrow ml-3 text-faint">{h.deleted ? t.journey.removedTag : t.journey.archivedTag}</span>
                    ) : null}
                  </p>
                  <span className="numeric shrink-0 text-meta text-mute">{h.scheduled ? t.journey.of(h.done, h.scheduled) : '—'}</span>
                </div>
                <div
                  className="mt-3 grid gap-[3px]"
                  style={{ gridTemplateColumns: `repeat(${h.cells.length}, minmax(0, 1fr))` }}
                  role="img"
                  aria-label={`${h.title}: ${t.journey.of(h.done, h.scheduled)}`}
                >
                  {h.cells.map((c) => (
                    <span
                      key={c.date}
                      title={`${formatShortDate(c.date, t)} — ${
                        c.state === 'done' ? t.journey.cellDone : c.state === 'open' ? t.journey.cellOpen : t.journey.cellNone
                      }`}
                      className="flex h-3 items-end justify-center"
                    >
                      {c.state === 'done' ? (
                        <span className="block h-3 w-full max-w-[4px] bg-gold/90" />
                      ) : c.state === 'open' ? (
                        <span className="block h-3 w-full max-w-[4px] border border-line-strong" />
                      ) : (
                        <span className="block h-px w-full max-w-[4px] bg-line-strong" />
                      )}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </motion.section>

      {/* Reflections */}
      <motion.section
        variants={sectionVariants}
        custom={5}
        initial="initial"
        animate="enter"
        aria-labelledby="reflections-label"
        style={{ marginTop: 'var(--section-gap)' }}
      >
        <SectionHeader id="reflections-label" label={t.journey.reflections} meta={<span className="capitalize">{formatMonthShort(month, t)}</span>} />
        {monthReflections.length === 0 ? (
          <p className="border-y border-line py-6 text-meta text-faint">{t.journey.reflectionsEmpty}</p>
        ) : (
          <ul className="border-t border-line">
            {monthReflections.map((d) => (
              <li key={d.date} className="border-b border-line py-6">
                <button type="button" className="eyebrow mb-3 min-h-8 hover:text-ivory" onClick={() => setSelected(d.date)}>
                  {formatFullDate(d.date, t)}
                </button>
                <Answers day={d} />
              </li>
            ))}
          </ul>
        )}
      </motion.section>
    </div>
  );
}

function formatMonthShort(month: DateKey, t: Strings) {
  return new Intl.DateTimeFormat(t.locale, { month: 'long' }).format(fromDateKey(month));
}

function hasAnswers(d: DayRecord) {
  const i = d.intention;
  return !!(i.mind || i.focus || i.room || i.who || i.attention || i.reflection);
}

function Figure({ label, c, t, className = '' }: { label: string; c: Consistency; t: Strings; className?: string }) {
  return (
    <div className={`py-6 ${className}`}>
      <p className="eyebrow">{label}</p>
      <p className="display numeric mt-3 text-[2.6rem] leading-none text-ivory">
        {c.ratio === null ? '—' : `${Math.round(c.ratio * 100)}`}
        {c.ratio === null ? null : <span className="ml-1 text-[1.4rem] text-mute">%</span>}
      </p>
      <p className="mt-3 text-meta text-mute">
        {c.ratio === null ? t.journey.noData : `${t.journey.of(c.done, c.total)} · ${t.journey.observed(c.daysObserved)}`}
      </p>
    </div>
  );
}

function Answers({ day }: { day: DayRecord }) {
  const t = useT();
  const lang = useLanguage();
  const i = day.intention;
  // The current three questions, then any answers from the earlier question set on that day.
  const rows = [
    { q: t.today.questions.mind, a: i.mind },
    { q: t.today.questions.focus, a: i.focus },
    { q: t.today.questions.room, a: i.room },
    { q: t.today.who, a: day.intention.who },
    { q: t.today.attention, a: day.intention.attention },
    { q: reflectionText(day.intention.reflectionId, lang) ?? '', a: day.intention.reflection },
  ].filter((r) => r.a);
  if (rows.length === 0) return <p className="text-meta text-faint">{t.journey.noAnswers}</p>;
  return (
    <dl className="space-y-4">
      {rows.map((r) => (
        <div key={r.q}>
          <dt className="display text-[1.1rem] text-mute">{r.q}</dt>
          <dd className="mt-1 text-ivory/85">{r.a}</dd>
        </div>
      ))}
    </dl>
  );
}

function DayDetail({ data, date, today }: { data: AppData; date: DateKey; today: DateKey }) {
  const t = useT();
  const s = dayState(data, date, today);
  const day = data.days[date];
  const tasks = data.tasks.filter((x) => x.date === date);

  return (
    <div className="border-t border-line pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="display text-[1.5rem] text-ivory">{formatFullDate(date, t)}</h3>
        {s.kind === 'recorded' ? (
          <span className="eyebrow">
            <Counter done={s.done} total={s.total} />
          </span>
        ) : null}
      </div>

      {s.kind === 'unrecorded' ? <p className="mt-4 text-meta text-faint">{t.journey.unrecordedBody}</p> : null}
      {s.kind === 'future' ? <p className="mt-4 text-meta text-faint">{t.journey.futureBody}</p> : null}
      {s.kind === 'rest' ? <p className="mt-4 text-meta text-faint">{t.journey.restBody}</p> : null}

      {day && day.rituals.length > 0 ? (
        <div className="mt-6">
          <p className="eyebrow mb-2">{t.journey.dayRituals}</p>
          <ul>
            {day.rituals.map((r) => (
              <li key={r.routineId} className="flex items-center gap-3 py-1.5">
                <Checkmark checked={!!r.completedAt} size={18} />
                <span className="sr-only">{r.completedAt ? t.journey.cellDone : t.journey.cellOpen}:</span>
                <span className={r.completedAt ? 'text-ivory' : 'text-mute'}>{r.title}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tasks.length > 0 ? (
        <div className="mt-6">
          <p className="eyebrow mb-2">{t.journey.dayPriorities}</p>
          <ul>
            {tasks.map((x) => (
              <li key={x.id} className="flex items-center gap-3 py-1.5">
                <Checkmark checked={!!x.completedAt} size={18} />
                <span className="sr-only">{x.completedAt ? t.journey.cellDone : t.journey.cellOpen}:</span>
                <span className={x.completedAt ? 'text-ivory' : 'text-mute'}>{x.title}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {day && hasAnswers(day) ? (
        <div className="mt-6">
          <p className="eyebrow mb-3">{t.journey.dayAnswers}</p>
          <Answers day={day} />
        </div>
      ) : null}
    </div>
  );
}
