# CindyScore — Frontend Design System

> **Source of truth:** Figma file `CindyScore` (file key `ZEIwApvjI3cPQMW9pY543J`).
> When this document and Figma disagree, **stop and ask** — do not guess or "improve".
> Every rule below uses **MUST / MUST NOT / SHOULD** in the RFC 2119 sense.

---

## 0. Rules for AI agents and contributors (read first)

1. You **MUST** use only the tokens defined in this file. No raw hex values, `rgb()`, `hsl()`, named colors (`white`, `black`), or arbitrary Tailwind values (`text-[#fff]`, `bg-[#123456]`, `text-[17px]`) in components.
2. You **MUST** implement screens from the Figma MCP (`get_design_context` + screenshot), then map every value it returns onto the tokens below. Figma's generated code is a *reference*, not final code.
3. If Figma output contains a value that is **not** a token (e.g. `#FFFFFF`, a 13px font size, a 6px radius), you **MUST** snap it to the nearest token and list it in your PR/summary as a design deviation. You **MUST NOT** add a new token to make it fit.
4. You **MUST NOT** use absolute positioning for layout that Figma expresses with absolute `left/top` values. Rebuild it with flex/grid using the spacing tokens. Absolute positioning is allowed only for overlays (progress-ring icon, toast, modal).
5. You **MUST NOT** add visual elements that are not in Figma: no extra shadows, gradients, borders, dividers, emojis, illustrations or decorative icons.
6. Before finishing any screen, compare it against the Figma screenshot at **402 × 874** and fix mismatches.

---

## 1. Typography

| Rule | Value |
|---|---|
| Font family | **DM Sans** — the only family allowed |
| Loading (Next.js) | `next/font/google` → `DM_Sans`, `subsets: ['latin']`, `weight: ['600']`, `display: 'swap'`, exposed as CSS var `--font-dm-sans` |
| Fallback stack | `var(--font-dm-sans), system-ui, sans-serif` (fallback is for loading only — never as a design choice) |
| Weight | **600 (SemiBold)** for all text. No other weights unless added here first. |
| Italics / underline | Not allowed, except underline on inline text links |
| Letter-spacing | Default (0). Do not adjust. |

### Type scale (the only allowed sizes)

| Token | Size | Line height | Used for (from Figma) |
|---|---|---|---|
| `text-display` | 32px | 32px | Big stat numbers ("9 rounds") |
| `text-h1` | 24px | 32px | Screen titles, section headings ("Do Cindy", "History", "Welcome Back!") |
| `text-h2` | 20px | 24px | Card titles, dates, round pills ("Sun, Dec 6", "9 rounds") |
| `text-body` | 16px | 24px | Body copy, button labels, card labels ("Your Best", "See Summary") |
| `text-caption` | 14px | 20px | Secondary info, nav labels, timestamps ("12:50 AM", "Home") |

- You **MUST NOT** use any font size outside this table.
- Multi-line display text (e.g. "9 / rounds") **MUST** use `text-display`'s line height, not 24px.

---

## 2. Color

### 2.1 Palette — exactly five colors

| Token | Hex | Figma variable | Role |
|---|---|---|---|
| `accent` | `#C7E831` | `Accent` | Primary actions, active nav tab, progress ring, key highlights |
| `primary` | `#1F303C` | `Primary` | App background, dominant surfaces, navbar background |
| `secondary` | `#ACB5C5` | `Secondary` | Muted text, inactive nav tabs/icons, supporting UI |
| `surface` | `#344450` | `Surface` | Cards, list items, secondary buttons, input backgrounds |
| `text` | `#F7FAFC` | `Text` | All primary text and icons on dark surfaces |

> Figma variable names match these tokens 1:1 (Figma uses Title Case; code uses lowercase).
> When Figma MCP output contains a hex value, map it to the token with the same hex.

### 2.2 The single allowed tint

The design uses **accent at 25% opacity** over `primary` for highlight surfaces (Progress Card background, round-count pills).

| Token | Value | Allowed on |
|---|---|---|
| `accent-tint` | `#C7E831` at **25% opacity** (`rgb(199 232 49 / 0.25)`) | Highlight cards and stat pills only |

- This is the **only** opacity variant permitted. No other color may be used with reduced opacity, except the modal scrim (§5.6).
- You **MUST NOT** create lighter/darker shades, gradients or blends of any color.

### 2.3 Allowed text/background pairs (WCAG contrast)

