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
import { Welcome } from './screens/Welcome';
import { applyTheme } from './design/theme';
import { requestPersistence } from './state/storage';
import { actions, getSnapshot, useStore } from './state/store';

function routeFromHash(): Route {
  // Only the first segment names the section; Rituals keeps its own view after it (#/rituals/challenges).
  const r = window.location.hash.replace(/^#\/?/, '').split('/')[0] as Route;
  return ROUTES.includes(r) ? r : 'today';
}

function shouldWelcome(): boolean {
  const { data, today } = getSnapshot();
  return data.preferences.welcomeAnimation && data.meta.lastWelcomeOn !== today;
}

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
  const [welcome, setWelcome] = useState(shouldWelcome);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Record the welcome as soon as it is shown, so later openings the same day go straight to Today.
  useEffect(() => {
    if (welcome) actions.markWelcomed(getSnapshot().today);
  }, [welcome]);

  // Local date rollover: while open (checked every 30 s) and on resume from the background.
  useEffect(() => {
    const check = (resumed: boolean) => {
      const key = todayKey();
      if (key === getSnapshot().today) return;
      actions.setToday(key);
      if (resumed && shouldWelcome()) setWelcome(true);
    };
    const interval = window.setInterval(() => check(false), 30_000);
    const onVisible = () => document.visibilityState === 'visible' && check(true);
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
    document.title = route === 'today' && welcome ? 'THE STANDARD.' : `${t.titles[route]} · THE STANDARD.`;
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

      <AnimatePresence>{welcome ? <Welcome key="welcome" reduced={reduced} onDone={() => setWelcome(false)} /> : null}</AnimatePresence>
    </MotionConfig>
  );
}
