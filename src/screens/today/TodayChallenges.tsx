import { motion } from 'framer-motion';
import { Checkmark } from '../../components/Checkmark';
import { transition } from '../../design/motion';
import { useT } from '../../i18n';
import { dayNumber, daysLeft, isAchieved } from '../../lib/challenges';
import type { DateKey } from '../../lib/date';
import type { Challenge, DailyChallenge, GoalChallenge } from '../../state/schema';
import { actions } from '../../state/store';
import { GoalProgress } from '../rituals/GoalControls';

/** Running challenges on Today. Daily: one tap marks the day. Goal: one tap adds progress or marks it achieved. */
export function TodayChallenges({ today, challenges }: { today: DateKey; challenges: Challenge[] }) {
  return (
    <ul className="border-t border-line">
      {challenges.map((c) => (
        <li key={c.id} className="border-b border-line">
          {c.kind === 'daily' ? (
            <CheckRow
              title={c.title}
              note={c.note}
              done={!!c.completions[today]}
              meta={<DailyMeta c={c} today={today} />}
              onToggle={() => actions.toggleChallengeDay(c.id, today)}
            />
          ) : c.target === null ? (
            <CheckRow
              title={c.title}
              note={c.note}
              done={isAchieved(c)}
              meta={<GoalMeta c={c} today={today} />}
              onToggle={() => actions.toggleGoalAchieved(c.id)}
            />
          ) : (
            <div className="py-3">
              <div className="flex items-start justify-between gap-4">
                <span className="min-w-0 text-[1rem] leading-snug text-ivory">{c.title}</span>
                <span className="numeric shrink-0 text-meta text-mute">
                  <GoalMeta c={c} today={today} />
                </span>
              </div>
              <GoalProgress goal={c} interactive />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function DailyMeta({ c, today }: { c: DailyChallenge; today: DateKey }) {
  const t = useT();
  return <>{t.challenges.dayOf(dayNumber(c, today), c.days)}</>;
}

function GoalMeta({ c, today }: { c: GoalChallenge; today: DateKey }) {
  const t = useT();
  return <>{isAchieved(c) ? t.challenges.achieved : t.challenges.daysLeft(daysLeft(c, today))}</>;
}

function CheckRow({
  title,
  note,
  done,
  meta,
  onToggle,
}: {
  title: string;
  note: string;
  done: boolean;
  meta: React.ReactNode;
  onToggle: () => void;
}) {
  return (
    <button type="button" role="checkbox" aria-checked={done} onClick={onToggle} className="flex min-h-14 w-full items-center gap-4 py-3 text-left">
      <Checkmark checked={done} />
      <span className="min-w-0 flex-1">
        <motion.span
          className="block text-[1rem] leading-snug"
          initial={false}
          animate={{ color: done ? 'var(--color-mute)' : 'var(--color-ivory)' }}
          transition={transition.base}
        >
          {title}
        </motion.span>
        {note ? <span className="block text-meta text-mute">{note}</span> : null}
      </span>
      <span className="numeric shrink-0 text-meta text-mute">{meta}</span>
    </button>
  );
}
