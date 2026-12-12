# Broadcast Stage & Website Mascot Features + QA Checklist

## Built-in Studio Capabilities (`references/templates/stage-shell.html`)

1. **Zero-Server Double-Click (`file://`)**: All runtime code, styling, WebGL2 shaders, `rig.json`, and base64 RGBA textures live inside one portable standalone file (~1.5 MB typical, zero external URLs).
2. **Minimalist Zen Chrome with Instant Styled Tooltips**:
   - **Top-Left**: Character name and subtle live status indicator.
   - **Top-Right**: 4 minimal monochrome Lucide SVG icon buttons with instant custom tooltips — **Theme** (Dark / Daylight Atelier), **Transparent PNG Snapshot**, **OBS Backdrop Cycle** (Studio Spotlight -> Chroma Green `#00ff00` -> Alpha Checkerboard), and **Studio Controls Drawer**.
   - **Bottom-Center**: Slim floating capsule with 3 core modes (**Follow / Stage / Voice**) plus 6 expression pills (keyboard `1-6` also switches expressions).
   - **Bottom-Right**: Floating `</>` **Mascot** code-icon button opening the companion website embed demo (or an in-stage 1-line embed snippet card when running standalone inside a sandboxed iframe).
   - **Collapsible Right Drawer**: Houses quick utilities (**REC WebM**, **Mesh Wireframe**, **Clean Stage `H`**, **Idle Mood**, **Center View**) plus 4 tabs: **Voice** (offline MP3/WAV drag-and-drop & mic AIUEO lip-sync), **Rig** (parameter sliders), **Layers** (visibility & role inspector), and **Pivot** (live in-canvas crosshair drag + `rig.json` export).
3. **6-Act Choreographed Showcase Reel (`Stage`)**: Cycles through 2.5D head turn & hair physics, playful wink & ahoge bounce, AIUEO vowel speech cycle, electric starlight charge FX, shy blush & cheek puff, and blissful happy smile with floating hearts.
4. **Spherical 2.5D Parallax & True Angular Pendulum Physics**: Keeps the skull centered while eyes, mouth, and nose shift naturally inside the face oval, ears stay attached with subtle reverse depth tuck, and hair, ahoge, ribbons, and skirt rotate cleanly around root pivots with zero stretching.

## 1-Line Embeddable Website Mascot (`references/templates/widget-shell.js` + `scripts/bundle-widget.mjs`)

- **Shadow DOM Isolated**: Zero CSS collisions with any host website.
- **1-Line Drop-In**: `<script src="./<character>-widget.js" data-side="right" data-width="270"></script>`
- **Built-in Website Ergonomics**: Transparent pointer pass-through, full-page cursor gaze tracking, speech bubble with automatic simulated AIUEO lip-sync, head-pat hearts and cheek-poke reactions, collapsible corner portrait badge (persists state in `localStorage`), automatic pause when tab hidden, and `window.Live2DMascot` API (`say`, `setExpression`, `collapse`, `expand`, `destroy`).

## Automated Visual QA Protocol

Run `node scripts/qa-stage.mjs --html <character>-live2d-stage.html --out-dir qa/webgl` and visually inspect every captured PNG:

1. `ready === true`, `consoleErrors.length === 0`, `pageErrors.length === 0`.
2. **Desktop `1440x900`**:
   - Dark Broadcast Stage and Daylight Atelier (verify zero edge halos, clean 4-icon top-right with crisp hover tooltips, bottom-right `</>` button).
   - Extreme turn (`headYaw: 23, headPitch: 10, headRoll: 9, bodyRoll: 6`) — verify seamless neck join, ears attached, eyes centered comfortably inside face oval, zero ahoge stretching or hair clipping into eyes.
   - Expressions (`spark`, `pout + blush`, `wink + wireframe + pivot drawer`).
3. **Mobile `390x844` @ 2x**: Verify clean top-bar spacing, compact bottom-right `</>` icon, full-body framing, and zero overlapping controls.
4. **Widget Demo**: Verify `<character>-widget-demo.html` loads cleanly via `file://` with zero console errors, responsive cursor gaze, speech bubble lip-sync, and crisp corner portrait collapse badge.
