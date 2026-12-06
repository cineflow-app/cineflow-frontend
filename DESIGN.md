---
name: CineFlow Starlight Dark Mode
description: Midnight-sky streaming cinema interface with luminous ice-blue accents, translucent glass surfaces, and crisp Vietnamese typography.
colors:
  starlight-accent: "#7dd3fc"
  starlight-strong: "#38bdf8"
  starlight-soft: "#bae6fd"
  midnight-deep: "#02050d"
  midnight-canvas: "#030712"
  midnight-elevated: "#050d21"
  glass-surface: "rgba(10, 22, 46, 0.68)"
  glass-border: "rgba(186, 230, 253, 0.14)"
  text-primary: "#f1f5f9"
  text-secondary: "#cbd5e1"
  text-muted: "#94a3b8"
  semantic-success: "#34d399"
  semantic-danger: "#fb7185"
typography:
  display:
    fontFamily: "Be Vietnam Pro, system-ui, -apple-system, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Be Vietnam Pro, system-ui, -apple-system, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Be Vietnam Pro, system-ui, -apple-system, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "Be Vietnam Pro, system-ui, -apple-system, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Be Vietnam Pro, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.02em"
rounded:
  sm: "10px"
  md: "16px"
  lg: "24px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.starlight-accent}"
    textColor: "{colors.midnight-canvas}"
    rounded: "{rounded.pill}"
    padding: "10px 24px"
  button-secondary:
    backgroundColor: "{colors.midnight-elevated}"
    textColor: "{colors.starlight-soft}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  card-glass:
    backgroundColor: "{colors.glass-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "16px"
  input-pill:
    backgroundColor: "{colors.midnight-elevated}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
---

# Design System: CineFlow Starlight Dark Mode

## Overview

**Creative North Star: "Midnight Observatory Cinema"**

CineFlow is designed as an intimate open-air cinema beneath a clear midnight sky. The interface stays deep, quiet, and low-glare so film posters, backdrops, and video streams command full visual focus, while soft ice-blue starlight highlights guide every interactive action without harsh neon glare.

Every surface is engineered for both visual atmosphere and low-end hardware efficiency: pure CSS radial gradients replace heavy GPU blur blobs, offscreen movie grids use native `content-visibility: auto`, and motion stays subtle and interruptible.

**Key Characteristics:**
- Deep midnight-blue radial canvas (`#030712` to `#02050d`) that reduces eye strain during night viewing.
- Luminous ice-blue starlight accents (`#7dd3fc` / `#38bdf8`) reserved strictly for primary actions, active navigation, and focus indicators.
- Translucent frosted glass panels (`glass-panel`) with delicate top hairline specular highlights.
- Native Vietnamese typographic clarity powered by `Be Vietnam Pro` with `tabular-nums` for ratings, durations, and analytics.

## Colors

A dark nocturnal slate-navy foundation anchored by a single cool starlight-sky accent family and restrained semantic states.

### Primary
- **Starlight Sky** (`#7dd3fc`): Primary interactive accent, active nav rings, focus outlines, icon highlights, and progress bars.
- **Cerulean Beam** (`#38bdf8`): High-emphasis gradient start for primary CTA buttons (`starlight-btn`) and chart focal series.
- **Ice Mist** (`#bae6fd`): Soft luminous highlight for primary CTA end-stops, active pills, and subtle border tints.

### Neutral
- **Midnight Deep** (`#02050d`): Deepest canvas edge and theater-mode backdrop.
- **Night Canvas** (`#030712`): Primary page background and dark text on luminous `starlight-btn` controls.
- **Elevated Navy** (`#050d21`): Solid input fills, dropdown menus, and mobile navigation drawer surface.
- **Glass Surface** (`rgba(10, 22, 46, 0.68)`): Translucent container fill for cards, modals, and toolbars.
- **Hairline Ice Border** (`rgba(186, 230, 253, 0.14)`): Default 1px structural divider for cards, inputs, and bars.
- **Cloud White** (`#f1f5f9`): Primary headings and active body text.
- **Slate Silver** (`#cbd5e1`): Secondary descriptions and synopsis copy.
- **Horizon Muted** (`#94a3b8`): Metadata labels, timestamps, and secondary captions.