| Text ↓ / Background → | `primary` #1F303C | `surface` #344450 | `accent` #C7E831 | `secondary` #ACB5C5 |
|---|---|---|---|---|
| `text` #F7FAFC | ✅ 13.0:1 | ✅ 9.6:1 | ❌ 1.3:1 | ❌ 2.0:1 |
| `secondary` #ACB5C5 | ✅ 6.6:1 | ✅ 4.9:1 | ❌ | — |
| `accent` #C7E831 | ✅ 9.7:1 | ✅ 7.2:1 | — | ❌ |
| `primary` #1F303C | — | ❌ | ✅ 9.7:1 | ✅ 6.6:1 |

- Text or icons on an **`accent`** background (e.g. a primary button) **MUST** use `primary`, never `text`.
- `text` **MUST NOT** be placed on `accent` or `secondary` backgrounds.
- Pure white (`#FFFFFF`) and pure black are **forbidden** — use `text` and `primary`.

---

## 3. Spacing, size and shape

| Token | Value | Use |
|---|---|---|
| `space-1` | 4px | Icon ↔ label gap (nav tabs) |
| `space-2` | 8px | Tight inline gaps |
| `space-3` | 12px | Pill padding, small gaps |
| `space-4` | 16px | Card inner gaps |
| `space-5` | 20px | Card inner padding |
| `space-6` | 24px | **Screen horizontal padding**, gap between sections |
| `space-8` | 32px | Large section separation |

- Screen content width = viewport − 2 × `space-6` (354px at 402px wide).
- You **MUST NOT** use spacing values outside this scale.

| Token | Value | Use |
|---|---|---|
| `radius-md` | 8px | Cards, buttons, pills, inputs, toasts |
| `radius-lg` | 20px | Modals, bottom sheets |
| `radius-full` | 9999px | Circular buttons, avatars |

| Element | Size |
|---|---|
| Icon (default) | 24 × 24 |
| Icon (feature, inside cards) | 46 × 46 |
| Touch target minimum | 44 × 44 |
| List card / action card height | 91px |
| Navbar height | 94px (+ safe-area inset) |

### Elevation
- **No shadows.** Hierarchy comes from `primary` → `surface` → `accent-tint` layering only.

---

## 4. Iconography

- Icon set: **Material Symbols Rounded** only (matches Figma: `material-symbols:*-rounded`). Prefer the `@iconify/react` package with `material-symbols:*` icons, or the exported SVGs.
- Icons **MUST** be single-color, using `text`, `secondary` or `accent` (or `primary` when on `accent`).
- The **Cindy logo** **MUST** be the exported SVG from Figma, unmodified. Never redraw or recolor it.

---

## 5. Components

Every component **MUST** define all of the states below using only palette tokens.

### 5.1 Buttons

| Variant | Background | Label/icon | Hover | Active (pressed) | Focus | Disabled |
|---|---|---|---|---|---|---|
| Primary | `accent` | `primary` | `accent-tint` ring 2px outside | scale 0.97 | 2px `text` outline, 2px offset | `surface` bg, `secondary` label |
| Secondary | `surface` | `text` | 2px `secondary` border | scale 0.97 | 2px `accent` outline, 2px offset | `surface` bg, `secondary` label |
| Icon (circular) | `surface` | `accent` | 2px `secondary` border | scale 0.95 | 2px `accent` outline | `secondary` icon |

- Height 45px, `radius-md`, label `text-body`.
- States **MUST NOT** introduce new colors, opacity changes or shades — use borders/outlines/scale only.

### 5.2 Cards
- Default: `surface` background, `radius-md`, padding `space-5`, no border, no shadow.
- Highlight (Progress Card): `accent-tint` background.
- Clickable cards follow the Secondary button hover/active/focus states.

### 5.3 Pills / badges
- `accent-tint` background, `accent` text, `text-h2`, `radius-md`, padding `space-1` × `space-3`.

