import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { fadeVariants, sheetVariants } from '../design/motion';
import { Icon } from './Icon';
import { IconButton } from './ui';

/**
 * Modal surface. Bottom sheet on mobile, centred panel on desktop.
 * Escape closes, focus moves inside on open and returns to the trigger on close.
 */
export function Sheet({
  open,
  onClose,
  title,
  eyebrow,
  closeLabel,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md';
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const preferred = panel.querySelector<HTMLElement>('[data-autofocus]');
      (preferred ?? panel).focus({ preventScroll: true });
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        // Keep keyboard focus within the sheet.
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), textarea, select, a[href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      returnFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <motion.div
            className="absolute inset-0 bg-veil backdrop-blur-[6px]"
            variants={fadeVariants}
            initial="initial"
            animate="enter"
            exit="exit"
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            variants={sheetVariants}
            initial="initial"
            animate="enter"
            exit="exit"
            className={`relative flex max-h-[92dvh] w-full flex-col border-t border-line bg-navy md:rounded-[var(--radius-soft)] md:border ${
              size === 'sm' ? 'md:max-w-[26rem]' : 'md:max-w-[34rem]'
            }`}
            style={{ paddingBottom: 'var(--safe-bottom)' }}
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-6 md:px-8 md:pt-8">
              <div>
                {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
                <h2 id={titleId} className="display text-[1.75rem] text-ivory">
                  {title}
                </h2>
              </div>
              <IconButton label={closeLabel} onClick={onClose} className="-mt-2 -mr-3">
                <Icon name="close" />
              </IconButton>
            </div>
            <div className="overflow-y-auto px-6 pt-4 pb-6 md:px-8 md:pb-8">{children}</div>
            {footer ? (
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-6 py-4 md:px-8">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
