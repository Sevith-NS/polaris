# Polaris Design System v4 "Liquid Glass"

**Status:** Binding · **Date:** 2026-10-22 (v4); v3.2 2026-10-11 · **Supersedes:** `docs/flint-os-v2/DESIGN.md` §6 (visual language) and §15.4 (landing exception)
**Reference:** the "Wealthcore" design on motionsites.ai: monochrome near-black, light-weight Helvetica display with a silver sheen, sharp white and outlined buttons, dark frosted-glass cards floating over a grainy monochrome light field. We take the look, not the copy; its premium prompt was never seen or used.
**Scope:** every surface: the landing page at `/`, auth, onboarding and the signed-in app. One system, two registers (section 1.2).

Code that disagrees with this file is a bug. Changing a rule here needs an explicit decision recorded in `docs/MEMORY.md`.

## v4 overrides (2026-10-22, owner decision)

Apple-style liquid glass and rounded shapes replace the "sharp controls on soft glass" contrast. Where the v3.2 sections below disagree, this block wins.

| Area | v4 rule |
|---|---|
| Radius (§4.2) | `rounded-sm` 10px (inputs, selects, segmented), `rounded`/`md` 8px (chips, badges, tooltips), `lg` 16px (popovers, menus, toasts), `xl` 22px (cards, panels), `2xl` 28px (dialogs, sheets, landing cards), `3xl` 32px. Buttons and `.pill` are capsules (`rounded-full`). |
| Glass (§2.3) | iOS 26 liquid glass. Fill `rgb(20 20 22 / 0.72)` (`glass`), `0.84` (`glass-2`), `0.80` (`glass-hero`). Sheen is vertical, lit from the top (6% → 0 at 70%). Rim is a 135° gradient, bright top-left (50%) and bottom-right (28%). Shadow adds two specular corner insets, a faint inner glow and a soft drop. Blur 20px phone / 32px `lg`, `saturate(180%)`. Brightest point over the app light field ≈ `#353535`, so `fg-3` stays 4.7:1. |
| Buttons (§7.1) | Liquid glass capsules sharing `--liquid-edge` (two corner highlights + inner glow). `primary` is prominent white glass (`.btn-solid`, 96% → 90% white, blur 12px). `secondary` is clear glass (`.btn-frost`, a `rgb(28 28 30 / 0.55)` base under a white sheen, blur 14px, `saturate(200%)`); the base keeps white text at 4.5:1 over bright backdrops. Press scales to 0.98. On the landing, buttons use `.lift` instead of any shimmer: a springy grow to 1.04 on hover (`cubic-bezier(0.34, 1.56, 0.64, 1)`, 450ms) and 0.97 on press, on the `scale` property so it never fights the entrance animation. The landing wordmark is the large size (40px mark, 26–28px name). Still no colour fill except `paper` and `danger`. |
| Landing glass (owner decision 2026-12-25) | On the landing page only (`.landing-glass`), cards and buttons are clear drops of glass over the moving sky. A `rgb(12 12 14 / 0.4)` fill, no outline, a glint at two corners, and soft shade inside. The background is darkened to 62% behind them, so text keeps AA. In Chrome and Edge, `GlassLens.tsx` bends the background at each edge. Other browsers blur it. The primary button is the lighter glass (white at 17%) with `fg` text, not white with dark text. A press squashes a button and it springs back. With less transparency they turn solid. The signed-in app keeps the glass and buttons in the rows above. |
| Gradients (§1.3) | Also allowed on the buttons and the hero badge, all monochrome. Still no hue and no glow. |
| Landing background (owner decision 2026-12-24) | One star stands still and the sky turns around it, as in the logo. A 20 second loop with no seam, fixed behind the **whole** landing page (`HeroBackground.tsx`). It is a video rendered from a 3D scene, not live 3D, and `hero-video/still-point` draws it. Sharp and very wide screens get 4K (9.7 MB), other computers 1080p (3.6 MB), and phones an upright one of their own (2.4 MB). A phone that is turned on its side gets the wide one. HEVC comes first, because browsers accept it only when the device plays it in hardware, and AV1 covers the rest. `preload="none"`, so it loads only when it plays. The first frame is a WebP picture (88 to 182 KB) that shows at once and stays under reduced motion or when a browser refuses to play. In the hero the loop runs at full strength, with only a radial scrim (`.hero-scrim`) behind the copy, and the scrim moves up with the copy on short phones. A fixed `ink-0` dim layer goes from 0 to 72% while the first half of the hero scrolls away (scrubbed to scroll, runs for everyone), so section text stays AA. It can't start later, because the facts at the hero's foot scroll over the brightest part of the sky. On eight screen sizes the headline averages at least 5.1:1 over the trails, small text at least 6.4:1, and the facts at least 6.1:1 on the way up. The sky is drawn calmer behind the headline, so measure again if the copy moves. |
| Landing hero (§9.6 row 2) | One full-height frame: a header with the wordmark and one action (no section links: the page is read by scrolling), copy anchored bottom-centre (badge, two masked headline lines with one Instrument Serif italic word in grey, lede, two CTAs) and three plain facts along the bottom edge. No invented counts. The star map comes right after the hero, and the live market cards after that. On phones narrower than 391px the headline shrinks to keep its two lines, so it never climbs onto the star. Entrance is CSS (`.appear--*`, `--d` delays), visible at rest, off under reduced motion. |
| Type (§3.1) | Instrument Serif italic (self-hosted by `next/font`) is allowed for the single hero word only. |
| Home's night sky (§1.4, §6.2, §9.1; owner decisions 2026-12-24 and 2026-12-27) | The one glow in the app. Every star starts on the horizon, a thin white line with a faint light above it (`Horizon.tsx`). What rose stands above the line and what fell hangs below it, each in its own colour, `up` or `down`. Colour is never alone: a star's side, its sign and its arrow say the same thing. A trail in the star's colour runs back to the horizon, like the ones in a long exposure. Everything else in the sky is white: the two markets as stars with four points (`.sky-light`), a band of the Milky Way (`.sky-milky`), and specks that mean nothing and keep clear of every name (`Night.tsx`). The gradients of the sky aren't used anywhere else. One motion joins the allowed list: stars leave the horizon for their place once (900 ms, ease-out), and later move only when a price changes. No looping, drifting or twinkling. Under reduced motion they're in place at once. |
| Learn's sky (§1.4, §9.7; decision 2026-12-24) | The second place with a glow, and it is white. The lesson that's next is the pole star, and a finished one shines. In a game, the star people drag glows the same way. White says nothing about up or down, so `up` and `down` keep their meaning in the games. |

