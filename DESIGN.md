# DESIGN.md — Studyfocusdeskskill Design System Contract

> Inspired by **Apple macOS 26 Tahoe Liquid Glass**, **Awwwards Liquid Glass UI**, and **ibelick/skills** (`baseline-ui`, `fixing-motion-performance`, `fixing-accessibility`).

## 1. Visual Identity & Aesthetic Principles

- **Core Material**: Adaptive crystal Liquid Glass + Frosted Glass layered over calm photographic nature windows and a tactile 2.5D study desk.
- **Restraint Over Flash**: NO purple/neon gradients, NO heavy glowing borders as primary affordances, NO cluttered card-on-card noise.
- **Single Accent Per View**: Each scenic wallpaper supplies a serene `--scene-accent` (warm gold, bamboo jade, sunset amber, frost blue, sakura slate); focus modes use their own subtle semantic dot/ring color.
- **Readable Contrast Always**: Bright scenic areas (`alpine_morning`, `sakura_lake`) are paired with subtle adaptive translucent backing fills and scrims so primary text always maintains strong legibility.

## 2. Glass Surface Tiers

| Token / Variant | Use Case | Backdrop Blur | Saturation | Border Highlight |
| :--- | :--- | :--- | :--- | :--- |
| `clear` (`.lg-clear`) | Floating status pills, world clock capsules, quick tooltips | `14px` | `155%` | 1px top/left soft white specular rim |
| `frosted` (`.lg-frosted`) | Centered Pomodoro clock, left Workbench Sidebar, focus mode capsule bar | `calc(var(--glass-blur, 24px))` | `180%` | 1px specular edge + subtle inner sheen + optional static SVG refraction |
| `elevated` (`.lg-elevated`) | Modals, Pen Box Studio, Extension Center, Command Palette, Furniture Drawer | `32px` | `190%` | Crisp inner bevel + soft depth shadow |

### Glass Tones
- `adaptive` (default): Translucent tinted glass reacting gently to the active window wallpaper (`--scene-tint`).
- `obsidian`: Low-glare smoked dark glass for deep late-night study sessions.
- `warm-mist`: Soft warm frosted parchment glass pairing harmoniously with oak/walnut desks.

## 3. Z-Index Scale (Fixed Semantic Layers)

No arbitrary `z-[999]` values allowed. Always use CSS variables or semantic tokens:

```css
--z-backdrop: 0;   /* Scenic nature wallpaper */
--z-window: 10;    /* Architectural window frame & light rays */
--z-desk: 20;      /* 2.5D desk surface, computer, cup, pen box, world clocks, decor */
--z-clock: 30;     /* Centered frosted Liquid Glass focus clock & ambient pills */
--z-sidebar: 40;   /* Left Workbench navigation rail */
--z-popover: 50;   /* Hover tips, world clock editors, ambient mixer, drawer */
--z-modal: 60;     /* Pen Box Studio, Focus Guard AlertDialog, Command Palette */
--z-toast: 70;     /* Transient glass toast notifications */
```

## 4. Typography Rules

- **Sans**: `'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Noto Sans SC', sans-serif`
- **Mono / Numerals**: `'JetBrains Mono', 'SF Mono', ui-monospace, monospace`
- **Mandatory `tabular-nums`**: EVERY clock digit (`HH:MM:SS`), Pomodoro countdown, world clock, calendar date cell, hydration counter, word count, and analytics metric MUST use `tabular-nums` so digits never jitter horizontally.
- **Wrapping**: Headings use `text-balance`; descriptions and notes use `text-pretty`. Dense sidebar labels use `truncate`.

## 5. Motion & Performance Rules (`ibelick/skills/fixing-motion-performance`)

1. Animate **compositor properties only**: `transform`, `opacity`.
2. **NEVER** animate `width`, `height`, `top`, `left`, `margin`, `padding`, or large `backdrop-filter` blur radii continuously.
3. Interaction feedback (`hover`, `active`, toggle, focus ring) must be `<= 200ms` with `ease-out`.
4. Static SVG `<feDisplacementMap>` liquid refraction filter is defined once in `<LiquidGlassDefs />` — zero per-frame filter regeneration.
5. Ambient loops (water ripples, steam wisps, bubbles, candle flicker, cat ear twitch) use lightweight GPU keyframes and pause when off-screen or when `prefers-reduced-motion` / `reduceMotionOverride` is active.
6. Respect `prefers-reduced-transparency` with clean high-opacity solid frosted fallbacks.

## 6. Accessibility & Component Craft (`ibelick/skills/fixing-accessibility`)

- Use `cn()` (`clsx` + `tailwind-merge`) for conditional classes.
- Use native `<button>`, `<a>`, `<input>` elements; NEVER use clickable `<div>`/`<span>` without keyboard semantics.
- Every icon-only button MUST have a localized `aria-label`.
- Use **Radix UI** primitives (`AlertDialog`, `Dialog`, `Switch`, `Tabs`, `Slider`, `Tooltip`) for keyboard, focus trap, and Escape dismissal.
- Always use `AlertDialog` for destructive actions (delete focus mode, reset data, delete task/note) and Focus Mode App Guard confirmations.
- Full-viewport shell MUST use `h-dvh` (never `h-screen`).
- Respect `safe-area-inset` for fixed floating edges.
