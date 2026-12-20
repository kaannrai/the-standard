# THE STANDARD. — Project Instructions

## 1. Product identity

**THE STANDARD.** is a private, single-user daily ritual and routine tracker. It is not a commercial product, a productivity suite, or a comprehensive journal.

**Mission:** Help the user live with discipline, dedication, composure, consistency, self-control, patience, and continuous personal growth.

**Brand statement:** Set your standard. Live by it.

**Brand naming:** Use `THE STANDARD.` as the visible wordmark, including the final period. Use `The Standard` for plain-text application names and metadata where punctuation is impractical. Keep existing storage keys and identifiers compatible to preserve saved data.

**Design philosophy:** Less interaction. More intention.

The product should feel like entering a private first-class lounge, not opening a productivity tool. Borrow the calm, precision, personal attention, and understated elegance of premium airline hospitality; never imitate airline booking interfaces or literal aviation dashboards.

## 2. Non-negotiable product principles

- Morning use must take no more than 2–3 minutes; reading without answering is a valid experience.
- During the day, routine completion should require only one tap or click.
- Never turn using the application into another obligation.
- Prioritize simplicity and repeat daily use over feature count.
- Do not introduce mandatory journaling, evening reports, self-scoring, badges, leaderboards, punitive streaks, or guilt-driven messaging.
- No accounts, payments, marketing, analytics tracking, external AI services, or cloud infrastructure in the initial version.
- Do not expand the product scope without explicit user approval.

## 3. Core experience

### Welcome

