import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { ProgressLine } from '../../components/Progress';
import { TextButton } from '../../components/ui';
import { transition } from '../../design/motion';
import { useT } from '../../i18n';
import { goalProgress, isAchieved } from '../../lib/challenges';
import type { GoalChallenge } from '../../state/schema';
import { actions } from '../../state/store';
import { MAX_GOAL_TARGET } from '../../state/validate';

/**
 * Progress for a goal with a numeric target: a hairline, "2 / 3 books",
 * one tap for +1, and an optional field for larger amounts (e.g. +140 pages).
 */
export function GoalProgress({ goal, interactive }: { goal: GoalChallenge; interactive: boolean }) {
  const t = useT();
  const [adding, setAdding] = useState(false);
  const [amount, setAmount] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  if (goal.target === null) return null;

  const current = goalProgress(goal);
  const achieved = isAchieved(goal);

  const submit = () => {
    const n = Number(amount);
    if (Number.isInteger(n) && n >= 1 && n <= MAX_GOAL_TARGET) actions.addGoalProgress(goal.id, n);
    setAmount('');
    setAdding(false);
  };

  return (
    <div>
      <ProgressLine value={current / goal.target} className="mt-3" />
      <div className="mt-1 flex min-h-11 items-center justify-between gap-4">
        <span className={`numeric text-meta ${achieved ? 'text-gold' : 'text-mute'}`}>
          {t.challenges.progress(current, goal.target, goal.unit)}
        </span>
        {interactive ? (
          <span className="-mr-1 flex items-center gap-3">
            <TextButton onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
              {t.challenges.addAmount}
            </TextButton>
            <TextButton tone="accent" className="numeric" onClick={() => actions.addGoalProgress(goal.id, 1)} aria-label={t.challenges.addOne(goal.title)}>
              +1
            </TextButton>
          </span>
        ) : null}
      </div>

      <AnimatePresence initial={false}>
        {adding ? (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={transition.base}
            className="overflow-hidden"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <AutoFocus target={inputRef} />
            <div className="flex items-center gap-4 pb-2">
              <input
                ref={inputRef}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_GOAL_TARGET}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setAdding(false);
                  }
                }}
                placeholder={goal.unit ? `${t.challenges.amount} (${goal.unit})` : t.challenges.amount}
                aria-label={t.challenges.amount}
                className="field numeric flex-1"
                enterKeyHint="done"
              />
              <TextButton type="submit" tone="accent">
                {t.challenges.add}
              </TextButton>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function AutoFocus({ target }: { target: React.RefObject<HTMLInputElement | null> }) {
  useEffect(() => {
    target.current?.focus({ preventScroll: true });
  }, [target]);
  return null;
}
