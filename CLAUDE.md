# Meridian

Next.js 16 (App Router) · Clerk v7 · Supabase · Alpaca market data · Anthropic. A calm stock-learning app for beginners. Dev server: `npm run dev -- -p 3001` (port 3000 is used by another project).

## Design tokens

Defined in `src/app/globals.css` on `:root` / `[data-theme='dark']` (default, a neutral graphite with emerald accents) and `[data-theme='light']` ("paper"). Keep dark grays neutral: no green-tinted near-blacks. Use the tokens and never hardcode colours. Canvas charts read resolved values through `useChartTheme()` (`src/lib/useChartTheme.js`), and Clerk reads them through `readTokens()` (`src/lib/theme.js`).

| Token | Dark | Paper | Use |
|---|---|---|---|
| `--bg` | #121314 | #F3EDE2 | page background, inputs |
| `--surface` | #191B1D | #FBF8F2 | cards, top bar, sidebar |
| `--surface-2` | #212427 | #EFE7D9 | active rows, skeletons, tracks |
| `--border` | #2C3033 | #DDD3C2 | borders, hairline rules |
| `--text` | #E8ECE9 | #1F2B3D | body text |
| `--muted` | #9AA19D | #566373 | secondary text, labels |
| `--emerald` | #34D399 | #14A06F | fills, lines, icons (not text in paper) |
| `--emerald-text` | #34D399 | #0B7049 | emerald used as text, focus ring |
| `--on-emerald` | #121314 | #0E1311 | text on emerald fills |
| `--up` / `--down` | #34D399 / #F87171 | #17714A / #AE4036 | gains / losses |
| `--dawn` / `--dusk` | #F2B880 / #E3866A | #D9893A / #C0623F | market clock tints |
| `--certificate-border` | #3E7A63 | #8FB8A2 | home certificate outer border |
| `--globe-sphere` | #17191B | #F8F4EC | globe disc (a touch lighter than `--bg`) |
| `--globe-line` | #7FBFA5 | #5F6B4E | engraving: graticule, coastlines (sepia-green in paper) |
| `--globe-land` | #2B302E | #D9D0B6 | land fill (drawn at ~55–60% alpha) |
| `--globe-night` | rgba(0,0,0,.34) | rgba(70,58,36,.11) | night-hemisphere shade |
| `--globe-dot` | #4ADEA8 | #0B6B47 | city-light dots (crisp, normal blending) |
| `--globe-marker` | #34D399 | #0B7049 | exchange markers and pulses |
| `--bottom-chart-line` | emerald @ 38% | #0B7049 @ 45% | decorative bottom chart line |
| `--bottom-chart-fill` | emerald @ 14% | #14A06F @ 10% | top of the chart's fade-to-0 area fill |
| `--chart-1…5` | | | allocation bar segments |
| `--overlay`, `--shadow` | | | modal backdrop, shadows |

