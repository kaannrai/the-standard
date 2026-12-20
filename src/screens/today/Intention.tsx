import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useId, useRef, useState } from 'react';
import { transition } from '../../design/motion';
import { useT } from '../../i18n';
import { actions } from '../../state/store';
import type { DateKey } from '../../lib/date';
import { MORNING_QUESTIONS, type Intention as IntentionData, type MorningQuestion } from '../../state/schema';
import { MAX_ANSWER } from '../../state/validate';

type Field = MorningQuestion;

/**
 * The same three questions every morning: empty the mind, choose the one thing, give it a place in the day.
 * Reading is enough; answering is optional. Answer fields stay collapsed until the question is tapped.
 */
export function Intention({ date, intention }: { date: DateKey; intention: IntentionData }) {
  const t = useT();
  return (
    <ul className="divide-y divide-line border-y border-line">
      {MORNING_QUESTIONS.map((field) => (
        <IntentionItem key={field} date={date} field={field} question={t.today.questions[field]} value={intention[field]} />
      ))}
    </ul>
  );
}

function IntentionItem({ date, field, question, value }: { date: DateKey; field: Field; question: string; value: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelId = useId();

  // Keep in sync if the stored value changes elsewhere (e.g. after a restore).
  useEffect(() => {
    if (!open) setDraft(value);
  }, [value, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft, open]);

  const save = (next: string) => {
    setDraft(next);
    actions.setIntention(date, field, next.slice(0, MAX_ANSWER));
  };

  const close = () => {
    const trimmed = draft.trim();
    if (trimmed !== draft) save(trimmed);
    setOpen(false);
  };

  return (
    <li className="py-1">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        // Keep focus in the field while open, so the click below is the single close action.
        onMouseDown={(e) => open && e.preventDefault()}
        onClick={() => (open ? close() : setOpen(true))}
        className="group flex min-h-14 w-full items-start justify-between gap-6 py-3 text-left"
      >
        <span className="display text-[1.3rem] leading-snug text-ivory md:text-[1.4rem]">{question}</span>
        <span
          aria-hidden
          className={`mt-2.5 h-px w-4 shrink-0 transition-colors duration-300 ${
            value ? 'bg-gold' : 'bg-line-strong group-hover:bg-mute'
          }`}
        />
      </button>

      <div id={panelId}>
        <AnimatePresence initial={false} mode="wait">
          {open ? (
            <motion.div
              key="edit"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={transition.base}
              className="overflow-hidden"
            >
              <textarea
                ref={inputRef}
                rows={1}
                value={draft}
                maxLength={MAX_ANSWER}
                aria-label={t.today.answerLabel(question)}
                placeholder={t.today.answerPlaceholder}
                onChange={(e) => save(e.target.value)}
                onBlur={close}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    (e.target as HTMLTextAreaElement).blur();
                  }
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    (e.target as HTMLTextAreaElement).blur();
                  }
                }}
                className="field mb-4 resize-none leading-relaxed"
              />
            </motion.div>
          ) : value ? (
            <motion.p
              key="value"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={transition.fast}
              className="pb-4 text-ivory/75"
            >
              {value}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </li>
  );
}