### Semantic
- **Emerald Live** (`#34d399`): Free public-domain badges, connected health indicators, and positive metrics.
- **Rose Alert** (`#fb7185`): Destructive actions, form validation errors, and stream failure banners.

### Named Rules
**The Starlight Restraint Rule.** Luminous `starlight-btn` fills are limited to one primary call-to-action per section (e.g., "Xem ngay", "Đăng ký", "Tạo phim"). Secondary controls always step down to translucent navy pills with hairline borders.

**The Cinema Contrast Rule.** Body copy over backdrops must always sit behind a multi-stop midnight gradient scrim (`#030816` → `#050e24/85` → transparent) so legibility stays ≥4.5:1 regardless of poster brightness.

## Typography

**Display Font:** `Be Vietnam Pro` (with `system-ui, -apple-system, sans-serif` fallback)
**Body Font:** `Be Vietnam Pro` (with `system-ui, -apple-system, sans-serif` fallback)
**Label/Mono Font:** `ui-monospace, SFMono-Regular, Menlo, monospace` (used strictly for keyboard shortcuts like `Ctrl K`, stream format tags, and raw IDs)

**Character:** Geometric, clean, and natively crafted for Vietnamese diacritics—bold display titles stay compact and balanced while body paragraphs remain effortless to scan at night.

### Hierarchy
- **Display** (`800`, `24px–48px`, `1.12` line-height): Hero Billboard film titles with `text-wrap: balance`.
- **Headline** (`700`, `20px–24px`, `1.25` line-height): Page headers, watch page titles, and modal headers.
- **Title** (`700`, `18px–20px`, `1.35` line-height): Horizontal movie row headings and dashboard section titles.
- **Body** (`400`, `14px–16px`, `1.6` line-height): Movie synopses (capped at `62ch–72ch`), reviews, and descriptions.
- **Label** (`600`, `11px–12px`, `1.2` line-height): Rating badges, genre pills, duration tags, and control labels.

### Named Rules
**The Tabular Data Rule.** Every rating (`8.8`), release year (`2025`), duration (`01:42:10`), countdown, and dashboard metric must apply `tabular-nums` so numbers align cleanly and never jitter during live updates.

## Layout

- **Max Container Width:** `1280px` (`max-w-7xl`) centered with responsive horizontal gutters (`16px` mobile, `24px` tablet, `32px` desktop).
- **Vertical Rhythm:** `40px` (`space-y-10` / `space-y-11`) between major homepage sections; `16px–24px` inside cards and modals.
- **Movie Grids:** Responsive `2` columns on mobile → `3` on `sm` → `4` on `md` → `5` on `lg`, with fixed `2:3` poster aspect ratios to prevent Cumulative Layout Shift (CLS).
- **Touch Targets:** Interactive navigation links and primary action buttons maintain a minimum height of `42px–44px` on mobile viewports (`< 768px`).

## Elevation & Depth

CineFlow combines **tonal layering** with **soft midnight depth shadows** and subtle top-edge glass highlights (`inset 0 1px 0 rgba(224, 242, 254, 0.08)`).

### Shadow Vocabulary
- **Hero Stage** (`box-shadow: 0 24px 80px rgba(3, 10, 28, 0.88)`): Grounds the primary Hero Billboard above the starfield.
- **Card Lift** (`box-shadow: 0 12px 36px rgba(56, 189, 248, 0.16)`): Appears only on hover elevation (`-translate-y-1.5`) for movie cards.
- **Starlight Glow** (`box-shadow: 0 0 24px rgba(125, 211, 252, 0.28)`): Soft ambient glow reserved for primary `starlight-btn` CTAs and active video player frame.