### 5.4 Navbar (bottom tab bar)
- Fixed to the bottom, `primary` background, 1px top border in `accent`.
- Tabs: icon (28px, measured from the Figma screens; see Deviations) + label (`text-caption`), gap `space-1`, evenly distributed across the bar inside 20px side padding.
- Active tab: `accent` icon + label. Inactive: `secondary`.
- Tabs: **Home, Start, Profile** (do not add tabs that aren't in Figma).

### 5.5 Forms and inputs
- Background `surface`, text `text`, placeholder `secondary`, `radius-md`, height 45px.
- Focus: 2px `accent` outline. Error: 2px `accent` outline + `text-caption` message in `text` (no red — red is not in the palette).
- Labels: `text-caption`, `secondary`.

### 5.6 Modals, dialogs and toasts
- Modal: `surface` background, `radius-lg`, padding `space-6`.
- Scrim: `primary` at **60% opacity** (the only other opacity exception).
- Toast: `surface` background, `radius-md`, slides up from behind the navbar, auto-dismisses after **3s**.

---

## 6. Motion

| Use | Duration | Easing |
|---|---|---|
| Hover/press feedback | 150ms | `ease-out` |
| Screen transitions, toasts entering | 300ms | `ease-out` |
| Elements leaving | 250ms | `ease-in` |

- You **MUST** respect `prefers-reduced-motion: reduce` (disable transforms, keep opacity fades ≤150ms).

---

## 7. Layout

- **Mobile-first**. Design frame: **402 × 874**. Content max-width 402px, centered on larger screens with `primary` around it.
- Screen padding: `space-6` horizontal. The navbar overlays content, so scrollable screens need bottom padding ≥ navbar height.
- Use flex/grid with `gap`, not margins between siblings.

---

## 8. Implementation tokens (Next.js + Tailwind)

```css
/* app/globals.css (Tailwind v4) */
@import "tailwindcss";

@theme {
  --color-*: initial;               /* remove Tailwind's default palette */
  --color-accent: #C7E831;
  --color-primary: #1F303C;
  --color-secondary: #ACB5C5;
  --color-surface: #344450;
  --color-text: #F7FAFC;
  --color-accent-tint: rgb(199 232 49 / 0.25);
  --color-scrim: rgb(31 48 60 / 0.6);

  --font-*: initial;
  --font-sans: var(--font-dm-sans), system-ui, sans-serif;

  --text-*: initial;
  --text-display: 32px; --text-display--line-height: 32px;
  --text-h1: 24px;      --text-h1--line-height: 32px;
  --text-h2: 20px;      --text-h2--line-height: 24px;
  --text-body: 16px;    --text-body--line-height: 24px;
  --text-caption: 14px; --text-caption--line-height: 20px;

  --radius-*: initial;
  --radius-md: 8px;
  --radius-lg: 20px;
  --radius-full: 9999px;
}
```

- Spacing tokens map onto Tailwind's default 4px scale: `space-1` = `p-1`/`gap-1` … `space-6` = `gap-6`, `space-8` = `gap-8`. Use only 1, 2, 3, 4, 5, 6, 8.
- Resetting `--color-*`, `--font-*`, `--text-*` and `--radius-*` to `initial` makes any off-system class (`bg-red-500`, `text-lg`, `rounded-xl`) **fail to exist**, which enforces this document at build time.
- Add an ESLint rule (e.g. `eslint-plugin-tailwindcss` `no-arbitrary-value`, or `no-restricted-syntax` for `/#[0-9a-fA-F]{3,8}/` in `.tsx`) so arbitrary values fail CI.

---

## 9. Core rule

Do not add visual elements outside this typography, color, spacing, radius and icon system.
If a design need cannot be met with these tokens, **raise it with design — do not invent a value.**

## Deviations (owner-approved, 2026-12-10)

Where the Figma screens and this file disagree, the owner chose the screens. These are the known differences:

- **Landing text sizes.** `text-hero` (65px) and `text-hero-sm` (36px), landing page only, so above the 32px cap. They scale down on phones narrower than 402px.
- **Landing button.** 293 × 45, 24px corners, padding 18px, from the Figma frame.
- **"CindyScore" in `accent` on `secondary`** (landing), though the contrast is low.
- **Exact pixel spacing.** Margins and offsets measured from the screens (e.g. 19px, 21px, 29px) instead of the nearest spacing token.
- **Line heights.** "Welcome Back!" uses 30px (Figma 24/24 in a taller frame); Home's time and "reps remaining" lines use 14/24 as in Figma.
- **Tab bar icons** are 28px, not 24px.
- **Two extra colours** from the Figma screens: `camera` `#304555` (the camera area before the picture arrives) and `stop` `#B25353` (the stop button on the live screen).
- **Live screen text.** The clock is 36px, the rep count 64px and the ±1 labels 36px, all above the 32px cap. "Round 1" and the move name are `text` at 50% opacity, as in Figma (about 4.4:1 contrast, just under AA for 16px; 55% would pass). On phones narrower than 380px the live card shrinks: count 48px, clock 30px, ±1 buttons 64px.
- **Live and Start camera messages** use the Figma status bar: `accent-tint` background, `accent` text, 36px tall, `text-h2`.
- **Input fields** (Figma: Profile, sign in, sign up): `secondary` background with `primary` text, 40px tall, and a 16px `text` label "New Username" (§5.5 says `surface`, 45px and a 14px `secondary` label).
- **Short pill buttons.** BACK, SAVE, SIGN OUT, SIGN IN, SIGN UP, DONE and Try again are 233px wide (Figma), the same pill as the 293px landing button.
- **Tab bar line** stops 24px from each side (Figma navbar X24, W354).
- **Sign-in screens.** A disabled button on a `surface` card uses `primary` (a `surface` button would vanish), and whole-form messages sit on `primary` inside the card (`accent-tint` there fails contrast). Field errors are `text-caption` in `text`.
