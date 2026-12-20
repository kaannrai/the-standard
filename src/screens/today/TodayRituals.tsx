import { motion } from 'framer-motion';
import { Checkmark } from '../../components/Checkmark';
import { transition } from '../../design/motion';
import { useT } from '../../i18n';
import type { DateKey } from '../../lib/date';
import type { Period, RitualEntry } from '../../state/schema';
import { actions } from '../../state/store';

/** Today's scheduled rituals. One tap toggles completion. */
export function TodayRituals({ date, entries }: { date: DateKey; entries: RitualEntry[] }) {
  const t = useT();
  const groups = groupByPeriod(entries);
  const showHeadings = groups.length > 1 || (groups.length === 1 && groups[0].period !== null);

  return (
    <div className="space-y-8">
      {groups.map((g) => (
        <div key={g.period ?? 'anytime'}>
          {showHeadings ? (
            <h3 className="mb-1 text-meta tracking-[0.08em] text-mute">{t.periods[g.period ?? 'anytime']}</h3>
          ) : null}
          <ul className="border-t border-line">
            {g.entries.map((entry) => (
              <li key={entry.routineId} className="border-b border-line">
                <RitualToggle entry={entry} onToggle={() => actions.toggleRitual(date, entry.routineId)} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function RitualToggle({ entry, onToggle }: { entry: RitualEntry; onToggle: () => void }) {
  const done = !!entry.completedAt;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      onClick={onToggle}
      className="group flex min-h-14 w-full items-center gap-4 py-3 text-left"
    >
      <Checkmark checked={done} />
      <motion.span
        className="flex-1 text-[1rem] leading-snug"
        initial={false}
        animate={{ color: done ? 'var(--color-mute)' : 'var(--color-ivory)' }}
        transition={transition.base}
      >
        {entry.title}
      </motion.span>
    </button>
  );
}

export function groupByPeriod(entries: RitualEntry[]): { period: Period | null; entries: RitualEntry[] }[] {
  const order: (Period | null)[] = ['morning', 'afternoon', 'evening', null];
  return order
    .map((period) => ({ period, entries: entries.filter((e) => e.period === period) }))
    .filter((g) => g.entries.length > 0);
}