### Named Rules
**The Flat-at-Rest Rule.** Movie cards remain flat at rest with only a 1px hairline border; elevation shadow and `6px` vertical lift appear strictly on pointer hover or keyboard focus.

## Shapes

- **Cards & Modals:** Softly rounded cinema corners (`16px` / `rounded-2xl`; `24px` / `rounded-3xl` for the Hero Billboard).
- **Buttons, Inputs, Chips & Badges:** Full pill geometry (`9999px` / `rounded-full`) for tactile cohesion across navigation, filters, and player controls.
- **Avatars & Media Thumbnails:** Circular (`9999px`) for user profiles, cast portraits, and Hero slide selectors; `2:3` vertical rectangle for posters; `16:9` widescreen for backdrops and video players.

## Components

### Buttons
- **Shape:** Full pill (`9999px`).
- **Primary (`starlight-btn`):** Diagonal ice-blue gradient (`#38bdf8` → `#7dd3fc` → `#bae6fd`), `#030a18` bold text, `10px 24px` padding, subtle `-1px` lift on hover.
- **Secondary:** `rgba(15, 23, 42, 0.70)` fill, `1px solid rgba(186, 230, 253, 0.25)` border, `#e0f2fe` text, brightens border to `rgba(125, 211, 252, 0.50)` on hover.
- **Ghost / Control Pill:** `#040a1a/80` fill, `1px solid rgba(186, 230, 253, 0.15)` border, `34px` minimum height for video player tools.

### Cards / Containers (`glass-panel`)
- **Corner Style:** `16px` (`rounded-2xl`).
- **Background:** `linear-gradient(155deg, rgba(13, 28, 58, 0.68) 0%, rgba(7, 16, 36, 0.62) 100%)` with `backdrop-filter: blur(18px)`.
- **Border:** `1px solid rgba(186, 230, 253, 0.14)` with `inset 0 1px 0 rgba(224, 242, 254, 0.08)`.
- **Internal Padding:** `14px` on movie cards, `16px–24px` on content panels.

### Inputs / Fields
- **Style:** `#050d21/80` fill, `1px solid rgba(186, 230, 253, 0.15)` border, `9999px` pill radius for search/filter controls and `12px` for multi-field admin/auth forms.
- **Focus:** Border shifts to `rgba(125, 211, 252, 0.60)` with `0 0 20px rgba(125, 211, 252, 0.18)` ambient ring.

### Navigation
- Sticky `64px` top bar (`bg-[#040a1a]/75 backdrop-blur-xl`), brand mark on left, pill links with `aria-current="page"` glow ring, `Ctrl+K` Command Search trigger, and an accessible `44px`-row mobile drawer.

### Pro Cinema VideoPlayer
- `16:9` widescreen frame with Theater Mode dim overlay, floating OSD feedback toast, `Skip Intro` pill, and a two-tier control bar (compact primary row always visible; secondary pro utilities collapsible on mobile with active badge count).

## Do's and Don'ts

### Do:
- **Do** use `glass-panel` and `--cf-*` CSS variables from `src/app/globals.css` so every new page matches the midnight observatory palette.
- **Do** preserve `2:3` poster ratios and `SmartImage` fallbacks so grids never shift layout while loading.
- **Do** apply `tabular-nums` to all ratings, durations, counts, and analytics numbers.
- **Do** keep mobile controls single-row or collapsible with `≥42px` touch targets on primary actions.

### Don't:
- **Don't** add heavy multi-layer `blur-[120px+]` background blobs that degrade GPU/RAM on low-spec devices.
- **Don't** place un-scrimmed white text directly over bright movie posters or backdrops.
- **Don't** use raw emoji icons where `lucide-react` vector icons belong.
- **Don't** stack more than one primary `starlight-btn` in the same immediate action group.
