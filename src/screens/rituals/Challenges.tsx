import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { Button } from '../../components/ui';
import { sectionVariants, transition } from '../../design/motion';
import { formatShortDate, useT } from '../../i18n';
import { Checkmark } from '../../components/Checkmark';
import { challengeCells, challengeStatus, dayNumber, daysLeft, doneCount, endDate, isAchieved, sortCurrent } from '../../lib/challenges';
import type { Challenge, DailyChallenge, GoalChallenge } from '../../state/schema';
import { actions, useStore } from '../../state/store';
import { ChallengeEditor } from './ChallengeEditor';
import { GoalProgress } from './GoalControls';

/** Time-bound challenges, kept beside the rituals they often grow from. */
export function Challenges() {
  const t = useT();
  const challenges = useStore((s) => s.data.challenges);
  const today = useStore((s) => s.today);
  const [editing, setEditing] = useState<Challenge | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Challenge | null>(null);
  const [showPast, setShowPast] = useState(false);

  const current = useMemo(() => sortCurrent(challenges.filter((c) => challengeStatus(c, today) !== 'finished')), [challenges, today]);
  const past = useMemo(
    () => challenges.filter((c) => challengeStatus(c, today) === 'finished').sort((a, b) => endDate(b).localeCompare(endDate(a))),
    [challenges, today],
  );

  const openEditor = (c: Challenge | null) => {
    setEditing(c);
    setEditorOpen(true);
  };

  return (
    <section aria-label={t.challenges.title}>
      <motion.div variants={sectionVariants} custom={1} initial="initial" animate="enter" className="mt-8 flex flex-col items-start gap-5 sm:flex-row sm:justify-between sm:gap-8">
        <p className="max-w-[36ch] text-mute">{t.challenges.intro}</p>
        <Button onClick={() => openEditor(null)} className="inline-flex shrink-0 items-center gap-2">
          <Icon name="plus" size={14} />
          {t.challenges.new}
        </Button>
      </motion.div>

      <motion.div variants={sectionVariants} custom={2} initial="initial" animate="enter" style={{ marginTop: 'var(--section-gap)' }}>
      {current.length === 0 ? (
        <p className="border-y border-line py-8 text-faint">{t.challenges.empty}</p>
      ) : (
        <ul className="border-t border-line">
          {current.map((c) => (
            <li key={c.id} className="border-b border-line py-5">
              <ChallengeItem challenge={c} today={today} onEdit={() => openEditor(c)} />
            </li>
          ))}
        </ul>
      )}

      {past.length > 0 ? (
        <div className="mt-6">
          <button
            type="button"
            aria-expanded={showPast}
            onClick={() => setShowPast((v) => !v)}
            className="flex min-h-11 w-full items-center justify-between"
          >
            <span className="eyebrow">{t.challenges.past}</span>
            <span className="eyebrow numeric flex items-center gap-2">
              {String(past.length).padStart(2, '0')}
              <Icon name="chevron-right" size={14} className={`transition-transform duration-300 ${showPast ? 'rotate-90' : ''}`} />
            </span>
          </button>
          <AnimatePresence initial={false}>
            {showPast ? (
              <motion.ul
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={transition.base}
                className="mt-3 overflow-hidden border-t border-line"
              >
                {past.map((c) => (
                  <li key={c.id} className="border-b border-line py-5">
                    <ChallengeItem challenge={c} today={today} onEdit={() => openEditor(c)} />
                  </li>
                ))}
              </motion.ul>
            ) : null}
          </AnimatePresence>
        </div>
      ) : null}
      </motion.div>

      <ChallengeEditor
        open={editorOpen}
        challenge={editing}
        onClose={() => setEditorOpen(false)}
        onRequestDelete={(c) => {
          setEditorOpen(false);
          setToDelete(c);
        }}
      />

      <Sheet
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={t.challenges.deleteTitle}
        eyebrow={toDelete?.title}
        closeLabel={t.common.close}
        size="sm"
        footer={
          <>
            <Button tone="quiet" onClick={() => setToDelete(null)} data-autofocus>
              {t.common.cancel}
            </Button>
            <Button
              tone="danger"
              onClick={() => {
                if (toDelete) actions.deleteChallenge(toDelete.id);
                setToDelete(null);
              }}
            >
              {t.common.delete}
            </Button>
          </>
        }
      >
        <p className="text-mute">{t.challenges.deleteBody}</p>
      </Sheet>
    </section>
  );
}

