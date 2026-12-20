import { LayoutGroup, motion } from 'framer-motion';
import { transition } from '../design/motion';
import { useT } from '../i18n';
import { Icon } from './Icon';
import { IconButton, Wordmark } from './ui';

export type Route = 'today' | 'rituals' | 'journey';
export const ROUTES: Route[] = ['today', 'rituals', 'journey'];

/**
 * Desktop: restrained top bar (wordmark · sections · settings).
 * Mobile: wordmark + settings on top, sections in a refined bottom bar.
 * The active section carries a fine champagne line.
 */
export function TopBar({ route, onNavigate, onOpenPreferences }: { route: Route; onNavigate: (r: Route) => void; onOpenPreferences: () => void }) {
  const t = useT();
  return (
    <header
      className="sticky top-0 z-30 border-b border-line bg-obsidian/85 backdrop-blur-md"
      style={{ paddingTop: 'var(--safe-top)' }}
    >
      <div
        className="mx-auto flex h-16 max-w-[72rem] items-center justify-between"
        style={{ paddingInline: 'calc(var(--gutter) + var(--safe-left)) calc(var(--gutter) + var(--safe-right))' }}
      >
        <button type="button" onClick={() => onNavigate('today')} className="-ml-1 min-h-11 px-1" aria-label={t.nav.today}>
          <Wordmark />
        </button>

        <nav aria-label={t.nav.primary} className="hidden md:block">
          <NavItems route={route} onNavigate={onNavigate} layoutId="nav-top" variant="top" />
        </nav>

        <IconButton label={t.nav.preferences} onClick={onOpenPreferences} className="-mr-3">
          <Icon name="settings" />
        </IconButton>
      </div>
    </header>
  );
}

export function BottomBar({ route, onNavigate }: { route: Route; onNavigate: (r: Route) => void }) {
  const t = useT();
  return (
    <nav
      aria-label={t.nav.primary}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-obsidian/92 backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'var(--safe-bottom)' }}
    >
      <NavItems route={route} onNavigate={onNavigate} layoutId="nav-bottom" variant="bottom" />
    </nav>
  );
}

function NavItems({
  route,
  onNavigate,
  layoutId,
  variant,
}: {
  route: Route;
  onNavigate: (r: Route) => void;
  layoutId: string;
  variant: 'top' | 'bottom';
}) {
  const t = useT();
  return (
    <LayoutGroup id={layoutId}>
      <ul className={variant === 'top' ? 'flex gap-10' : 'grid h-16 grid-cols-3'}>
        {ROUTES.map((r) => {
          const active = r === route;
          return (
            <li key={r} className="relative flex justify-center">
              <button
                type="button"
                onClick={() => onNavigate(r)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-16 w-full items-center justify-center px-1 text-[0.72rem] font-medium tracking-[0.2em] uppercase transition-colors duration-300 ${
                  active ? 'text-ivory' : 'text-mute hover:text-ivory'
                }`}
              >
                {t.nav[r]}
                {active ? (
                  <motion.span
                    layoutId="active-indicator"
                    className={`absolute h-px bg-gold ${variant === 'top' ? 'inset-x-0 bottom-[-1px]' : 'top-[-1px] left-1/2 w-8 -translate-x-1/2'}`}
                    transition={transition.indicator}
                  />
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </LayoutGroup>
  );
}
