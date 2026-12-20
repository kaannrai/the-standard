import { useEffect, useState } from 'react';
import { Sheet } from '../../components/Sheet';
import { Button, Segmented, TextButton } from '../../components/ui';
import { useT, weekdayName } from '../../i18n';
import { WEEK_ORDER, type Weekday } from '../../lib/date';
import type { Period, Routine } from '../../state/schema';
import { actions } from '../../state/store';

const ALL: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5];
const WEEKENDS: Weekday[] = [0, 6];

type PeriodChoice = Period | 'none';

/** Create or edit a ritual definition. Changes apply from today onward. */
export function RoutineEditor({
  open,
  routine,
  onClose,
  onRequestDelete,
}: {
  open: boolean;
  routine: Routine | null;
  onClose: () => void;
  onRequestDelete: (routine: Routine) => void;
}) {
  const t = useT();
  const [title, setTitle] = useState('');
  const [days, setDays] = useState<Weekday[]>(ALL);
  const [period, setPeriod] = useState<PeriodChoice>('none');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(routine?.title ?? '');
    setDays(routine?.weekdays ?? ALL);
    setPeriod(routine?.period ?? 'none');
    setError(null);
  }, [open, routine]);

  const toggleDay = (d: Weekday) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  const same = (a: Weekday[], b: Weekday[]) => a.length === b.length && a.every((x) => b.includes(x));

  const submit = () => {
    if (!title.trim()) return setError(t.rituals.nameRequired);
    if (days.length === 0) return setError(t.rituals.daysRequired);
    const payload = { title, weekdays: days, period: period === 'none' ? null : period };
    if (routine) actions.updateRoutine(routine.id, payload);
    else actions.createRoutine(payload);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={routine ? t.rituals.editTitle : t.rituals.newTitle}
      closeLabel={t.common.close}
      footer={
        <>
          {routine ? (
            <div className="mr-auto flex gap-2">
              <TextButton
                onClick={() => {
                  actions.setArchived(routine.id, true);
                  onClose();
                }}
              >
                {t.rituals.archive}
              </TextButton>
              <TextButton tone="danger" onClick={() => onRequestDelete(routine)}>
                {t.common.delete}
              </TextButton>
            </div>
          ) : null}
          <Button tone="quiet" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="routine-form">
            {routine ? t.common.save : t.rituals.create}
          </Button>
        </>
      }
    >
      <form
        id="routine-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-8"
      >
        <label className="block">
          <span className="eyebrow">{t.rituals.name}</span>
          <input
            data-autofocus
            value={title}
            maxLength={80}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            placeholder={t.rituals.namePlaceholder}
            className="field mt-2 font-display text-[1.35rem]"
            enterKeyHint="done"
          />
        </label>

        <fieldset>
          <div className="flex items-baseline justify-between gap-4">
            <legend className="eyebrow">{t.rituals.days}</legend>
            <div className="-mr-1 flex gap-3">
              {(
                [
                  [t.rituals.everyDay, ALL],
                  [t.rituals.weekdays, WEEKDAYS],
                  [t.rituals.weekends, WEEKENDS],
                ] as const
              ).map(([label, set]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setDays([...set]);
                    setError(null);
                  }}
                  className={`min-h-9 text-meta transition-colors ${same(days, [...set]) ? 'text-gold' : 'text-mute hover:text-ivory'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {WEEK_ORDER.map((d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  aria-label={weekdayName(d, t, 'long')}
                  onClick={() => {
                    toggleDay(d);
                    setError(null);
                  }}
                  className={`flex h-11 items-center justify-center rounded-[var(--radius-hair)] border text-meta transition-colors duration-200 ${
                    on ? 'border-gold/70 text-ivory' : 'border-line text-faint hover:text-mute'
                  }`}
                >
                  <span aria-hidden>{weekdayName(d, t, 'short').slice(0, 3)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="eyebrow mb-1">{t.rituals.timeOfDay}</legend>
          <Segmented<PeriodChoice>
            label={t.rituals.timeOfDay}
            layoutId="period-choice"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'none', label: t.rituals.none },
              { value: 'morning', label: t.periods.morning },
              { value: 'afternoon', label: t.periods.afternoon },
              { value: 'evening', label: t.periods.evening },
            ]}
          />
        </fieldset>

        {error ? (
          <p role="alert" className="text-meta text-caution">
            {error}
          </p>
        ) : routine ? (
          <p className="text-meta text-faint">{t.rituals.archiveHint}</p>
        ) : null}
      </form>
    </Sheet>
  );
}
