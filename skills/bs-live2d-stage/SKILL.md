---
name: bs-live2d-stage
description: Turn any anime portrait, mascot artwork, or original character idea into an interactive 2.5D Live2D stage and a drop-in website mascot with real-time gaze tracking, hair physics, expressions, and audio lip-sync. Uses Nano Banana 3 native transparent layer decomposition so your character moves smoothly offline with zero studio rigging software required. Ideal for VTuber prototypes, interactive creator portfolios, and lively brand companions that drop straight into any site.
---

# Interactive 2.5D Live2D Character Stage & Website Mascot

Convert a single anime, chibi, or mascot character illustration (or a fresh concept brief) into two self-contained, zero-server deliverables powered by **Nano Banana 3** native transparent layer decomposition and a clean-room WebGL2 2.5D puppet engine:

1. **Interactive Live2D Stage (`<character>-live2d-stage.html`)** — Double-click directly via `file://` with real-time cursor gaze tracking, spherical 2.5D skull parallax, angular pendulum hair/ribbon/skirt physics, hardware stencil eyes and AIUEO mouth, offline MP3/WAV and microphone lip-sync, 6-act choreographed showcase reel, live in-canvas pivot calibration with `rig.json` export, transparent PNG snapshots, WebM clip recording, and OBS chroma/alpha broadcast modes.
2. **Drop-In Website Mascot (`<character>-widget.js` + `<character>-widget-demo.html`)** — A 1-line Shadow-DOM corner mascot (`<script src="./<character>-widget.js" data-side="right" data-width="270"></script>`) with zero CSS collisions, transparent pointer pass-through, full-page cursor tracking, speech bubbles with simulated AIUEO lip-sync, collapsible corner portrait badge, and a `window.Live2DMascot` event API.

---

## Generation provider and Skillry credits (ask first)

Before generating any new paid media, present these options upfront and confirm the user's choice:

1. **Skillry Credits (Default)**: Use Skillry (`--provider skillry`, default when omitted) via Skillry MCP tools (preferred when available), a logged-in `skillry` CLI session, or `SKILLRY_API_KEY`. Covers both the optional master character portrait and all 7 native-transparent Nano Banana 3 decomposition passes.
2. **Codex Built-in Image Generation (Optional, initial master portrait only)**: When running inside a Codex client (`CODEX_THREAD_ID`, `CODEX_SESSION_ID`, or native `image_gen` tool detected), you may draft the initial master character portrait using `image_gen`, then run the 7 native-transparent decomposition passes via Skillry Credits or `FAL_KEY` (true 4-channel RGBA decomposition requires Nano Banana 3 `background: "transparent"`).
3. **Custom Provider API Key or Pre-Split Layers (Optional)**: Generate directly through FAL using `--provider fal` with the user's own `FAL_KEY`, or supply pre-split transparent PNG layers (`0` generation credits) and jump directly to Phase 3 rigging and bundling.

### Skillry execution, quoting, and budget approval

When the user chooses **Skillry Credits**:

1. **Preflight first (read-only, no charge)**: Call `prepare_skill_execution` with `bs-live2d-stage` and required capabilities `["images", "models"]`. Always show its `userMessage` and available credit balance in the user's language. If the connection, permissions, membership, or balance is not ready, preserve the brief and stop with the returned recovery link or action. Never ask the user to paste an API key into chat, and never treat a missing shell `SKILLRY_API_KEY` as proof that the MCP connector lacks credentials.
2. **Verify live model specs and quote before spending**:
   - **With Skillry MCP (preferred)**: Call `list_media_models` to confirm `nano-banana-3` supports `background: "transparent"`, `output_format: "png"`, `resolutions: ["1K", "2K"]`, and `reference_ids`. Upload the master portrait via `upload_image_reference` to obtain a `reference_id`. Then call `quote_media` (free, no charge) for each planned step (1 optional 2K master portrait + 7 1K transparent decomposition passes).
   - **Without MCP (script / CLI fallback)**: Run `node scripts/generate-layers.mjs --quote-only --out <workDir> [--master <master.png> | --concept "<brief>"]` to retrieve the live server quote before any paid submission.
