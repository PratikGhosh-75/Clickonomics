# Clickonomics 2.0 — *Played, Not Read*

An intricate, frontend-first interactive behavioral playground exploring the hidden economics behind every tap, scroll, and interface nudge.

## Modular File Structure
- `index.html` — Semantic layout for the Hero 3-Tab Attention Console, Floating Chapter Rail, Live Telemetry Ticker, 6 Playable Labs, Shortcut Modal, and Behavioral Passport Finale.
- `styles.css` — Dual-theme design system (**Midnight Feed** dark futuristic glass/neon HUD vs. **Daylight Lab** tactile editorial pop print), **X-Ray Blueprint Mode**, and responsive layouts.
- `data.js` — Editorial drops, benchmarks, ticker items, and 6 behavioral archetypes.
- `audio.js` — Synthesized Web Audio micro-SFX engine (zero external audio files).
- `labs.js` — Interactive engines for all 6 labs:
  1. **01 The Phantom Middle** (Anchoring, Monthly/Annual framing, $/GB Unit Math, Live Decoy Price Slider)
  2. **02 The 12-Button Maze** (3-round Hick's Law reaction sprint: Chaos vs. Smart Grouping vs. Pure Clarity)
  3. **03 The Sneaky Default** (Pre-ticked preferences, Confirm-Shaming copy, and Ethical Honest UI)
  4. **04 The Slot-Machine Scroll** (Variable vs. Predictable drops, Rarity Collection, Confetti & SVG Anticipation Curve)
  5. **05 The Ticking Clock** (Live countdown + 3-Toggle Scarcity Stripper)
  6. **06 The Bottomless Cup** (Interactive Mini-Phone Infinite Loop vs. Mindful Stopping Cue + Scroll Odometer)
- `app.js` — State engine (`localStorage`), Dual-Theme & X-Ray controller, Keyboard Shortcuts (`1–7`, `T`, `X`, `M`, `?`), 6-Axis SVG Hex Radar, and **Canvas PNG Passport Card Exporter**.

## Preview Locally
- **Zero-setup option:** Open `index.html` directly in any modern browser.
- **Local server option:** Run `npx serve .` or `python -m http.server 8080` and visit `http://localhost:8080`.