---

## 1. Direction

### 1.1 In one line

Monochrome glass over a dark, grainy light field. Sharp controls sit on soft glass. Colour appears only when it means something: green gains, red losses, amber stale data, blue paper money. v2's discipline stays (the number is the hero, sharp controls, sentence-case copy). v3.1 adds frosted glass surfaces, an ambient monochrome light field, film grain and a silver display type.

### 1.2 Registers

| Register | Surfaces | Motion budget | Density |
|---|---|---|---|
| **Brand** | `/` landing, `/legal/*`, auth screens | Cinematic but precise: smooth scroll, up to 2 pinned scrubbed sections, count-ups | Spacious |
| **Product** | everything under `(app)`, `/onboarding` | State only: feedback, panels, ticks | Dense |

Both registers share every token in this file. They differ only in motion and spacing, never in colour, type or shape.

### 1.3 What changed from v2

| v2 | v3 | Why |
|---|---|---|
| 2px corners everywhere | Controls stay sharp (4px); glass is soft (16 / 20px) | The Wealthcore contrast: brutal controls on soft glass |
| Flat opaque panels, no glass | **Frosted glass** surfaces (§2.3) over an ambient light field (§2.4) | Owner's direction (v3.1) |
| No gradients | Gradients allowed in exactly three places: the ambient light field, the glass sheen, the silver display text | Each one is part of the material, not decoration |
| No texture | Film grain over the page at 3–5% | Gives the dark depth and hides gradient banding |
| Green primary button | **White primary button**, outlined secondary | Colour is reserved for meaning; white is the action |
| One accent (green) | Green, red and amber as **semantic glass tints**, plus **paper blue** for simulated money | Owner asked for glass red, green and amber |
| Green-biased greys, red `#E5484D` | Neutral greys, brighter accents (`#3DD68C`, `#FF7A75`, `#E8B04A`, `#86B7FF`) | Sampled from the reference; brighter accents keep AA on the card sheen |
| Bold 700 display | Regular 400 display with tight tracking and a silver sheen | Matches the reference; quieter and more expensive |
| Top nav | Sidebar (desktop) + bottom tabs (phone), both glass | Room for Watchlists and Alerts |
| Landing in a light print palette | Landing in the same dark glass system | One consistent product |
| Lucide banned, custom glyphs | iOS-style Iconoir outline glyphs, vendored into `components/ui/icons.tsx` (2026-11-03) | Owner asked for an iOS look; free SVG, no package |

### 1.4 Still banned

Neon, purple, colourful gradients (any gradient with hue, rainbow or aurora effects), gradient borders, glow or bloom around text or cards, radial colour orbs, dot or line grid page backgrounds (a faint dot grid *inside* a chart card is fine), emoji, sparkle icons, checkmark bullet lists, coloured left stripes on cards, three identical feature cards in a row, fake testimonials, **fake customer logo strips**, decorative looping animation in the app, WebGL cursor effects (SplashCursor, Galaxy, Meteors and the 3D field stay deleted), em dashes in UI copy, glass over glass more than two layers deep, and glass on table rows.

---

## 2. Colour, glass and light (dark only)

v3.2 is calibrated by sampling the Wealthcore reference: neutral greys (no colour bias), a vertical page gradient, near-opaque glass with a diagonal sheen and a rim light, a grainy silver light behind it, and heavy grain. Implemented in `frontend/src/app/globals.css` and `frontend/tailwind.config.js`.

### 2.1 Tokens

Contrast is measured on `ink-0` and on the brightest point a card's sheen can reach (`#2D2D2D`, the reference card top).

| Token | Hex | Role | Contrast ink-0 / card top |
|---|---|---|---|
| `ink-0` | `#0B0B0C` | Page base | |
| `ink-1` | `#141414` | Solid fallback surface | |
| `ink-2` | `#1C1C1C` | Solid raised fallback, tooltips | |
| `ink-3` | `#242424` | Pressed | |
| `line` | `#2A2A2A` | Hairlines on solid surfaces | |
| `line-strong` | `#3A3A3A` | Emphasised dividers | |
| `control` | `#7A7A7A` | Control borders | 4.4 / 3.2 |
| `fg` | `#F5F5F5` | Primary text, numbers, primary button fill, focus ring | 18.0 / 12.6 |
| `fg-2` | `#B5B5B5` | Secondary text | 9.8 / 6.9 |
| `fg-3` | `#A0A0A0` | Captions (the floor) | 7.5 / 5.3 |
| `up` | `#3DD68C` | Gains | 10.5 / 7.3 |
| `down` | `#FF7A75` | Losses, destructive | 7.8 / 5.4 |
| `warn` | `#E8B04A` | Stale or delayed data | 10.1 / 7.0 |
| `paper` | `#86B7FF` | Simulated money only | 9.6 / 6.7 |

On glass, hairlines and washes use white at low alpha (`border-white/10`, `bg-white/[0.06]`) rather than the solid `line`/`ink` steps.

### 2.2 Semantic rules

