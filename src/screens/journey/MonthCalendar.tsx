import { motion } from 'framer-motion';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/ui';
import { transition } from '../../design/motion';
import { formatFullDate, formatMonth, pad2, useT, weekdayName } from '../../i18n';
import { daysInMonth, fromDateKey, toDateKey, WEEK_ORDER, type DateKey } from '../../lib/date';
import { dayState, type DayState } from '../../lib/stats';
import type { AppData } from '../../state/schema';

/**
 * Restrained monthly calendar. A fine line under each date shows the share of rituals completed;
 * length carries the meaning, so it never relies on colour alone.
 */
export function MonthCalendar({
  data,
  month,
  today,
  selected,
  onSelect,
  onMonthChange,
  canGoBack,
  canGoForward,
}: {
  data: AppData;
  month: DateKey; // any date within the month (use the 1st)
  today: DateKey;
  selected: DateKey;
  onSelect: (d: DateKey) => void;
  onMonthChange: (delta: number) => void;
  canGoBack: boolean;
  canGoForward: boolean;
}) {
  const t = useT();
  const first = fromDateKey(month);
  const year = first.getFullYear();
  const m = first.getMonth();
  const count = daysInMonth(year, m);
  const leading = (first.getDay() + 6) % 7; // Monday-first offset
  const cells: (DateKey | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: count }, (_, i) => toDateKey(new Date(year, m, i + 1))),
  ];

  const describe = (date: DateKey, s: DayState) => {
    const label = formatFullDate(date, t);
    switch (s.kind) {
      case 'future':
        return `${label}. ${t.journey.future}`;
      case 'unrecorded':
        return `${label}. ${t.journey.unrecorded}`;
      case 'rest':
        return `${label}. ${t.journey.rest}`;
      case 'recorded':
        return `${label}. ${t.journey.of(s.done, s.total)}`;
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h3 className="display text-[1.6rem] text-ivory capitalize">{formatMonth(month, t)}</h3>
        <div className="-mr-3 flex">
          <IconButton label={t.journey.previousMonth} onClick={() => onMonthChange(-1)} disabled={!canGoBack} className="disabled:opacity-25">
            <Icon name="chevron-left" />
          </IconButton>
          <IconButton label={t.journey.nextMonth} onClick={() => onMonthChange(1)} disabled={!canGoForward} className="disabled:opacity-25">
            <Icon name="chevron-right" />
          </IconButton>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        <div aria-hidden className="contents">
          {WEEK_ORDER.map((d) => (
            <div key={d} className="eyebrow pb-3 text-center text-faint">
              {weekdayName(d, t, 'narrow')}
            </div>
          ))}
        </div>
        <div className="contents">
          {cells.map((date, i) => {
            if (!date) return <div key={`blank-${i}`} aria-hidden />;
            const s = dayState(data, date, today);
            const isToday = date === today;
            const isSelected = date === selected;
            const num = fromDateKey(date).getDate();
            return (
              <div key={date} className="flex justify-center">
                <button
                  type="button"
                  aria-label={describe(date, s)}
                  aria-pressed={isSelected}
                  aria-current={isToday ? 'date' : undefined}
                  disabled={s.kind === 'future'}
                  onClick={() => onSelect(date)}
                  className={`relative flex h-14 w-full max-w-14 flex-col items-center justify-center gap-2 rounded-[var(--radius-hair)] transition-colors duration-200 ${
                    isSelected ? 'bg-navy' : 'hover:bg-navy/60'
                  }`}
                >
                  <span
                    className={`numeric text-[0.9rem] ${
                      s.kind === 'future'
                        ? 'text-faint/60'
                        : s.kind === 'recorded'
                          ? 'text-ivory'
                          : 'text-mute'
                    } ${isToday ? 'font-semibold' : ''}`}
                  >
                    {pad2(num)}
                  </span>
                  <span aria-hidden className="relative block h-[2px] w-7">
                    {s.kind === 'recorded' ? (
                      <>
                        <span className="absolute inset-0 bg-line" />
                        <motion.span
                          className="absolute inset-y-0 left-0 w-full origin-left bg-gold"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: s.ratio }}
                          transition={transition.indicator}
                        />
                      </>
                    ) : s.kind === 'rest' ? (
                      <span className="absolute top-0 left-1/2 h-px w-2 -translate-x-1/2 bg-mute/60" />
                    ) : null}
                  </span>
                  {isToday ? <span aria-hidden className="absolute top-1.5 right-1.5 size-1 rounded-full bg-gold" /> : null}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-5 text-meta text-faint">{t.journey.legend}</p>
    </div>
  );
}
