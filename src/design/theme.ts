import { THEME_BACKGROUND, type Theme } from '../state/schema';

/** Switch the colour tokens (see tokens.css) and the browser/status bar colour. */
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_BACKGROUND[theme]);
}