1. **Colour is meaning, white is action.** Buttons, selected segments, active nav and the focus ring are white. Green, red, amber and blue never mark a button or a selection.
2. **Green and red mean direction** and always carry a sign and an arrow. Grades, scores and an open market stay white or grey (2026-12-24). The red and green flags in Fundamentals keep their tint, the owner’s choice.
3. **Blue means paper.** Paper surfaces carry `glass-paper`, a `Paper` pill and a blue top rule. Paper order buttons use the `paper` variant.
4. **Amber means "don't fully trust this number".**
5. **Real money has no accent.**
6. Charts: candles `up` / `down`, hollow up and filled down; other series in greys with dash patterns.

### 2.3 Glass

The reference reads as glass because of the light behind it and the rim around it, not because the card is see-through. So the fill is near-opaque.

| Class | Fill | Use |
|---|---|---|
| `glass` | `rgb(17 17 17 / 0.80)` | Cards, panels, sidebar, bars |
| `glass-2` | `rgb(22 22 22 / 0.90)` + deeper drop shadow | Overlays: dialogs, palette, toasts, assistant, menus. Sets no `position` (overlays are already positioned; it would break `<dialog>`). |
| `glass-hero` | `rgb(15 15 15 / 0.88)` | Landing cards over the bright light panel |

Every glass surface has:
- **Diagonal sheen:** `linear-gradient(135deg, white 7.5% → 2.5% at 42% → 0 at 72%)` over the fill.
- **Rim light:** a 1px masked gradient border (`::before`), bright top-left (`white 34%`) fading to `4%` and back up to `14%` at bottom-right.
- **Drop:** `inset 0 1px 0 white 6%` and `0 24px 48px -24px black 70%`.
- **Emboss:** `text-shadow: 0 1px 0 black 35%` on its text.
- **Blur:** 14px on phones, 24px from `lg`; solid `ink-2` fallback without `backdrop-filter` support or with `prefers-reduced-transparency`.

**Tints** (`glass-up`, `glass-down`, `glass-warn`, `glass-paper`): the colour at 7% in the fill and a tinted rim. Never replaces the text label.

**Inside glass** use `.well` (black 28% + white 7% hairline) for nested cards, inputs and chart wells. Never glass on glass. Error states are a flat red wash, so they work at any depth.

