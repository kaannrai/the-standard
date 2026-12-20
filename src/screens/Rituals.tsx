import { AnimatePresence, motion, Reorder, useDragControls } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { Button, SectionHeader, TextButton } from '../components/ui';
import { fadeVariants, rowVariants, sectionVariants, transition } from '../design/motion';
import { useT, weekdayName } from '../i18n';
import type { Strings } from '../i18n/en';
import { WEEK_ORDER, type Weekday } from '../lib/date';
import { sortRoutines } from '../lib/rituals';
import type { Period, Routine } from '../state/schema';
import { actions, useStore } from '../state/store';
import { Challenges } from './rituals/Challenges';
import { RoutineEditor } from './rituals/RoutineEditor';

export function scheduleSummary(days: Weekday[], t: Strings): string {
  const has = (set: number[]) => set.length === days.length && set.every((d) => days.includes(d as Weekday));
  if (days.length === 7) return t.rituals.everyDay;
  if (has([1, 2, 3, 4, 5])) return t.rituals.weekdays;
  if (has([0, 6])) return t.rituals.weekends;
  return WEEK_ORDER.filter((d) => days.includes(d))
    .map((d) => weekdayName(d, t, 'short'))
    .join(' · ');
}

type RitualsView = 'daily' | 'challenges';
const VIEWS: RitualsView[] = ['daily', 'challenges'];