3. **Present exact spec and cost, then obtain explicit confirmation in chat**:
   - If the quote returns `price_kind: "usage_cap"` (or `display.kind === "usage_cap"`), state the ceiling as **"up to X credits"** (or the equivalent in the user's language, explaining that the approved ceiling can be charged if the supplier does not return usable billing evidence).
   - Otherwise, state the price as **"estimated X credits"** (or the equivalent in the user's language).
   - List each planned image pass and the combined total budget ceiling. **Ask the user to confirm the plan and total credit budget directly in chat first; never call `start_skill_run` or submit paid work before receiving explicit confirmation in chat.**
4. **Create one shared budgeted run (`runId`) immediately after chat confirmation**: Generate and save one UUID `runId` for the task, then call `start_skill_run` with `runId`, a short descriptive `name`, `skillSlug: "bs-live2d-stage"`, `plan`, and exact `budgetPoints` equal to the confirmed quote total (up to 7 decimal places; do not inflate or guess).
   - Without MCP, register the same budget using `skillry run start --name "<task>" --skill bs-live2d-stage --budget-points <confirmed-total> --run-id <uuid>` with the same credential and API base, then pass `--run-id <uuid>` (or `SKILLRY_RUN_ID`) to `scripts/generate-layers.mjs`.
   - `start_skill_run` returns `status: "approved"` immediately (no browser confirmation link is required).
   - Never call `increase_skill_budget` automatically; adding extra passes, regenerating parts, or raising the ceiling requires a fresh quote and new explicit confirmation in chat first (then call `increase_skill_budget` with the same `runId` and an idempotent `approvalId`).
5. **Submit once per step, poll, download, and report actual charges**:
   - Before each paid pass, persist a distinct UUID `requestId` alongside the prompt, resolution, and target output path.
   - Refresh `quote_media` with the approved `runId` and `stepLabel`, then call `generate_media` once with the unchanged input, saved `requestId`, `quoteToken`, and exact unrounded `approvedPoints` from the quote.
   - Poll `media_status` respecting `check_after_seconds`, download with `download_media` to a new absolute path, and inspect the actual format, alpha channel, and alignment.
   - **Never auto-retry paid requests**: on timeout, disconnect, or uncertain status, query the original `requestId` only. Never create a replacement `requestId` or silently switch providers.
   - In the final delivery report, include all output file paths and confirmed charges from `skill_run_status` (or job settlement), surfacing `settlement_basis`.

---

## Framework adaptation

Standalone single-file outputs (`<character>-live2d-stage.html` plus `<character>-widget.js` and `<character>-widget-demo.html`) are the default deliverables when the user wants portable files they can double-click locally or drop onto any static host.

When working inside an existing web repository:

1. Inspect the project first (`package.json`, framework config, and component/public directories) to detect React/Next, Vue/Nuxt, Svelte, Astro, or static HTML. If no project context is present, ask one concise question only if integration style is ambiguous.
2. Keep the compiled `<character>-widget.js` asset (or modular WebGL2 puppet canvas) intact while adapting integration to the host stack: e.g., place the bundle in the project's static assets folder and provide an idiomatic React/Vue/Astro client mount component that initializes `window.Live2DMascot`, wires theme/locale tokens to the host app, and calls `Live2DMascot.destroy()` on unmount.
3. Preserve the exact visual grammar, glassmorphic chrome, Lucide SVG icon set, accessible tooltips, and zero-external-CDN contract across every target stack.

---

## Set the icons

Every control in both the stage chrome and website mascot uses crisp inline **Lucide SVG** icons (`24x24` viewBox, `stroke="currentColor"`, `stroke-width="1.8"`, `stroke-linecap="round"`, `stroke-linejoin="round"`). Follow `references/icon-library.md` for all standard icon paths (Theme sun, Snapshot camera, OBS monitor, Controls sliders, Code mascot `</>`, Eye/Eye-off layer visibility, Sparkles expression cycle, Message bubble, Collapse minus). Never use emoji or Unicode dingbats as UI icons or decorative glyphs.

---

## End-to-end production workflow

### Phase 1: Brief & Master Portrait Approval

1. Confirm whether the user supplied a character portrait or wants a brand-new original character generated first.
2. If generating a new character, enforce a front-facing symmetrical anime/chibi portrait (`3:4` vertical, 2K, `background: "transparent"`, `output_format: "png"`, slight A-pose arms cleared from torso, clean open eyes, relaxed closed smile, full head-to-thigh framing with generous top margin for hair/ahoge).
3. **Master-first checkpoint**: Always inspect and show the master character portrait to the user and confirm they like the character design BEFORE spending credits on the 7 decomposition passes.

### Phase 2: 7-Pass Native Transparent Layer Decomposition

Read `references/nb3-layer-prompts.md` for the exact prompts. Upload the approved master portrait as the locked reference (`reference_id`) and run 7 native-transparent (`background: "transparent"`, `output_format: "png"`, `aspect_ratio: "3:4"`, `resolution: "1K"`) passes (either via Skillry MCP tools or `scripts/generate-layers.mjs`):

1. `01_base_body` — Clean neck, torso, collar/shirt, and arms (head removed cleanly at upper neck cylinder so head turns never expose gaps).
2. `02_garment_accessories` — Outer vest/jacket, pleated skirt, ribbons, ties, badges, and hanging props.
3. `03_face_clean` — Clean symmetrical earless/featureless head skin + separate ears on the same aligned coordinate grid.
4. `04_back_side_hair` — Back hair volume behind neck + left/right face-framing side hair locks.
5. `05_front_bangs_top` — Front bangs, head accessories (hairclips/ribbons/ears), and top ahoge strand.
6. `06_eyes_kit` — Sclera, irises, glints, sparkle eye FX, upper/lower eyelashes, eyelid creases, closed happy-eye curves, and eyebrows.
7. `07_mouth_kit` — Closed smile line, open mouth rim, mouth interior cavity, tongue, teeth, and rounded O/U pout shape.

### Phase 3: Clean, Pixel-Lock, Split & Rig Assembly

Use `scripts/rig-toolkit.mjs` (zero external npm dependencies, pure Node PNG codec in `scripts/lib/png-codec.mjs`) and read `references/rig-schema.md`:

1. Inspect and align every pass onto the canonical canvas (`clean-align` cleans alpha<16 fringe, strips residual borders if any, and verifies `dx/dy` registration against the master portrait).
2. Split non-touching parts cleanly using **connected-component extraction** (`components`) and left/right midline splits (`split-lr`) — never slice diagonal A-pose arms or flared skirts with naive rectangular crops that grab neighboring pixels.
3. Author `rig.json` following `bs-live2d-stage.v1` semantic roles (`torso_neck`, `arm_left/right`, `garment_skirt`, `garment_outer`, `dangling_prop`, `ear_left/right` with negative reverse parallax, `face_skin`, `nose`, `eye_sclera_*`, `eye_iris_*`, `eye_glint_*`, `eye_fx_*`, `eye_lash_*`, `eye_closed_*`, `mouth_interior`, `mouth_tongue`, `mouth_teeth`, `mouth_*`, `brow_*` with `overBangAlpha`, `side_hair_*`, `front_bangs` with `castShadowOn: "face_skin"`, `head_accessory_*`, `ahoge`).
4. Validate `rig.json` and preview a static composite check:
   ```bash
   node scripts/rig-toolkit.mjs validate --rig rig.json --parts-dir parts
   node scripts/rig-toolkit.mjs composite --rig rig.json --parts-dir parts --out qa/composite.png
   ```

### Phase 4: Compile Standalone Stage & Embeddable Website Mascot

1. Build the 1-line embeddable Shadow-DOM mascot and host demo page first (so `bundle-html.mjs` can auto-link it):
   ```bash
   node scripts/bundle-widget.mjs \
     --rig rig.json \
     --parts-dir parts \
     --out <character>-widget.js \
     --demo <character>-widget-demo.html
   ```
2. Build the double-clickable single-file WebGL2 stage HTML:
   ```bash
   node scripts/bundle-html.mjs \
     --rig rig.json \
     --parts-dir parts \
     --out <character>-live2d-stage.html
   ```
3. Localization tip: if the user requests a localized stage UI (for example Chinese or Japanese), inject localized labels through `rig.json` (`character.name`, `expressions[].label`, `uiLabels`, `showcaseActs`) and `data-greet` / `data-lines` attributes on the mascot embed tag.

### Phase 5: Headless WebGL2 Visual QA

Run the bundled visual QA harness on the compiled standalone HTML via `file://` and inspect every captured PNG before delivery:

```bash
node scripts/qa-stage.mjs \
  --html <character>-live2d-stage.html \
  --out-dir qa/webgl
```

Verify every item in `references/studio-features.md`:
- `ready === true`, `consoleErrors.length === 0`, `pageErrors.length === 0`, zero external network requests.
- Dark and Daylight themes show crisp edges with zero matte halos.
- Extreme head turn (`headYaw: 23, headPitch: 10, headRoll: 9`) preserves seamless neck attachment, attached ears, centered eye tracking inside the face oval, and natural angular pendulum hair/ahoge rotation without stretching.
- Mobile (`390x844`) layout has clean spacing with zero overlapping chrome.
