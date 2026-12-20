import { AnimatePresence, motion } from 'framer-motion';
import { sheetVariants } from '../design/motion';
import { Icon } from './Icon';
import { IconButton } from './ui';

/** A single, quiet notice above the navigation. */
export function Notice({ message, onDismiss, dismissLabel }: { message: string | null; onDismiss: () => void; dismissLabel: string }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 md:bottom-8"
      style={{ bottom: 'calc(4.75rem + var(--safe-bottom))' }}
      role="status"
      aria-live="polite"
    >
      <AnimatePresence>
        {message ? (
          <motion.div
            key={message}
            variants={sheetVariants}
            initial="initial"
            animate="enter"
            exit="exit"
            className="pointer-events-auto flex max-w-[30rem] items-center gap-3 border border-line bg-navy py-1 pr-1 pl-5 text-meta text-ivory md:rounded-[var(--radius-soft)]"
          >
            <span className="py-2">{message}</span>
            <IconButton label={dismissLabel} onClick={onDismiss} className="shrink-0">
              <Icon name="close" size={14} />
            </IconButton>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
