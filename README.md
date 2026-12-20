# THE STANDARD.

*Set your standard. Live by it.*

A private daily ritual and routine tracker for a single person. Product scope and design direction live in [CLAUDE.md](CLAUDE.md).

## Run

```
npm install
npm run dev        # development server
npm test           # unit tests (dates, scheduling, history, backup validation)
npm run build      # typecheck + production build with service worker
npm run preview    # serve the production build
npm run icons      # regenerate app icons in public/
```

## Structure

| Path | Purpose |
| --- | --- |
| `src/design/` | Design tokens (`tokens.css`, Obsidian and Burgundy themes), theme switching (`theme.ts`) and motion tokens (`motion.ts`) |
| `src/components/` | Shared UI: wordmark, buttons, toggle, sheet, checkmark, navigation |
| `src/screens/` | Welcome, Today, Rituals (with Challenges), Journey, Preferences |
| `src/lib/` | Local-date utilities, ritual scheduling, challenge timing, observational stats |
| `src/state/` | Schema (versioned), validation, storage (the only module touching `localStorage`), store |
| `src/content/` | 108 daily perspectives, English and Turkish; the earlier rotating questions are kept only to show past answers |
| `src/i18n/` | Interface strings (`en.ts`, `tr.ts`) and locale-aware date formatting |

## Data

- Stored only in this browser (`localStorage`, key `the-standard.data`, schema version 1). Not synced.
- Each day keeps a snapshot of the rituals scheduled that day. Only today follows definition changes; past days are never rewritten.
- Days without a record are shown as "not recorded", never as failures.
- Backups are plain JSON. Restoring validates the file, asks for confirmation and downloads the current data first.

## Installing on iPhone

The app is a PWA. Serve the `dist/` folder over HTTPS (any static host), open it in Safari, then Share → Add to Home Screen. After the first load it works offline.