function viewFromHash(): RitualsView {
  return window.location.hash.replace(/^#\/?/, '').split('/')[1] === 'challenges' ? 'challenges' : 'daily';
}

/** The Rituals view lives in the address (#/rituals, #/rituals/challenges) so Back and reloads keep it. */
function useRitualsView(): [RitualsView, (v: RitualsView) => void] {
  const [view, setView] = useState<RitualsView>(viewFromHash);
  useEffect(() => {
    const onHash = () => setView(viewFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const change = (v: RitualsView) => {
    if (v === view) return;
    window.location.hash = v === 'daily' ? '/rituals' : '/rituals/challenges';
    setView(v);
  };
  return [view, change];
}

/** Two editorial headings that switch between the Rituals views. */
function ViewTabs({ view, onChange }: { view: RitualsView; onChange: (v: RitualsView) => void }) {
  const t = useT();
  const refs = useRef<Record<RitualsView, HTMLButtonElement | null>>({ daily: null, challenges: null });
  const labels: Record<RitualsView, string> = { daily: t.rituals.tabDaily, challenges: t.rituals.tabChallenges };

  return (
    <div role="tablist" aria-label={t.rituals.title} className="mt-4 flex items-end gap-6 border-b border-line md:gap-10">
      {VIEWS.map((v, i) => {
        const active = v === view;
        return (
          <button
            key={v}
            ref={(el) => {
              refs.current[v] = el;
            }}
            id={`rituals-tab-${v}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`rituals-panel-${v}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(v)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
              e.preventDefault();
              const next = VIEWS[(i + (e.key === 'ArrowRight' ? 1 : VIEWS.length - 1)) % VIEWS.length];
              onChange(next);
              refs.current[next]?.focus();
            }}
            className={`display relative whitespace-nowrap pb-3 text-[1.65rem] leading-none transition-colors duration-200 md:text-[2.75rem] ${
              active ? 'text-ivory' : 'text-mute hover:text-ivory'
            }`}
          >
            {labels[v]}
            {active ? (
              <motion.span layoutId="rituals-view" className="absolute inset-x-0 -bottom-px h-px bg-gold" transition={transition.indicator} />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Rituals() {
  const t = useT();
  const [view, setView] = useRitualsView();
  const routines = useStore((s) => s.data.routines);
  const [editing, setEditing] = useState<Routine | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Routine | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const active = useMemo(() => sortRoutines(routines.filter((r) => !r.archived)), [routines]);
  const archived = useMemo(() => routines.filter((r) => r.archived).sort((a, b) => a.title.localeCompare(b.title)), [routines]);

  const groups = useMemo(() => {
    const order: (Period | null)[] = ['morning', 'afternoon', 'evening', null];
    return order.map((p) => ({ period: p, items: active.filter((r) => r.period === p) })).filter((g) => g.items.length);
  }, [active]);
  const showHeadings = groups.length > 1 || (groups.length === 1 && groups[0].period !== null);

  const openEditor = (routine: Routine | null) => {
    setEditing(routine);
    setEditorOpen(true);
  };

  return (
    <div className="column pb-10">
      <motion.header variants={sectionVariants} custom={0} initial="initial" animate="enter" className="pt-10 md:pt-16">
        <h1 className="eyebrow">{t.rituals.title}</h1>
        <ViewTabs view={view} onChange={setView} />
      </motion.header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          id={`rituals-panel-${view}`}
          role="tabpanel"
          aria-labelledby={`rituals-tab-${view}`}
          variants={fadeVariants}
          initial="initial"
          animate="enter"
          exit="exit"
        >
          {view === 'daily' ? (
            <>
      <motion.div variants={sectionVariants} custom={1} initial="initial" animate="enter" className="mt-8 flex flex-col items-start gap-5 sm:flex-row sm:justify-between sm:gap-8">
        <p className="max-w-[36ch] text-mute">{t.rituals.intro}</p>
        <Button onClick={() => openEditor(null)} className="inline-flex shrink-0 items-center gap-2">
          <Icon name="plus" size={14} />
          {t.rituals.new}
        </Button>
      </motion.div>

      <motion.div
        variants={sectionVariants}
        custom={2}
        initial="initial"
        animate="enter"
        className="space-y-10"
        style={{ marginTop: 'var(--section-gap)' }}
      >
        {active.length === 0 ? (
          <div className="border-y border-line py-8">
            <p className="text-faint">{t.rituals.empty}</p>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.period ?? 'anytime'} aria-label={t.periods[g.period ?? 'anytime']}>
              {showHeadings ? <SectionHeader label={t.periods[g.period ?? 'anytime']} /> : null}
              <ReorderList
                items={g.items}
                onEdit={openEditor}
                onAnnounce={setAnnouncement}
              />
            </section>
          ))
        )}

        {archived.length > 0 ? (
          <section aria-labelledby="archived-label">
            <button
              type="button"
              aria-expanded={showArchived}
              onClick={() => setShowArchived((v) => !v)}
              className="flex min-h-11 w-full items-center justify-between"
            >
              <span id="archived-label" className="eyebrow">
                {t.rituals.archived}
              </span>
              <span className="eyebrow numeric flex items-center gap-2">
                {String(archived.length).padStart(2, '0')}
                <Icon
                  name="chevron-right"
                  size={14}
                  className={`transition-transform duration-300 ${showArchived ? 'rotate-90' : ''}`}
                />
              </span>
            </button>
            <AnimatePresence initial={false}>
              {showArchived ? (
                <motion.ul
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={transition.base}
                  className="mt-3 overflow-hidden border-t border-line"
                >
                  {archived.map((r) => (
                    <li key={r.id} className="flex min-h-14 items-center gap-4 border-b border-line py-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-mute">{r.title}</p>
                        <p className="text-meta text-faint">{scheduleSummary(r.weekdays, t)}</p>
                      </div>
                      <TextButton onClick={() => actions.setArchived(r.id, false)}>{t.rituals.restore}</TextButton>
                      <TextButton tone="danger" onClick={() => setToDelete(r)}>
                        {t.common.delete}
                      </TextButton>
                    </li>
                  ))}
                </motion.ul>
              ) : null}
            </AnimatePresence>
          </section>
        ) : null}
      </motion.div>
            </>
          ) : (
            <Challenges />
          )}
        </motion.div>
      </AnimatePresence>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <RoutineEditor
        open={editorOpen}
        routine={editing}
        onClose={() => setEditorOpen(false)}
        onRequestDelete={(r) => {
          setEditorOpen(false);
          setToDelete(r);
        }}
      />

      <Sheet
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={t.rituals.deleteTitle}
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
                if (toDelete) actions.deleteRoutine(toDelete.id);
                setToDelete(null);
              }}
            >
              {t.common.delete}
            </Button>
          </>
        }
      >
        <p className="text-mute">{t.rituals.deleteBody}</p>
      </Sheet>
    </div>
  );
}

/** Drag (pointer or touch, via the handle) or arrow keys to reorder within a group. */
function ReorderList({
  items,
  onEdit,
  onAnnounce,
}: {
  items: Routine[];
  onEdit: (r: Routine) => void;
  onAnnounce: (message: string) => void;
}) {
  const t = useT();
  const [ids, setIds] = useState(() => items.map((r) => r.id));
  const idsRef = useRef(ids);
  idsRef.current = ids;
  const [dragging, setDragging] = useState(false);
  const byId = useMemo(() => new Map(items.map((r) => [r.id, r])), [items]);

  // Follow external changes when not mid-drag.
  const key = items.map((r) => r.id).join('|');
  useEffect(() => {
    if (!dragging) setIds(key ? key.split('|') : []);
  }, [key, dragging]);

  const commit = (next: string[]) => actions.reorderRoutines(next);

  const move = (id: string, delta: number) => {
    const from = ids.indexOf(id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= ids.length) return;
    const next = [...ids];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setIds(next);
    commit(next);
    const r = byId.get(id);
    if (r) onAnnounce(t.rituals.moved(r.title, to + 1, next.length));
  };

  return (
    <Reorder.Group axis="y" values={ids} onReorder={setIds} className="border-t border-line">
      {ids.map((id) => {
        const r = byId.get(id);
        if (!r) return null;
        return (
          <RoutineRow
            key={id}
            routine={r}
            onEdit={() => onEdit(r)}
            onMove={(delta) => move(id, delta)}
            onDragStart={() => setDragging(true)}
            onDragEnd={() => {
              setDragging(false);
              commit(idsRef.current);
            }}
          />
        );
      })}
    </Reorder.Group>
  );
}

function RoutineRow({
  routine,
  onEdit,
  onMove,
  onDragStart,
  onDragEnd,
}: {
  routine: Routine;
  onEdit: () => void;
  onMove: (delta: number) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const t = useT();
  const controls = useDragControls();

  return (
    <Reorder.Item
      value={routine.id}
      dragListener={false}
      dragControls={controls}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      variants={rowVariants}
      initial="initial"
      animate="enter"
      whileDrag={{ backgroundColor: 'var(--color-navy)', boxShadow: '0 12px 30px -18px rgba(0,0,0,0.8)' }}
      className="relative flex min-h-16 items-center gap-2 border-b border-line bg-obsidian"
    >
      <button
        type="button"
        aria-label={t.rituals.reorder(routine.title)}
        onPointerDown={(e) => {
          e.preventDefault();
          controls.start(e);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            onMove(-1);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            onMove(1);
          }
        }}
        className="-ml-3 flex size-11 shrink-0 cursor-grab touch-none items-center justify-center text-faint transition-colors hover:text-mute active:cursor-grabbing"
      >
        <Icon name="grip" size={18} />
      </button>
      <button
        type="button"
        onClick={onEdit}
        className="flex min-h-16 min-w-0 flex-1 items-center justify-between gap-4 py-3 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate text-[1rem] text-ivory">{routine.title}</span>
          <span className="block text-meta text-mute">{scheduleSummary(routine.weekdays, t)}</span>
        </span>
        <Icon name="chevron-right" size={16} className="shrink-0 text-faint" />
      </button>
    </Reorder.Item>
  );
}