**Helpers:** `.pill` (square uppercase status label, 11px bold, 0.06em), `.ring-dot` (the reference's ringed status dot), `.dot-grid` (faint chart grid).

### 2.4 Light

| Where | Class | What | Brightest point |
|---|---|---|---|
| App | `.ambient` (on the shell, onboarding, auth, legal) | Vertical gradient `#0B0B0C → #121212 → #181818`, a grey light at the top right (42%, and 38% below 1024px, where the tabs sit right on it), a faint glow bottom left | about `#5A5A5A`, so glass text keeps AA everywhere |
| Landing | `HeroBackground` | The star background from the table at the top of this page, fixed behind the whole landing page. It replaced the `.bloom` lights (T11.6) | Hidden behind cards |

**Continuity rule (landing):** no section backgrounds, no borders between sections, no bands, and no gradient anchored to an element's edge (it gets sliced at that edge and reads as a line). Light comes only from the background video. The nav is a dark wash that fades into the page, the tape fades at its ends, and the footer rule is a fading hairline. Behind the star map the night gets darker (`.landing-night`), and that fades out past both edges of its section, so it makes no band either.

**Contrast rule:** text never sits on the bright part of a light. Text near one goes inside `glass-hero` (fg and fg-2 only) or a pill with an `ink-0/85` fill.

### 2.5 Grain

SVG `feTurbulence` noise as `--grain`. Page level: `opacity 0.11`, `mix-blend-mode: overlay` (invisible on black, visible on light and glass, as in the reference). Light panels add their own layer at `0.35`. Static, never animated.

### 2.6 Silver text

`.text-silver`: vertical gradient `#FFFFFF → #E4E4E4 → #A3A3A3` clipped to text, with a soft dark drop shadow. Page titles, display headlines, hero figures. Darkest stop is 7.3:1 on `ink-0`. Forced-colours fallback to `CanvasText`. Where the lines of a headline move one by one, each has its own piece of the gradient (`.silver-line`). Safari leaves a moving part out of its parent's gradient, and the words would be invisible.

## 3. Typography

### 3.1 Family

| Role | Stack | Notes |
|---|---|---|
| Everything | `"Helvetica Neue", Helvetica, Arial, sans-serif` | System fonts with nothing to download: Helvetica on Apple devices, Arial on Windows and Android. |
| Numbers | Same stack plus `font-variant-numeric: tabular-nums` (`.tabular`) | Figures align in columns. No monospace face. |

The landing page's Archivo and IBM Plex Mono are retired with the print palette.

### 3.2 Scale

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `text-caption` | 12 / 16 | 400, 500 | Timestamps, provenance, helper text |
| `text-table` | 13 / 18 | 400, 500 | Dense tables, chips |
| `text-body-sm` | 14 / 20 | 400, 500 | Default app UI text |
| `text-body` | 16 / 24 | 400 | Reading text, forms on phone (prevents iOS zoom) |
| `text-h4` | 20 / 28 | 500 | Card titles |
| `text-h3` | 24 / 32 | 700 | Section titles |
| `text-h2` | 32 / 36 | 700 | Page titles |
| `text-h1` | 48 / 52 | 400 | Landing section headlines |
| `text-display` | 72 / 72 | 400 | Landing hero on tablet and up |
| `text-display-xl` | clamp(56px, 8vw, 120px) / 0.95 | 400 | Landing hero on desktop only |
| `text-figure` | 40 / 44 | 500 | The hero number on a screen (net worth, price) |
| `text-micro` | 11 / 14, uppercase, tracking 0.06em | 500 | Badges and status pills only (`REBALANCE NEEDED`, `PAPER`, `STOP HIT`) |

- Tracking: −0.035em for display sizes, −0.02em at 32–48px, −0.01em for h4/h3, 0 below.
- Display type is weight **400**, not bold. In the reference, the large regular weight is what makes it feel expensive.
- **Silver text** (`.text-silver`, display sizes on the landing page and the hero `Figure` only): `background: linear-gradient(180deg, #FFFFFF 0%, #D9DCDA 55%, #9AA19D 100%); background-clip: text; color: transparent`, plus a solid `fg` fallback for forced-colours mode. Every stop is at least 7:1 on `ink-0`. No text-shadow glow.
- Sentence case for buttons, tabs, headings and labels. Uppercase appears **only** in `text-micro` badges, never in headings or body copy.
- Hero numbers use weight 500, not 700; heavy digits look shouty.
- Line length for reading text: 60–75 characters (`max-w-prose`).

### 3.3 Number formatting

All formatting goes through `src/lib/format.ts`.
- INR uses `en-IN` grouping (`₹10,42,380.00`); USD uses `en-US` (`$231.40`).
- The ISO code is shown when a value's currency differs from the user's base currency (`$231.40 USD` in an INR view).
- Mixed-currency totals show the converted value plus the FX rate and its age on the provenance chip.
- Right-align numbers in tables. Don't truncate prices; abbreviate only market caps and volumes (`₹1.2L Cr`, `$3.1T`).

---

## 4. Space, layout and shape

### 4.1 Spacing

4px base. Steps: `1`=4, `2`=8, `3`=12, `4`=16, `6`=24, `8`=32, `12`=48, `16`=64, `24`=96 (landing only).
- Product register: card padding 16 (phone) / 20 (desktop); gap between cards 12 / 16.
- Brand register: section padding 96 (phone 64) vertical.

### 4.2 Radius

| Token | Value | Use |
|---|---|---|
| `rounded-sm` | 2px | Buttons, inputs, selects, segmented controls (sharp, as in the reference) |
| `rounded` / `rounded-md` | 4px | Chips, badges, checkboxes, tooltips |
| `rounded-lg` | 12px | Small glass: popovers, menus, toasts, stat chips |
| `rounded-xl` | 16px | Glass cards and panels |
| `rounded-2xl` | 20px | Dialogs, sheets, landing showcase cards |
| `rounded-full` | 9999px | Avatars, status dots, toggles |

Tables inside a card are square; the card clips them. The contrast between sharp controls and soft glass is deliberate; don't round the buttons.

### 4.3 Elevation

| Level | Treatment | Use |
|---|---|---|
| 0 | `ink-0` + ambient light field (§2.4) + grain (§2.5) | Page |
| 1 | `glass` (§2.3) | Cards, panels, sidebar, top bar, bottom tabs |
| 1a | `ink-2` solid + 1px `line` | Inputs, hover rows and nested sections *inside* a glass card (never glass on glass for these) |
| 2 (overlay) | `glass-2` + `shadow-overlay` = `0 24px 48px -12px rgb(0 0 0 / 0.65)` | Menus, popovers, dialogs, sheets, toasts, command palette |

Only overlays cast a shadow. A dialog's scrim is `ink-0` at 60% with `blur(4px)`.

### 4.4 Grid and breakpoints

| Breakpoint | Width | Columns | Gutter | Shell |
|---|---|---|---|---|
| base | 360+ (design start) | 4 | 16 | Top bar 56 + bottom tabs 64 |
| `md` | 768+ | 8 | 24 | Same as phone |
| `lg` | 1024+ | 12 | 24 | Sidebar 64 (collapsed rail) + top bar 56 |
| `xl` | 1280+ | 12 | 32 | Sidebar 240 (expanded by default, user can collapse) |
| `2xl` | 1440+ | 12 | 32 | Content max width 1440, centred |

No horizontal page scroll at any width. Wide tables scroll inside their own container with a sticky first column.

### 4.5 Touch

Minimum target 44×44 everywhere (`min-h-11`). Compact table rows (36px) are allowed only on `lg` and up, where a pointer is assumed; the whole row is the target.

---

## 5. Iconography

- The set in `src/components/ui/icons.tsx`: iOS-style outline glyphs from Iconoir (MIT, paths vendored into the file, no package), 24px grid, 1.5px stroke, round caps and joins. Sizes 16 (inline), 20 (nav, buttons). Add a glyph there, taken from Iconoir so the style stays one family, rather than importing a library.
- Loading spinner: `ui/Spinner.tsx`, the Polaris mark with its rings turning around the fixed star, in `currentColor`. One per loading section, never on small parts: `LoadingBlock` (spinner + label), the running desk step, backtests, deep analysis, buttons, Movers and Ask Polaris. Small placeholders (index tiles, prices, table cells, cards in a grid) stay quiet `Skeleton` bars; a page covered in spinners looks broken (owner, 2026-11-03).
- Text labels come first. An icon appears where it does a job (navigation, close, search, direction, a tool) and always has a text label or `aria-label`.
- Decorative icons get `aria-hidden="true"`.
- No emoji anywhere.

### 5.1 3D assets (landing only, optional)

The look comes from glass, grain and the light field, which cost no JavaScript. A 3D element is **optional** and allowed only on the landing page, at most one per page, if it beats the CSS light field in a side-by-side review.
- Source: ThreeUI (threeui.com). Candidates that fit a monochrome finance hero: *Advanced Glass Material* (hero), *Liquid Form* and *Nocturne* (backgrounds). Rendered in greyscale only.
- Before use: confirm ThreeUI's licence allows commercial use, and record it in `MEMORY.md`.
- Budget: +150 KB gzip at most including `three`, lazy-loaded after LCP, paused offscreen and when the tab is hidden, DPR capped at 1.5.
- Fallback: a static poster image for reduced motion, low-power devices, no WebGL, and the first paint.
- Never inside the app.

---

## 6. Motion

### 6.1 Tokens

| Token | Value | Use |
|---|---|---|
| `duration-fast` | 120ms | Hover, press, colour changes |
| `duration-base` | 200ms | Popovers, tabs indicator, accordions |
| `duration-slow` | 320ms | Sheets, dialogs, sidebar collapse |
| `ease-out` (`ease-standard`) | `cubic-bezier(0.2, 0, 0, 1)` | Things entering or responding |
| `ease-in` (`ease-exit`) | `cubic-bezier(0.4, 0, 1, 1)` | Things leaving (exits run at about 70% of the enter duration) |

Animate only `transform` and `opacity` (plus `color` and `background-color` for hover). Never animate width, height, top or left.

### 6.2 Product register (allowed list)

1. Hover and press feedback (120ms).
2. Overlay enter and exit: popover fade + 4px rise; sheet slide from its edge; dialog fade + 0.98→1 scale.
3. **Price tick:** changed digits flash `up` or `down` and fade to `fg` over 600ms.
4. Skeleton pulse while loading (1.6s, opacity only). The `Spinner` rings orbit while something is working (2.4s, 1.6s reversed, 3.2s, rotation only; still under reduced motion).
5. First-load stagger for **card grids only** (not tables): at most 8 items, 40ms apart, 8px rise + fade, 200ms each.
6. Sidebar collapse (320ms).
7. Tab underline slides between tabs (200ms).

Anything not on this list needs a decision in `MEMORY.md`. There are no page transitions, no scroll-triggered reveals and no smooth-scroll library inside the app.

### 6.3 Brand register (landing)

- **Smooth scroll:** Locomotive Scroll v5 (Lenis under the hood), landing route only, driven by GSAP's ticker so ScrollTrigger stays in sync.
- **GSAP + ScrollTrigger + SplitText** via `useGSAP` with a scoped container, so cleanup is automatic.
- At most **2 pinned sections** per page, scrubbed (`scrub: 0.6–1`), each ending by `+=150%`.
- Reveals: 24px rise + fade, 500ms, `power2.out`, stagger ≤ 8 children at 80ms.
- Headline splits are by line or word, never by character on body copy.
- Count-ups run once when the element enters the viewport, then stay still.
- `ScrollTrigger.refresh()` runs after `document.fonts.ready` and after images load.

### 6.4 Reduced motion (hard requirement)

`prefers-reduced-motion: reduce`:
- Locomotive is never instantiated, so native scrolling is used.
- GSAP timelines are skipped and every element renders in its final state.
- Count-ups show the final value. Price ticks become a static colour for 1s. Skeletons stop pulsing.
- Nothing is hidden by default without a no-JS final state (`.reveal` starts visible unless `html.js-motion` is set).

---

## 7. Components

Primitives live in `src/components/ui/`. Domain components compose them; screens compose domain components. **A screen never styles a raw element that a primitive covers.**

Every interactive component has six states: default, hover, focus-visible, active/pressed, disabled and loading. Every data component has five: loading (`LoadingBlock` for a section, `Skeleton` bars for small parts), empty, error (with retry), partial/stale (amber), and success.

### 7.1 Actions

| Component | Spec |
|---|---|
| `Button` | Variants: `primary` (bg `fg` white, text `ink-0`, hover `#FFFFFF`), `secondary` (transparent, 1px `rgb(255 255 255 / 0.24)` border, text `fg`, hover border `fg-2`), `ghost` (text `fg-2`, hover `ink-2`), `danger` (border and text `down`), `paper` (bg `paper`, text `ink-0`; only for placing paper orders). Sizes `md` 44px / `sm` 32px (sm only on `lg`+ pointer UIs) / `lg` 56px (landing). Radius 2 (sharp). Green is never a button fill. Loading shows a spinner and keeps the width fixed. |
| Icon-only button | 44×44 hit area, 20px glyph, required `aria-label`, ghost style. A rule, not a component. |
| `ButtonLink` | Button styles on a `next/link`. |

### 7.2 Inputs

| Component | Spec |
|---|---|
| `Field` | Visible label above (`text-body-sm` `fg-2`), control, then hint or error below (`text-caption`, error in `down` with an icon). Wired with `aria-describedby`, and an error is announced as it appears (`role="alert"`). |
| `Input` / `Select` / `Textarea` | `black/30` fill, 1px `control/70` border, radius 2, 44px tall, 16px text on phone. Focus: white border plus the white ring. `Select` (`ui/Select`) draws its list in `glass-2`; never the native list, which the OS paints grey. In a dialog the list opens on top of it, because a modal dialog makes everything outside it unreachable. |
| `Segmented` | Single choice, radiogroup keys. Capsule chips that wrap on a phone (v4, 2026-10-28); the selected chip is `fg` white with `ink-0` text, like a primary button. Used for boards, thresholds and filters. |
| `Switch` | Not built, because nothing in the app is an on or off setting. When one comes: 44px hit area, white when on, plus an "On"/"Off" text label. |
| `Search` | Opens the command palette; shows a `Ctrl K` hint on `lg`+. |

### 7.3 Containers

| Component | Spec |
|---|---|
| `Card` | `glass`, radius 16, padding 20 (phone 16). Optional header row: `text-micro` label or `h4` title, actions on the right. `tone` prop for semantic tints (`up`, `down`, `warn`, `paper`). No coloured stripes. |
| `Panel` | A Card with a hairline-separated header and a body that can hold a flush table. |
| `Tabs` | In the URL. One 2px white underline that slides to the current tab, whose text is `fg` (two signals). Arrow keys move between tabs. On a phone the row scrolls sideways and brings the current tab into view, and the last one is cut off so people see there is more. |
| `Dialog` | `glass-2` + overlay shadow, radius 20, max width 480 (confirm) / 640 (forms). Focus trapped; Escape closes; focus returns to the trigger. |
| `Sheet` | Right side panel on `lg`+, bottom sheet on phone with a drag handle and 20px top radius; `glass-2`. Used for the order ticket, a new paper order and alerts. |
| `Popover` / `Menu` / `Tooltip` | `glass-2`, radius 12 (tooltip: solid `ink-2`, radius 4). A tooltip never holds the only copy of important information. |

### 7.4 Data display

| Component | Spec |
|---|---|
| Hero number | Label (`caption` `fg-3`), value (`text-figure`, tabular), change below. One per view. A style, not a component. |
| Stat row | An inline row of 3 to 5 label and value pairs in a `dl`. Replaces "hero metric tile grids", which are banned. A style, not a component. |
| `Price` | Tabular price with currency and the tick flash. Takes `aria-live="polite"`, throttled to one announcement per 10s. |
| `Change` | Sign + arrow + colour + value, absolute and/or percent. The only way to render a signed value. |
| `DataChip` | Source and delay (`Yahoo · 15m delayed`), or the exchange rate behind a real total and its age. Amber when the number is old. Always on screen, so touch needs no extra step. |
| `ModeBadge` | `Real` (neutral outline) or `Paper` (blue tint). Required on every portfolio header, order ticket and mixed list row. |
| `SyncBadge` | Broker name · last sync time · state (`Synced`, `Syncing`, `Needs reconnect` in amber). |
| `.pill` / `Tone` | `.pill` marks an asset class or an exchange. `Tone` says Positive, Negative or Neutral in words, without the score behind it. |
| Tables | Plain tables inside one glass card (rows are never glass), rows at least 44px tall, and a list instead of columns on a phone. `SortHeader` makes a heading sortable, with `aria-sort`: one press for the useful direction, one for the other, one for the usual order. `SortPicker` ("Sort by") does the same on a phone. The order stays in the address (`?sort=`). |
| `ScrollX` | The box for a table too wide for its place. While there is something to scroll it takes keyboard focus. |
| `Sparkline` | 1.5px stroke, coloured by period direction, no fill, no axes. The change is written beside it, or it has an `aria-label` that says it. |
| `Chart` | lightweight-charts on a transparent background inside a glass card, a faint dot grid (`rgb(255 255 255 / 0.05)`) instead of gridlines, crosshair in `fg-3`, candles in `up`/`down`. |
| `KeyValueList` | Label left (`fg-2`), value right (tabular `fg`), hairline rows. Trade plans use this. |
| `Allocation` | A horizontal stacked bar plus a table with amounts and percentages. No donuts. Money whose kind isn’t known is its own line, never spread over the others. |

### 7.5 Feedback

| Component | Spec |
|---|---|
| `Skeleton` / `LoadingBlock` | As tall as what replaces it, so nothing below moves when the data arrives. Layout shift stays under 0.1 with a slow API. |
| `EmptyState` | One sentence on what goes here, plus a single primary action. No illustration. |
| `ErrorState` | What went wrong, a `Try again` action and a reference id. Only for data that never loaded. Never a stack trace or host. |
| `StaleNote` | One amber line under numbers that loaded before and can't be refreshed now, with their time and `Try again`. The numbers stay on screen. |
| `Toast` | Bottom left on a laptop, under the top bar on a phone, elevation 3. 6s, or 10s with Undo. One at a time, the rest wait. A delete is sent only when its message has gone, so Undo is never too late. |
| Notice | An amber line inside a page for a broker that needs a new sign-in (`BrokerNotices`), with the button that fixes it. Old data uses `StaleNote`. |
| Disclaimer | "Paper trading is simulated. Analytics are educational, not investment advice." One text in `lib/legal.ts`, shown in the footer and on sign-in, sign-up and request access. The order ticket and the AI desk have their own line. |

### 7.6 Shell

| Component | Spec |
|---|---|
| `Sidebar` | `lg`+. `glass`, right hairline, floats 12px from the viewport edges with radius 16. Polaris mark + wordmark, search well with Ctrl K, then Home, Markets, Portfolio, Watchlists, News and Alerts (with a count); Settings, user and the paper disclaimer at the bottom. Active item: `rgb(255 255 255 / 0.08)` fill + `fg` text + a 2px `fg` bar inside the item's left edge. 240px at `xl`, 76px icon rail at `lg`. In a short window the links get less tall, down to 28px, and then the list scrolls, so the account is always in reach. |
| `TopBar` | 56px, below `lg` only. Logo, search, alerts bell with a count, account. On a laptop the sidebar has all of these. |
| `BottomTabs` | Under `lg`: Home, Markets, Search, Portfolio, More. 64px + safe area. Active state is `fg` text + glyph weight change + a 2px top bar. |
| `PortfolioSwitcher` | Lists `All real`, each real account and each paper portfolio, grouped and labelled with `ModeBadge`. |
| `CommandPalette` | `Ctrl K` / `/`. Groups: symbols and Go to (every page). Add to watchlist is a button on each symbol, or Shift+Enter. Combobox ARIA pattern. |
| `AIAssistant` | Ask Polaris. A panel beside the page from `md` up, so the page stays usable. On a phone it's a modal dialog, so focus can't land behind it. |

---

## 8. Patterns

### 8.1 Real vs paper

- **Never summed.** Net worth and the home pulse use real accounts only. Paper portfolios have their own totals.
- A paper surface carries a `paper` 2px top rule on its header, a `Paper` badge and blue primary actions. A real surface has none of these.
- Real accounts are **read-only mirrors** of the broker. No buy or sell controls render on them. The order ticket only ever books into a paper portfolio, and says so.
- Switching portfolio is explicit (the switcher). The app never silently changes which book you're looking at.

### 8.2 Data honesty

- Every live number can show its provenance. Stale numbers are amber with "as of HH:MM".
- Unknowns read "Unavailable", never `0`, `—` or a made-up value.
- In-sample backtests carry a permanent amber "In-sample" badge.
- AI output shows its sources and inputs, plus a "Model unavailable" state.

### 8.3 Page anatomy (product)

```
Page title + context (mode badge, sync badge)          [primary action]
Figure or StatStrip
Tabs (if the page has sections)
Content grid: a main column (8 of 12) + a side column (4 of 12) on xl;
single column below lg
```

### 8.4 Copy

Plain, short and specific. Buttons say what happens ("Place paper order", "Reconnect Zerodha"). Errors say what went wrong and what to do next. Sentence case. No em dashes, no exclamation marks, no hype ("to the moon", "crush the market").

---

## 9. Screen blueprints

### 9.1 Home: your day as a night sky (the default landing after sign-in)

```
Thursday 24 December, 12:00 pm
You're up ₹6,453 today. Banks did nearly all of the lifting, and tech stocks gave back about a quarter.

REAL  Zerodha                     ✦ Indian market ▲ +0.42%      ✦ US market ▼ −0.35%
₹10,83,000.00                         HDFC Bank rose most, and Infosys fell most.
▲ +₹6,453.25 (+0.60%) today              ● HDFC Bank
                                        ╱  ▲ +2.14% Banks      ● Reliance
6 of the 11 holdings we can            ╱                      ╱  ▲ +0.64% Energy      8 rose
check are ahead of their       ────────────────────────────────────────────────────────────────
own market.                              ╲  ● TCS              ╲                      4 fell
                                          ╲    ▼ −0.88% Tech    ● Nvidia
                                           ● Infosys              ▼ −0.74% Tech
┌ The market ───────────┐ ┌ Your watchlist ───────┐ ┌ Biggest moves ─────────┐
```

- **A star is a holding, and the horizon is where its day began.** It climbs when its price rises and sinks when it falls, and further from the horizon means it moved more. Its size is what the holding is worth. Its name, its move and its sector stand beside it. Selecting a star opens its numbers.
- **Over the stars** are the two markets by the names people use, with the index that measures each one below. Then one sentence names the star that rose most and the one that fell most. The end of the horizon says how many rose and how many fell.
- **Who has a name:** the 12 largest, and always the two that moved furthest. The others are small stars, and a line says how many there are.
- **Names never cover each other.** `layout.ts` and `seats.ts` look for a place to the left or right first. Where a height is full, a star goes a little further out, but never past one that moved more. A trail runs behind the names in its way. One percent is never more than 170 pixels, so a quiet day looks quiet.
- **Its sizes are in pixels,** because its words are, so larger text in the browser moves nothing out of its place.
- **The sentence is worked out by code** (`lib/sky.ts`), never by AI.
- **Whose stars:** real holdings, or else paper positions, or else 12 large companies marked "Not your holdings". Real and paper are never in one sky. Someone with a broker never gets paper stars in place of their own.
- **Which day:** a move counts only on the day its market last traded, and today's amount only counts what traded today. An earlier session, coins on a weekend and a missing price are each said in a sentence below the sky. An old price is said there in amber.
- **While something is on its way:** no amount shows until every price in it has arrived. After that the page stays as it is while it's asked for again, also when a broker or the prices can't be read.
- **Motion:** the stars leave the horizon once, then a star moves only when its price does, or when the scale has to change. With reduced motion everything is in place at once.
- **Phone:** the sentence, what you own, the sky, then the panels. The same stars have a name there.

### 9.2 Portfolio

Tabs: Holdings · Performance · Allocation · Activity · Risk · Journal. A real account has Holdings and Allocation, because the others need a history. The header carries the switcher, ModeBadge and SyncBadge (real) or a "New paper order" button (paper).

### 9.3 Symbol `/s/[symbol]`

Header (symbol, name, exchange, currency, session, Price, Change, watchlist toggle, "Paper trade"). Tabs: Overview · Plan · AI Desk · Backtest · Fundamentals · News. Overview is the chart with the plan beside it (360px). The header keeps its height from the first paint. AI Desk, Backtest and Fundamentals load their code when they’re opened.

### 9.4 Markets

Tabs: Overview · Movers · Ideas · Levels · Screens. Overview ends with "How the whole market moved" and the sector table, for India or the US. One List picker, kept in `?u=` and carried by the tabs. Movers is NSE only and has its own. Method notes sit behind "How this works".

### 9.5 Watchlists, Alerts, News, Settings

- **Watchlists:** a list rail with the named lists, and a table with a month line, sortable by symbol, day and month.
- **Alerts:** Scheduled (active and paused) and Triggered (the firing log) tabs. Create via a sheet, or right-click a price on any chart. Live price alerts draw on the chart as dashed lines, which a mouse or a pen can drag to a new level.
- **News:** For you (up to 10 companies people hold or follow) and Markets, with the tone in a word.
- **Settings:** Profile, Security (Clerk), Brokers (connections with sync state, reconnect, disconnect), Preferences (the currency real holdings show in, risk per trade, markets), Data and privacy.

### 9.6 Landing (brand register)

| # | Section | Motion |
|---|---|---|
| 1 | Nav: wordmark, two anchor links, Sign in, Request invite. Transparent at top, then `ink-0` + hairline after 24px of scroll. | Background fade |
| 2 | **Hero:** headline (display-xl), one-line subhead, two CTAs, then a stack of 2–3 `glass-hero` cards (allocation, a portfolio value with sparkline, a drift or stop alert) floating over the grainy light field, built from real components with sample data, labelled "Sample data". | Headline line-split reveal; the frame rises 40px and scales 0.94→1 on scroll |
| 2a | **Your day in stocks, as a night sky:** 12 large companies as stars, drawn by the same component as Home (§9.1). Real delayed prices with their source and time, and stars of one size because nothing here is about how large a company is. All 12 have a name, on a phone too. Selecting a star opens its price. The code loads when the section comes into view or gets the keyboard's focus. Until then the same figures are there as text for a screen reader, and the section keeps the height of the sky, so nothing jumps. Times are Indian time, as in the cards below. A price that couldn't be refreshed is amber, and the note says so. | Stars leave the horizon once, when the section comes into view |
| 3 | **Indices tape:** a static row of sample indices that drifts with scroll position (not on autoplay). | Scroll-linked x translate |
| 4 | **Pinned 1, "Real and paper, never mixed":** one portfolio frame that scrubs from a real holdings view to a paper view (badge, blue rule and totals change). | Pinned, scrubbed |
| 5 | **Pinned 2, "From symbol to plan":** a chart draws, then the entry, stop and target lines and the size readout appear in sequence. | Pinned, scrubbed (stroke-dashoffset) |
| 6 | **AI desk shows its work:** analyst cards with sources. | Staggered reveal, max 6 |
| 7 | **Risk you can read:** VaR, drawdown and concentration figures. | Count-up once |
| 8 | **Trust:** read-only broker sync, Clerk auth with MFA, paper clearly labelled, your data exportable. A plain list, not cards. Where the reference has a customer-logo strip, Polaris has a plain text line naming its data sources and brokers it reads from. Never logos of companies that don't use it. | Fade |
| 9 | **Closing CTA + footer** with the disclaimer, privacy and terms. | None |

### 9.7 Learn

- **The map (from `xl`):** 30 lessons as stars in six groups, on the same night as Home. The next lesson is the pole star, a finished one is bright, one that's open is a ring, and one still to come is a speck. A line joins the lessons of a group, and never runs through a name (a test checks this). Only one group shows its names at a time, so the sky stays clear. Selecting a star or a group's name shows a lesson on the glass card above. Below `xl`, and with `?view=list`, the same lessons are rows.
- **A lesson, top to bottom:** one sentence with the point of it, one line on what to do first, the game, the button to finish, the videos, the threads.
- **A game** answers one question with one or two things to move. The answer is a sentence that changes as you move them, in type larger than its labels. Real figures carry their source and date, and anything made up says so. Every game works with a finger, a mouse and the keyboard, and shows its result without motion.
- **Videos:** a tile says YouTube and carries the title and channel exactly as YouTube shows them. Pressing play opens the player large with the list beside it. Nothing is drawn over the player.
- **Because of what you own** (signed in): at most one line for each lesson, with a fact and its date, never what to do.
- **More places to learn:** six short lists of free courses, books, and subreddits below the map. Each place has one line on what it's good for, and nothing there asks people to buy.
- **How far a market came back:** a real recovery says when a price "first closed above" its old high, never that it recovered. India's Sensex did so in 2010 and was under it again until 2013.

### 9.8 What isn’t open yet

Institutions (`/institutions`) and Your fund (`/fund`) are finished, and only the owner can use them for now. So are all lessons but two. Everybody else sees a sneak peek. How the lock works is in ARCHITECTURE §5.5.

- **In the menu** the links stay, with a small lock. A screen reader hears “Institutions, sneak peek”.
- **A sneak peek**, top to bottom: the name of the page with “Sneak peek” and the same small lock, one sentence that says what the page is for, a still picture of it, its day and whose numbers are in it, three things you can do there, and the waitlist.
- **The picture** has the page’s own night behind it and no frame. Its light is added to the background, so no wrapper around it may be `isolate`.
- **The waitlist** is one panel for everything that’s still closed, with one button. It names no price and no date. It promises only what’s finished. After joining, the button and the words over it make room for one sentence, which takes the focus.
- **A lesson that isn’t open** says what you’ll do in it and shows a picture of its game. Its videos and threads stay open to everyone, and a button leads to a lesson that’s open.
- **The tabs of Institutions** are Ownership, Order book, FII and DII, Short interest, and Global flows. The names are the ones professionals use, and the headline of each page stays plain.

What the pages themselves look like is in `frontend/src/paid/README.md`, which is only on the owner’s computer.

---

## 10. Accessibility (WCAG 2.2 AA, hard gate)

- Contrast: text 4.5:1, large text and UI boundaries 3:1. All tokens in §2 pass on `ink-0` to `ink-2` and on `glass` over the app light field; landing glass follows the §2.3 contrast rule.
- Focus: 2px `fg` (white) outline with a 2px offset on every focusable element. Never removed without a visible replacement. Never obscured by sticky bars (`scroll-margin` on targets).
- Keyboard: everything is reachable and operable; the palette, tabs, tables, sheets and menus follow the ARIA APG patterns.
- Focus after a delete: when a row goes away, focus moves to the next row, else the previous one, else the page's main action. Never to the top of the page.
- Targets: 44×44 minimum.
- Colour is never the only signal (§2.2).
- Forms: visible labels, errors tied to fields, an error summary on submit for forms with more than 3 fields.
- Live regions: prices are throttled; toasts are `role="status"`.
- Reduced motion: §6.4.
- Zoom: the layout holds at 200% zoom and at 320px width with no horizontal scroll.

---

## 11. Token implementation map

| Concept | Tailwind | CSS variable |
|---|---|---|
| Surfaces | `bg-ink-0..3` | `--ink-0..3` |
| Lines | `border-line`, `border-line-strong`, `border-control` | `--line`, `--line-strong`, `--control` |
| Text | `text-fg`, `text-fg-2`, `text-fg-3` | `--fg`, `--fg-2`, `--fg-3` |
| Semantic | `up`, `down`, `warn`, `paper` | `--up`, `--down`, `--warn`, `--paper` |
| Radius | `rounded-sm/md/lg/xl/2xl/full` | `--radius-sm..2xl` |
| Glass | `glass`, `glass-2`, `glass-hero`, `glass-up/down/warn/paper` (component classes in `globals.css`) | `--glass-*`, `--blur`, `--grain` |
| Silver text | `text-silver` | |
| Shadow | `shadow-overlay`, `shadow-card` (inset highlight) | |
| Motion | `duration-fast/base/slow`, `ease-standard`, `ease-exit` | `--dur-*`, `--ease-*` |

The legacy aliases (`bgPrimary`, `textSecondary`, `accentGreen`, `glass-panel` and the rest) are deprecated. They are removed in TASKS T1.x and must not appear in new code.
