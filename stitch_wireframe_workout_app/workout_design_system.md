---
name: "Workout — Minimalist Home Fitness"
description: "Clean, high-contrast light-mode design system for an equipment-free, at-home daily workout mobile web app."
---

## Overview

Workout is a minimalist, equipment-free daily home fitness app built for beginners and busy working adults. The visual direction pairs a crisp, airy light canvas with pure white elevated cards, hairline borders, and generous whitespace to keep focus on movement and time. Energetic coral-orange signals primary actions and active workout timers, while fresh teal-green rewards completed exercises, rest recovery, and daily streaks.

- **Brand Personality:** Encouraging, focused, calm, and practical — zero gym-bro clutter, zero dark-mode heaviness.
- **Design Style:** Modern minimalist wellness UI with flat elevated cards, 16px rounded corners, crisp hairline borders, and 48px+ touch-friendly controls.

## Colors

Every color role is tuned for high legibility in bright home environments. Mode-agnostic brand tokens preserve the exact palette hexes, while semantic `light:` roles ensure accessible contrast across surfaces and text.

- **Coral Orange (`coral`):** `#FF5A36` — Primary brand accent for active timers, progress rings, selected goal chips, and primary CTAs.
- **Teal Green (`teal`):** `#10B981` — Secondary accent for completed exercises, weekly consistency bars, and streak badges.
- **Canvas & Surfaces:** Crisp `#F8FAFC` background canvas with `#FFFFFF` elevated cards and `#E2E8F0` 1px hairline borders.
- **Typography:** High-contrast `#0F172A` charcoal for headings and active metrics; `#64748B` muted slate for supporting labels and metadata.

```yaml
colors:
  coral: "#FF5A36"
  coral-soft: "#FFEDE9"
  coral-dark: "#D73E1E"
  teal: "#10B981"
  teal-soft: "#ECFDF5"
  teal-dark: "#059669"
  canvas: "#F8FAFC"
  card: "#FFFFFF"
  border-hairline: "#E2E8F0"
  ink: "#0F172A"
  ink-muted: "#64748B"
  light:
    primary: "#FF5A36"
    on-primary: "#0F172A"
    primary-container: "#FFEDE9"
    on-primary-container: "#8C1900"
    secondary: "#059669"
    on-secondary: "#1C1C1C"
    secondary-container: "#ECFDF5"
    on-secondary-container: "#005236"
    background: "#F8FAFC"
    on-background: "#0F172A"
    surface: "#F8FAFC"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F5F9"
    surface-container: "#E2E8F0"
    on-surface: "#0F172A"
    on-surface-variant: "#64748B"
    outline: "#94A3B8"
    outline-variant: "#E2E8F0"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
```

## Typography

**Plus Jakarta Sans** provides crisp geometric structure for headings, workout titles, and large countdown timers. **Instrument Sans** handles body copy, form cues, and compact metadata with open counters for effortless scanning mid-workout. **Source Code Pro** is available for monospace tabular readouts.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 44px
    fontWeight: 800
    lineHeight: 48px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 36px
    letterSpacing: -0.75px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-timer:
    fontFamily: "Source Code Pro"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.5px
```

## Layout & Spacing

Designed mobile-first for a `390×844` viewport using a single-column vertical flow with `20px` horizontal page margins and a strict `4px` / `8px` spacing grid. Interactive targets (buttons, goal chips, category cards, bottom nav items, and completion checkboxes) maintain a minimum `48px` height for effortless one-handed tapping during workouts.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on tonal contrast (`#FFFFFF` cards sitting on `#F8FAFC` canvas) paired with crisp `1px` hairline borders (`#E2E8F0`) rather than heavy drop shadows. Sticky bottom CTA bars and bottom navigation bars use a solid `#FFFFFF` background with a `1px` top border (`#E2E8F0`) and subtle upward shadow—no glassmorphism or backdrop blur.

## Shapes

Cards and primary containers use soft `16px` rounded corners (`rounded-lg`). Buttons, input fields, and selectable chips use `12px` (`rounded-md`) or full pill (`rounded-full`) geometry for tactile clarity.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and immediate so the app responds without lag between sets. Timer rings and progress bars animate smoothly on `transform` and `opacity` only, honoring `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, encouraging, concise, and practical. Example: *"Ready to move?"*, *"Take a Breather"*, *"No equipment needed. Runs right in your browser."*
- **Capitalisation:** Title Case for screen titles, workout names, and button CTAs; Sentence case for subtitles, form cues, and helper notes.
- **Button and action labels:** Action-oriented verb phrases (*"Build My Plan"*, *"Start Workout"*, *"Begin Session"*, *"Mark Exercise Done"*, *"Skip Rest"*).
- **Numbers and units:** Tabular numerals (`tabular-nums`) for all timers (`00:20`, `00:15`), durations (`18 min`), reps (`20 reps`), and streak counts (`4 days`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