- Use the device's local time and a configurable display name (Kaan for the owner).
- First opening on a device (approved addition, so the app can be shared with friends): one quiet screen asks `How shall we address you?` / `Sana nasıl hitap edelim?` before the welcome. It is asked once per device and never again; leaving it empty is fine and the greeting then has no name (`Good evening.`). The name can be changed in Preferences. Data saved before this screen existed is never asked.
- 05:00–11:59: `Good morning, Kaan.`
- 12:00–17:59: `Good afternoon, Kaan.`
- 18:00–21:59: `Good evening, Kaan.`
- 22:00–04:59: `Welcome back, Kaan.`
- Show the `THE STANDARD.` wordmark, greeting, date, and a short welcoming thought.
- The full, skippable welcome sequence plays on every opening of the app (changed at the user's request; it used to play only on the first opening of each day). Returning after at least 10 minutes in the background counts as an opening, because an installed app often resumes instead of reloading; a quick switch away and back does not. It transitions automatically into Today and can be turned off in Preferences. No visible "tap to continue" hint.
- The welcome must be elegant, brief, and non-blocking. Respect reduced-motion settings and the user's animation preference.

### Today — default screen

Present a personal daily briefing, in this order:

1. **Daily Perspective:** One thoughtful, short statement about discipline, patience, composure, dedication, or growth. Use a local collection of at least 100 original statements. Selection is stable throughout each local day. Do not falsely attribute quotations.
2. **Morning Intention:** The same three questions every morning, for emptying the mind and planning the day (approved by the user, replacing the earlier two fixed questions and one rotating question): `What is on my mind right now?` / `Şu an aklımı meşgul eden ne var?`, `What is the one thing that must get done today?` / `Bugün mutlaka yapılması gereken tek şey ne?`, `When in my day will I make room for it?` / `Bunun için günümde ne zaman yer açacağım?`. Answers are optional, short, and hidden or collapsed until needed. Preserve answers if entered; answers to the earlier questions stay beside their own questions in Journey.
3. **Your Rituals:** Today's scheduled routines, one-tap completion, and a restrained completed/total indicator such as `03 / 06`.
4. **Challenges:** Only while one is running (see Challenges below).

Today's Priorities was removed at the user's request: the third morning question covers planning the day. Previously saved tasks stay in the data and remain visible, read-only, in Journey's day detail.

### Rituals

Manage recurring routines: create, edit, archive, delete, reorder, choose repeat weekdays, and optionally group by Morning, Afternoon, or Evening. Today's list is generated from the applicable schedule. Keep routine management separate from daily completion. Preserve historical records when definitions change or routines are archived/deleted.

### Challenges (approved addition, inside Rituals)

The Rituals page has two views, switched by two editorial headings at its top: **Daily** (`Gündelik`, recurring routines, `#/rituals`) and **Challenges** (`Meydan okuma`, `#/rituals/challenges`). Challenges are not a separate primary navigation tab; running ones also appear on Today. Two kinds:

- **Every day** — e.g. "Read 100–200 pages" for 9 days: a name, an optional daily aim, a start date, and a length in days. Each day is marked with one tap (from Today, or on the challenge's day row in Rituals for past days within its range).
- **By a date** — e.g. "Finish 3 books" by 31 January: a name, a deadline, and an optional numeric target with a unit. With a target, progress is added with one tap (+1) or, occasionally, an entered amount; mistaken entries can be removed in the editor. Without a target, one tap marks it achieved. A reached goal stays on Today for the rest of that day, then moves to Past.

Unmarked days and unmet goals are simply open or past, never failures, and nothing resets.

### Journey

Provide a restrained monthly calendar or heatmap, weekly/monthly completion rates, routine-level history, and past optional morning answers. Use only meaningful metrics. Unscheduled days, future days, and missing records are not automatically failures. Do not retroactively apply today's routine definitions to past days.

### Preferences

Display name, English/Turkish language selection, appearance (Obsidian or Burgundy), welcome animation toggle, reduced-motion preference, and local JSON backup/restore. Access via a discreet settings control rather than another primary navigation tab.

## 4. Visual design system

**Direction:** Quiet Luxury / First Class Experience / Editorial Minimalism / Understated Elegance.

| Token | Value | Usage |
| --- | --- | --- |
| Obsidian | `#0C0F14` | Primary background |
| Midnight Navy | `#141B24` | Secondary surfaces |
| Ivory | `#F1EEE8` | Primary text |
| Champagne Gold | `#C2AB84` | Sparse accents and selected states |
| Muted Grey | `#89919D` | Secondary text |

**Burgundy theme (approved addition, chosen in Preferences; Obsidian stays the default).** The same token roles with warmer values: Wine `#2A0F17` background, Burgundy `#3A1621` surfaces, Blush Ivory `#F6ECEA` text, Rose Gold `#E2B4A2` accent, Rose Grey `#B8959C` secondary text. It is deliberately more dominant and feminine: italic display headings, softer corners, and a faint warm light at the top of the page. Values live only in `src/design/tokens.css` under `html[data-theme='burgundy']`.

- Headings: Cormorant Garamond; interface/body: Inter. Use appropriate fallbacks and support Turkish glyphs. Bundle font assets when available and permitted so offline use remains consistent.
- Favor generous whitespace, editorial hierarchy, fine separators, restrained corner radii, and carefully aligned elements.
- Use typography, spacing, and subtle contrast instead of a grid of generic cards.
- Champagne Gold is an accent, never a dominant surface color. Avoid neon, heavy gradients, exaggerated shadows, emojis, and decorative clutter.
- Do not make the UI look like a generic SaaS dashboard, a Notion template, or a gamified habit tracker.
- Establish reusable design tokens and components; do not invent an isolated visual style for each page.
- Mobile is a first-class experience. Support iPhone safe areas, readable typography, comfortable touch targets, keyboard access, visible focus, and sufficient contrast. Do not rely on color alone to convey completion.

## 5. Navigation & motion

Primary navigation is limited to **Today / Rituals / Journey**. Use a refined bottom navigation on mobile and a restrained top bar or narrow navigation rail on desktop. Indicate the active section with a fine champagne accent.

Use controlled fades, subtle vertical movement, smooth active indicators, and delicate checkbox confirmation. Standard transitions should generally be 200–350 ms. The welcome may be slightly more cinematic but must remain skippable. Avoid bouncing, confetti, dramatic page effects, and animations that block interaction. Respect `prefers-reduced-motion`.

## 6. Architecture & persistence

- Intended stack: React, TypeScript, Tailwind CSS, Framer Motion (or a compatible existing motion library), responsive PWA.
- Inspect the existing repository and installed dependencies before changing architecture. Preserve working conventions and do not rewrite the stack without approval.
- Use a modular structure that separates UI, routine scheduling, date utilities, persistence, and local content. Keep implementation proportional to a single-user app.
- Local-first: retain data across reloads and browser restarts. Use a suitable durable browser store (localStorage for a small dataset or IndexedDB if warranted). Centralize storage operations and version the data schema.
- Use local calendar dates (`YYYY-MM-DD`) for daily records and local weekday calculations. Avoid UTC date conversion that shifts the user's day. Handle date rollover while the app remains open or resumes from the background.
- Give routines stable IDs and persist historical daily instances or equivalent snapshots. Record schedule changes prospectively; keep past completion denominators and labels meaningful.
- Validate backup files before importing. Never silently overwrite existing data; confirm replacement and offer a backup. Handle storage failures and malformed data gracefully.
- PWA: support installation and offline operation after the initial successful load. Do not add a backend solely for PWA functionality. Device-local data does not imply cross-device synchronization or guaranteed permanent storage; communicate this clearly in Preferences.
- All UI strings should support English (default) and Turkish, with locale-aware dates. Keep content and translations separate from components.
- All visible controls must work. Avoid mock-only buttons, placeholder flows, fake statistics, and fabricated historical data.

## 7. Working rules for Claude

- Before implementing a request, inspect relevant files, identify the existing patterns, and make a short plan proportional to the change.
- Implement the requested change only. Prefer small, maintainable improvements over unnecessary refactors or abstractions.
- Preserve existing functionality, saved data, and design identity. Ask before destructive changes, incompatible migrations, major dependency additions, architecture changes, or new product features.
- Never expose secrets, add telemetry, upload personal records, or connect external services without explicit permission.
- Do not claim a feature works unless it has been verified; report any untested behavior or blockers.
- Use existing project scripts for type checking, linting, tests, and production build where available. Fix regressions caused by your changes before finishing.
- Communicate with the user in Turkish by default. Keep code identifiers and technical terminology in English. Explain changes in concise, understandable language.
- At the end of each implementation, summarize what changed, key files, verification performed, and remaining limitations. Keep documentation aligned with approved changes.
- Treat this file as standing project guidance. Do not modify its product scope or design direction without the user's approval. Explicit user instructions may revise these decisions.

## 8. Acceptance checks

Before declaring a relevant task complete, verify the applicable behavior:

- Every opening shows the correct greeting, then reaches Today on its own; a short switch away and back does not replay it.
- Daily perspective remains stable after reload; the three morning questions are the same every day.
- Morning answers can be skipped and saved answers persist.
- A scheduled routine can be checked and unchecked in one interaction; completion survives reload.
- Local midnight creates the correct new daily view without destroying the previous day.
- Editing a routine does not alter historical completion calculations.
- Journey handles no-data days and future days correctly.
- JSON export/import preserves data and protects against invalid input or unintended replacement.
- Mobile navigation, Turkish text, and reduced-motion mode work; core functions remain available offline after initial load.
- The result still feels calm, personal, refined, and effortless.

**Final decision filter:** Does this make The Standard easier to return to every day? If not, simplify it or leave it out.