function ChallengeItem({ challenge: c, today, onEdit }: { challenge: Challenge; today: string; onEdit: () => void }) {
  return c.kind === 'daily' ? (
    <DailyItem challenge={c} today={today} onEdit={onEdit} />
  ) : (
    <GoalItem goal={c} today={today} onEdit={onEdit} />
  );
}

function ItemHeader({ title, note, meta, muted, onEdit }: { title: string; note: string; meta: string; muted: boolean; onEdit: () => void }) {
  return (
    <button type="button" onClick={onEdit} className="flex w-full items-start justify-between gap-4 text-left">
      <span className="min-w-0">
        <span className={`block truncate text-[1rem] ${muted ? 'text-mute' : 'text-ivory'}`}>{title}</span>
        {note ? <span className="block text-meta text-mute">{note}</span> : null}
      </span>
      <span className="numeric shrink-0 pt-0.5 text-meta text-mute">{meta}</span>
    </button>
  );
}

function GoalItem({ goal, today, onEdit }: { goal: GoalChallenge; today: string; onEdit: () => void }) {
  const t = useT();
  const status = challengeStatus(goal, today);
  const achieved = isAchieved(goal);
  const meta =
    status === 'upcoming'
      ? t.challenges.startsOn(formatShortDate(goal.startDate, t))
      : achieved
        ? t.challenges.achieved
        : status === 'finished'
          ? t.challenges.endedOn(formatShortDate(goal.deadline, t))
          : t.challenges.daysLeft(daysLeft(goal, today));

  return (
    <div>
      <ItemHeader title={goal.title} note={goal.note} meta={meta} muted={status === 'finished'} onEdit={onEdit} />
      {goal.target !== null ? (
        <GoalProgress goal={goal} interactive={status === 'active'} />
      ) : status !== 'upcoming' ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={achieved}
          onClick={() => actions.toggleGoalAchieved(goal.id)}
          className="mt-3 flex min-h-11 items-center gap-3 text-meta text-mute transition-colors hover:text-ivory"
        >
          <Checkmark checked={achieved} size={18} />
          {t.challenges.achieved}
        </button>
      ) : null}
      {status !== 'finished' ? (
        <p className="mt-1 text-meta text-faint">
          {t.challenges.deadline} · {formatShortDate(goal.deadline, t)}
        </p>
      ) : null}
    </div>
  );
}

function DailyItem({ challenge: c, today, onEdit }: { challenge: DailyChallenge; today: string; onEdit: () => void }) {
  const t = useT();
  const status = challengeStatus(c, today);
  const done = doneCount(c);
  const cells = challengeCells(c, today);

  const timing =
    status === 'upcoming'
      ? t.challenges.startsOn(formatShortDate(c.startDate, t))
      : status === 'active'
        ? t.challenges.dayOf(dayNumber(c, today), c.days)
        : t.challenges.endedOn(formatShortDate(endDate(c), t));

  return (
    <div>
      <ItemHeader title={c.title} note={c.note} meta={timing} muted={status === 'finished'} onEdit={onEdit} />

      <div
        className="mt-4 grid gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${Math.min(cells.length, 30)}, minmax(0, 1fr))` }}
      >
        {cells.map((cell) => {
          const label = t.challenges.markDay(formatShortDate(cell.date, t), cell.state === 'done');
          return (
            <button
              key={cell.date}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={cell.state === 'done'}
              disabled={cell.state === 'ahead'}
              onClick={() => actions.toggleChallengeDay(c.id, cell.date)}
              className="group flex h-6 items-end justify-center disabled:cursor-default"
            >
              {cell.state === 'done' ? (
                <span className="block h-3.5 w-full max-w-[8px] bg-gold/90" />
              ) : cell.state === 'open' ? (
                <span
                  className={`block h-3.5 w-full max-w-[8px] border transition-colors group-hover:border-mute ${
                    cell.date === today ? 'border-gold/70' : 'border-line-strong'
                  }`}
                />
              ) : (
                <span className="block h-px w-full max-w-[8px] bg-line-strong" />
              )}
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-meta text-faint">{t.challenges.doneOf(done, c.days)}</p>
    </div>
  );
}
