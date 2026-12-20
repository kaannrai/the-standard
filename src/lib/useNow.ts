import { useEffect, useState } from 'react';

/**
 * Current time, refreshed every minute and whenever the app returns to the foreground,
 * so greetings follow the clock while the app stays open.
 */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    const id = window.setInterval(refresh, intervalMs);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [intervalMs]);
  return now;
}
