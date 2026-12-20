import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { BottomBar, ROUTES, TopBar, type Route } from './components/Navigation';
import { Notice } from './components/Notice';
import { pageVariants } from './design/motion';
import { useT } from './i18n';
import { todayKey } from './lib/date';
import { Journey } from './screens/Journey';
import { Preferences } from './screens/Preferences';
import { Rituals } from './screens/Rituals';
import { Today } from './screens/Today';
import { NamePrompt } from './screens/NamePrompt';
import { Welcome } from './screens/Welcome';
import { applyTheme } from './design/theme';
import { requestPersistence } from './state/storage';
import { actions, getSnapshot, useStore } from './state/store';

function routeFromHash(): Route {
  // Only the first segment names the section; Rituals keeps its own view after it (#/rituals/challenges).
  const r = window.location.hash.replace(/^#\/?/, '').split('/')[0] as Route;
  return ROUTES.includes(r) ? r : 'today';
}

/** The welcome plays on every opening, unless turned off in Preferences. */
function shouldWelcome(): boolean {
  return getSnapshot().data.preferences.welcomeAnimation;
}

/**
 * An installed app often resumes from memory instead of reopening.
 * Returning after this long counts as a new opening; a quick switch away and back does not.
 */
const RESUME_AS_OPENING_MS = 10 * 60_000;

export function App() {
  const t = useT();
  const language = useStore((s) => s.data.preferences.language);
  const reducePref = useStore((s) => s.data.preferences.reduceMotion);
  const theme = useStore((s) => s.data.preferences.theme);
  const saveFailed = useStore((s) => s.saveFailed);
  const loadNotice = useStore((s) => s.loadNotice);
  const systemReduced = useReducedMotion() ?? false;
  const reduced = reducePref || systemReduced;

  const [route, setRoute] = useState<Route>(routeFromHash);
  // First opening on this device: ask for a name once, then play the welcome.
  const [askName, setAskName] = useState(() => !getSnapshot().data.meta.namePrompted);
  const [welcome, setWelcome] = useState(() => !askName && shouldWelcome());
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Local date rollover (checked every 30 s and on resume), and the welcome again after a long time away.
  useEffect(() => {
    let hiddenAt: number | null = null;
    const checkDate = () => {
      const key = todayKey();
      if (key !== getSnapshot().today) actions.setToday(key);
    };
    const interval = window.setInterval(checkDate, 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        return;
      }
      checkDate();
      const away = hiddenAt !== null && Date.now() - hiddenAt >= RESUME_AS_OPENING_MS;
      if (away && getSnapshot().data.meta.namePrompted && shouldWelcome()) setWelcome(true);
      hiddenAt = null;
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, []);

  useEffect(() => {
    void requestPersistence();
    const onHash = () => setRoute(routeFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.reduceMotion = String(reducePref);
  }, [language, reducePref]);

  useEffect(() => {
    document.title = route === 'today' && (welcome || askName) ? 'THE STANDARD.' : `${t.titles[route]} · THE STANDARD.`;
  }, [route, t, welcome]);

  // Persistent problems surface as a notice.
  useEffect(() => {
    if (loadNotice === 'recovered-unreadable') setNotice(t.notices.recovered);
    else if (loadNotice === 'storage-unavailable') setNotice(t.notices.storageUnavailable);
  }, [loadNotice, t]);
  useEffect(() => {
    if (saveFailed && loadNotice !== 'storage-unavailable') setNotice(t.notices.saveFailed);
  }, [saveFailed, loadNotice, t]);

  const navigate = useCallback((r: Route) => {
    if (routeFromHash() !== r || !window.location.hash) window.location.hash = `/${r}`;
    setRoute(r);
    window.scrollTo({ top: 0 });
  }, []);

  const notify = useCallback((message: string) => setNotice(message), []);

  // Informational notices dismiss themselves after a while.
  useEffect(() => {
    if (!notice || notice === t.notices.saveFailed || notice === t.notices.storageUnavailable) return;
    const id = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(id);
  }, [notice, t]);

  return (
    <MotionConfig reducedMotion={reducePref ? 'always' : 'user'}>
      <div className="min-h-dvh pb-[calc(4rem+var(--safe-bottom))] md:pb-0">
        <TopBar route={route} onNavigate={navigate} onOpenPreferences={() => setPrefsOpen(true)} />

        <main id="main">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={route} variants={pageVariants} initial="initial" animate="enter" exit="exit">
              {route === 'today' ? <Today onNavigate={navigate} /> : null}
              {route === 'rituals' ? <Rituals /> : null}
              {route === 'journey' ? <Journey /> : null}
            </motion.div>
          </AnimatePresence>
        </main>

        <BottomBar route={route} onNavigate={navigate} />
      </div>

      <Preferences open={prefsOpen} onClose={() => setPrefsOpen(false)} notify={notify} />

      <Notice
        message={notice}
        dismissLabel={t.common.dismiss}
        onDismiss={() => {
          setNotice(null);
          if (loadNotice) actions.dismissLoadNotice();
        }}
      />

      <AnimatePresence>
        {askName ? (
          <NamePrompt
            key="name"
            reduced={reduced}
            onDone={() => {
              setAskName(false);
              setWelcome(shouldWelcome());
            }}
          />
        ) : welcome ? (
          <Welcome key="welcome" reduced={reduced} onDone={() => setWelcome(false)} />
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}