Every text token passes WCAG AA (4.5:1) on `--bg`, `--surface` and `--surface-2`. Paper `--emerald` (#14A06F) does **not** pass as text, so use `--emerald-text` for emerald words and links.

Shared classes:
- `.label-caps`: small-caps section labels.
- `.rule`: hairline divider.
- `.btn-emerald`, `.btn-ghost`: buttons.
- `.hover-lift`: cards only; there is no global hover lift.
- `.tutor-note` and `.tutor-note-body`: AI margin notes. Prefer the `<TutorNote>` component.
- `.font-mono` / `.num`: tabular digits.

Focus: a global `:focus-visible` emerald outline. Never set `outline: none`.

## Fonts

Fonts load through `next/font/google` in `src/app/layout.js` and are exposed to Tailwind as `font-serif`, `font-sans` and `font-mono`.
- **Instrument Serif** (`font-serif`): headlines, big prices, the certificate's MERIDIAN.
- **Hanken Grotesk** (`font-sans`, the body default): UI and body text.
- **IBM Plex Mono** (`font-mono`, tabular digits): every number.

Shared number formatters are in `src/lib/format.js`.

## Theme handling

- The theme lives on `<html data-theme="dark|light">`.
- An inline script in `layout.js` reads `localStorage.theme` (in a try/catch) before first paint. Dark is the default.
- `/settings` toggles it with `setTheme()`. Components that need to react use `useTheme()` (a MutationObserver on `data-theme`). Charts and Clerk re-read tokens when it changes.

## Motion

- framer-motion is wrapped in `<MotionConfig reducedMotion="user">`.
- A global `prefers-reduced-motion` rule disables CSS animations and transitions.
- `AnimatedNumber` rolls values but jumps under reduced motion.
- The certificate intro runs once per browser session (sessionStorage key `meridian:certificate-intro`), after fonts load, and never under reduced motion.
- The globe doesn't rotate or pulse under reduced motion.
- The bottom chart is drawn still under reduced motion (no drift, no draw-in).
- The ticker tape becomes a static row under reduced motion.

## Asset slots

`src/lib/assets.js` (server only) checks whether these files exist at build or request time. Drop a file in and rebuild; if it's missing, the fallback is used.

| File | Used for | Fallback |
|---|---|---|
| `public/images/brand/og-image.png` (1200×630) | OG / Twitter image | none (no image tag) |

The favicon is `src/app/icon.svg`, the same mark as `components/ui/LogoMark.jsx`.

`NEXT_PUBLIC_SITE_URL` (optional) sets `metadataBase`. It defaults to the Vercel URL.

## Home: certificate wordmark

`components/home/Certificate.jsx`, styles under "Home: globe stage and certificate" in `globals.css`.

- **Frame:**
  - The outer border is an SVG `<rect pathLength="1">` in `--certificate-border` (radius 6px), so it can be traced.
  - The inner hairline (`--border`) sits 5px inside it.
  - The background is `--surface` at 75% on a `::before` layer with an 8px backdrop blur. The blur keeps text AA even over bright city dots.
- **Contents:**
  - A kicker line in Plex Mono.
  - "MERIDIAN" in Instrument Serif caps at `12.5cqi`, sized by the certificate's container width. It's `aria-hidden`; the page has a visually hidden `<h1>Meridian</h1>`.
  - A masthead strip with three items: the Eastern date, S&P 500 (SPY) change and the market status.
- **Shared data:**
  - SPY comes from `useIndexQuotes()` (`src/lib/indexQuotes.js`), the same single 30s request the ticker tape uses. Don't add another request.
  - Status and date come from `useMarketPhase()` (`src/lib/useMarketPhase.js`), the same logic as the top-bar `MarketClock`. The strip text comes from `getMarketPhase().strip`.
- **Intro:** the frame traces in (750ms), then the background and hairline fade, then the name and strip fade up. About 1.4s in total.

## The globe

An orthographic globe drawn on a canvas with `d3-geo`, in an engraved style.

The globe is on the home page only.

**Code**
- `src/lib/globe/renderer.js`: drawing only, no React.
- `components/globe/HomeGlobe.jsx`: the page-level component (in `.home-globe-slot`, `min(column, 720px)`), plus a screen-reader line naming the open exchanges. The canvas is `aria-hidden`.
- `src/lib/globe/solar.js`: the subsolar and antisolar points.
- `src/lib/exchanges.js`: exchange sessions.

**What it draws**
- One rotation every 70s with an 18° tilt, and a fixed vertical emerald "meridian" line that doesn't rotate.
- The certificate overlaps the globe's lower half.
- A night-side shade (`geoCircle` of radius 90° around the antisolar point, updated every minute).
- City lights as crisp dots in `--globe-dot`, on the night side only. Day-side and far-side places aren't drawn at all. Both themes use the same code path.
- Exchange markers that pulse every 2.5s while the exchange is open.

**Dots**
- Radius is 0.6–2.4 CSS px from log(population); opacity comes from population, the twilight edge and the limb fade.
- Each dot is an `arc` on the DPR-scaled canvas, so it stays sharp.
- Dots are batched into 4 radius × 3 opacity buckets: one path and one `fill` per bucket, so at most 12 fills a frame.

**Performance rules**
- Use `requestAnimationFrame` capped at about 30fps. Pause when off-screen (IntersectionObserver), when the tab is hidden, or under reduced motion. Under reduced motion it draws a still frame centred on -75°, with steady rings instead of pulses.
- Cap DPR at 2.
- Reuse one projection, one path and one graticule.
- Places are a `Float32Array` of unit vectors, projected with plain arithmetic into preallocated buffers. Never allocate per point per frame.
- Phones draw the top 800 places; desktop draws 3,000.

**Data**
- Land comes from `world-atlas/land-110m.json`, loaded lazily (about 21 KB gzipped). `land-50m` would be about 170 KB gzipped, which is over budget.
- Places are in `public/data/globe-places.json` (about 26 KB gzipped), fetched only by the home globe.
- Rebuild the places file with `npm run build:globe-data` (`scripts/build-globe-data.mjs`). It downloads Natural Earth's populated places and keeps the 3,000 largest by `pop_max` as `[lon, lat, pop]`.
- `/data/` is public in `src/proxy.js`; otherwise Clerk would redirect the JSON to sign-in.

**Credits:** land outlines and populated places are from [Natural Earth](https://www.naturalearthdata.com/) (public domain), via `world-atlas` and `nvkelso/natural-earth-vector`.

## Exchanges

`src/lib/exchanges.js` lists six exchanges and their regular sessions, on weekdays only, in each exchange's own time zone via `Intl`. Holidays are ignored.

| Exchange | Time zone | Sessions |
|---|---|---|
| NYSE | America/New_York | 9:30–16:00 |
| London | Europe/London | 8:00–16:30 |
| Frankfurt (Xetra) | Europe/Berlin | 9:00–17:30 |
| Tokyo | Asia/Tokyo | 9:00–11:30 and 12:30–15:30 |
| Hong Kong | Asia/Hong_Kong | 9:30–12:00 and 13:00–16:00 |
| Shanghai | Asia/Shanghai | 9:30–11:30 and 13:00–15:00 |

Use `isExchangeOpen(exchange, now)` and `openExchanges(now)`.

## Mock market data (development only)

`src/lib/mockMarket.js` serves sample data from `api/stock/{quote,quote-batch,details,history,news}` and from the watchlist price lookup when **both** of these are true:
- `NODE_ENV === 'development'`
- `ALPACA_API_KEY_ID` or `ALPACA_API_SECRET_KEY` is missing, or is the literal placeholder `[SENSITIVE]`

The mock can't activate in production. `next build` inlines `NODE_ENV='production'`, so `isMockMarket()` compiles to `return false`.

What the mock serves:
- **Fixtures:** about 300 seeded daily bars per symbol, plus quotes that drift slightly on every read.
- **Symbols:** AAPL, TSLA, NVDA, MSFT, GOOGL, AMZN, META, AMD, SPY, QQQ, DIA and IWM. Any other ticker returns 404.
- **News:** five generic "Sample headline" items with no links.
- **Badge:** the top bar shows a "Sample data" badge while the mock is active. The root layout passes `isMockMarket()` to the shell.

AI routes are never mocked.

## Layout notes

- **Chrome:** the top bar (`--header-h`) and ticker tape (`--tape-h`) are fixed. Main content offsets by `--chrome-h`, and `<main>` is at least `100dvh - --chrome-h` tall.
- **Bottom chart:** `components/layout/BottomChart.jsx` is the last element of `<main>` on every page. It's in normal flow, spans the main column (not under the sidebar), and is 96px tall (64px on phones).
  - It's purely decorative (`aria-hidden`, no pointer events, never real data, no requests): a seeded mean-reverting random walk in SVG.
  - It drifts left, with a new point every 2.5s. A `translateX` on the group moves it between steps; the path is rebuilt only when a step completes.
  - It draws in once when it first scrolls into view, and pauses off-screen or when the tab is hidden.
- **Shared index quotes:** `IndexQuotesProvider` in `ClientShell` fetches SPY, QQQ, DIA and IWM once every 30s. Use `useIndexQuotes()`.
- **Sidebar:** fixed `w-56` at `md` and up. Below `md` it becomes a slide-out drawer opened from the top-bar menu button, with focus trapped while open and Esc to close. The AI and Settings links move into the drawer on phones.
- **Dialogs:** all of them use `components/ui/Modal.jsx`, which handles focus trap, Esc, scroll lock, `role="dialog"` and reduced motion.
