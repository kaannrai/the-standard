import { useEffect, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { Button, IconButton, Segmented, TextButton } from '../../components/ui';
import { formatShortDate, useT } from '../../i18n';
import { addDays, fromDateKey, isDateKey, toDateKey, type DateKey } from '../../lib/date';
import type { Challenge } from '../../state/schema';
import { actions, useStore, type ChallengeInput } from '../../state/store';
import { MAX_GOAL_TARGET } from '../../state/validate';

const PRESETS = [7, 9, 21, 30];
type Kind = Challenge['kind'];
type StartChoice = 'today' | 'tomorrow' | 'custom';
type DeadlineChoice = 'week' | 'month' | 'quarter' | 'custom';

function addMonths(date: DateKey, months: number): DateKey {
  const d = fromDateKey(date);
  const target = new Date(d.getFullYear(), d.getMonth() + months, d.getDate());
  // Clamp to the month's last day (e.g. 31 January + 1 month → 28/29 February).
  if (target.getDate() !== d.getDate()) target.setDate(0);
  return toDateKey(target);
}

/** Create or edit a challenge: "every day for N days" or "by a date". */
export function ChallengeEditor({
  open,
  challenge,
  onClose,
  onRequestDelete,
}: {
  open: boolean;
  challenge: Challenge | null;
  onClose: () => void;
  onRequestDelete: (c: Challenge) => void;
}) {
  const t = useT();
  const today = useStore((s) => s.today);
  const tomorrow = addDays(today, 1);
  const presetDeadlines: Record<Exclude<DeadlineChoice, 'custom'>, DateKey> = {
    week: addDays(today, 6),
    month: addMonths(today, 1),
    quarter: addMonths(today, 3),
  };

  // Keep the live version so the recorded-entries list reflects removals immediately.
  const live = useStore((s) => (challenge ? s.data.challenges.find((c) => c.id === challenge.id) ?? null : null));

  const [kind, setKind] = useState<Kind>('daily');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [start, setStart] = useState<StartChoice>('today');
  const [customDate, setCustomDate] = useState<DateKey>(today);
  const [days, setDays] = useState('9');
  const [deadlineChoice, setDeadlineChoice] = useState<DeadlineChoice>('month');
  const [customDeadline, setCustomDeadline] = useState<DateKey>(presetDeadlines.month);
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setKind(challenge?.kind ?? 'daily');
    setTitle(challenge?.title ?? '');
    setNote(challenge?.note ?? '');
    const s = challenge?.startDate ?? today;
    setStart(s === today ? 'today' : s === tomorrow ? 'tomorrow' : 'custom');
    setCustomDate(s);
    setDays(String(challenge?.kind === 'daily' ? challenge.days : 9));
    if (challenge?.kind === 'goal') {
      setDeadlineChoice('custom');
      setCustomDeadline(challenge.deadline);
      setTarget(challenge.target === null ? '' : String(challenge.target));
      setUnit(challenge.unit);
    } else {
      setDeadlineChoice('month');
      setCustomDeadline(presetDeadlines.month);
      setTarget('');
      setUnit('');
    }
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, challenge]);

  const clearError = () => setError(null);
  const startDate = start === 'today' ? today : start === 'tomorrow' ? tomorrow : customDate;
  const deadline = deadlineChoice === 'custom' ? customDeadline : presetDeadlines[deadlineChoice];

  const submit = () => {
    if (!title.trim()) return setError(t.rituals.nameRequired);
    let input: ChallengeInput;
    if (kind === 'daily') {
      const n = Number(days);
      if (!Number.isInteger(n) || n < 1 || n > 366) return setError(t.challenges.lengthRequired);
      if (!isDateKey(startDate)) return setError(t.challenges.dateRequired);
      input = { kind, title, note, startDate, days: n };
    } else {
      // A goal starts when it is created; editing keeps its original start.
      const goalStart = challenge?.startDate ?? today;
      const minDeadline = challenge ? goalStart : today;
      if (!isDateKey(deadline) || deadline < minDeadline) return setError(t.challenges.deadlineInvalid);
      const raw = target.trim();
      const n = raw === '' ? null : Number(raw);
      if (n !== null && (!Number.isInteger(n) || n < 1 || n > MAX_GOAL_TARGET)) return setError(t.challenges.targetInvalid);
      input = { kind, title, note, startDate: goalStart, deadline, target: n, unit: n === null ? '' : unit };
    }
    if (challenge) actions.updateChallenge(challenge.id, input);
    else actions.createChallenge(input);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={challenge ? t.challenges.editTitle : t.challenges.newTitle}
      closeLabel={t.common.close}
      footer={
        <>
          {challenge ? (
            <TextButton tone="danger" className="mr-auto" onClick={() => onRequestDelete(challenge)}>
              {t.common.delete}
            </TextButton>
          ) : null}
          <Button tone="quiet" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="challenge-form">
            {challenge ? t.common.save : t.challenges.create}
          </Button>
        </>
      }
    >
      <form
        id="challenge-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-8"
      >
        {!challenge ? (
          <fieldset>
            <legend className="eyebrow mb-1">{t.challenges.kind}</legend>
            <Segmented<Kind>
              label={t.challenges.kind}
              layoutId="challenge-kind"
              value={kind}
              onChange={(v) => {
                setKind(v);
                clearError();
              }}
              options={[
                { value: 'daily', label: t.challenges.kindDaily },
                { value: 'goal', label: t.challenges.kindGoal },
              ]}
            />
          </fieldset>
        ) : null}

        <label className="block">
          <span className="eyebrow">{t.challenges.name}</span>
          <input
            data-autofocus
            value={title}
            maxLength={80}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError();
            }}
            placeholder={kind === 'daily' ? t.challenges.namePlaceholder : t.challenges.goalNamePlaceholder}
            className="field mt-2 font-display text-[1.35rem]"
            enterKeyHint="next"
          />
        </label>

        {kind === 'daily' ? (
          <>
            <label className="block">
              <span className="eyebrow">{t.challenges.note}</span>
              <input
                value={note}
                maxLength={120}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.challenges.notePlaceholder}
                className="field mt-2"
                enterKeyHint="done"
              />
            </label>

            <fieldset>
              <legend className="eyebrow mb-1">{t.challenges.start}</legend>
              <Segmented<StartChoice>
                label={t.challenges.start}
                layoutId="challenge-start"
                value={start}
                onChange={(v) => {
                  setStart(v);
                  clearError();
                }}
                options={[
                  { value: 'today', label: t.challenges.today },
                  { value: 'tomorrow', label: t.challenges.tomorrow },
                  { value: 'custom', label: t.challenges.otherDate },
                ]}
              />
              {start === 'custom' ? (
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => {
                    setCustomDate(e.target.value);
                    clearError();
                  }}
                  aria-label={t.challenges.start}
                  className="field mt-2 [color-scheme:dark]"
                />
              ) : null}
            </fieldset>

            <fieldset>
              <div className="flex items-baseline justify-between gap-4">
                <legend className="eyebrow">{t.challenges.length}</legend>
                <div className="-mr-1 flex gap-4">
                  {PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setDays(String(n));
                        clearError();
                      }}
                      className={`numeric min-h-9 text-meta transition-colors ${Number(days) === n ? 'text-gold' : 'text-mute hover:text-ivory'}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={366}
                value={days}
                onChange={(e) => {
                  setDays(e.target.value);
                  clearError();
                }}
                aria-label={t.challenges.length}
                className="field numeric mt-2 font-display text-[1.35rem]"
              />
            </fieldset>
          </>
        ) : (
          <>
            <fieldset>
              <legend className="eyebrow mb-1">{t.challenges.deadline}</legend>
              <Segmented<DeadlineChoice>
                label={t.challenges.deadline}
                layoutId="challenge-deadline"
                value={deadlineChoice}
                onChange={(v) => {
                  setDeadlineChoice(v);
                  if (v === 'custom') setCustomDeadline(deadline);
                  clearError();
                }}
                options={[
                  { value: 'week', label: t.challenges.inAWeek },
                  { value: 'month', label: t.challenges.inAMonth },
                  { value: 'quarter', label: t.challenges.inThreeMonths },
                  { value: 'custom', label: t.challenges.otherDate },
                ]}
              />
              {deadlineChoice === 'custom' ? (
                <input
                  type="date"
                  value={customDeadline}
                  min={challenge ? challenge.startDate : today}
                  onChange={(e) => {
                    setCustomDeadline(e.target.value);
                    clearError();
                  }}
                  aria-label={t.challenges.deadline}
                  className="field mt-2 [color-scheme:dark]"
                />
              ) : (
                <p className="mt-1 text-meta text-faint">{isDateKey(deadline) ? formatShortDate(deadline, t) : ''}</p>
              )}
            </fieldset>

            <div className="grid grid-cols-[1fr_1fr] gap-6">
              <label className="block">
                <span className="eyebrow">{t.challenges.target}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_GOAL_TARGET}
                  value={target}
                  onChange={(e) => {
                    setTarget(e.target.value);
                    clearError();
                  }}
                  placeholder="—"
                  className="field numeric mt-2 font-display text-[1.35rem]"
                />
              </label>
              <label className="block">
                <span className="eyebrow">{t.challenges.unit}</span>
                <input
                  value={unit}
                  maxLength={24}
                  disabled={target.trim() === ''}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder={t.challenges.unitPlaceholder}
                  className="field mt-2 font-display text-[1.35rem] disabled:opacity-40"
                />
              </label>
            </div>
            <p className="-mt-5 text-meta text-faint">{t.challenges.targetPlaceholder}</p>

            {live?.kind === 'goal' && live.target !== null ? (
              <div>
                <p className="eyebrow mb-2">{t.challenges.entries}</p>
                {live.log.length === 0 ? (
                  <p className="text-meta text-faint">{t.challenges.noEntries}</p>
                ) : (
                  <ul className="border-t border-line">
                    {[...live.log].reverse().map((e) => (
                      <li key={e.id} className="flex min-h-11 items-center justify-between border-b border-line">
                        <span className="numeric text-meta text-mute">
                          {formatShortDate(e.date, t)} <span className="ml-3 text-ivory">+{e.amount}</span>
                        </span>
                        <IconButton
                          tone="danger"
                          label={t.challenges.removeEntry(e.amount, formatShortDate(e.date, t))}
                          onClick={() => actions.removeGoalEntry(live.id, e.id)}
                          className="-mr-3"
                        >
                          <Icon name="close" size={14} />
                        </IconButton>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </>
        )}

        {error ? (
          <p role="alert" className="text-meta text-caution">
            {error}
          </p>
        ) : null}
      </form>
    </Sheet>
  );
}
