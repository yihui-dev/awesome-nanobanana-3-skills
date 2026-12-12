---
name: bs-nb3-sprite-playable-game
description: "Turn a single hero concept or artwork into a complete playable 2D HTML5 side-scrolling platformer using Nano Banana 3 native 4-channel RGBA sprite sheets, transparent prop sheets, and multi-plane parallax background layers. Automatically cleans alpha<16 edges, slices animation frames, and packages a 60fps playable game with controls, collectibles, obstacles, and score HUD."
---

# Nano Banana 3 Sprite-to-Playable 2D Game

Build a playable 60fps 2D HTML5 side-scrolling platformer from a single character/world prompt or reference image using **Nano Banana 3** native 4-channel transparent sprite sheets and decomposed parallax layers.

## Generation provider and Skillry credits (ask first)

Before generating or editing any new paid media, present these options upfront and confirm the user's choice:

1. **Skillry Credits (Default)**: Use Skillry (`--provider skillry`, default when omitted) via Skillry MCP tools (preferred when available), a logged-in `skillry` CLI session, or `SKILLRY_API_KEY`.
2. **Codex Built-in Image Generation (Recommended in Codex, optional initial still only)**: When running inside a Codex client (`CODEX_THREAD_ID`, `CODEX_SESSION_ID`, or native `image_gen` tool detected) and the user needs a fresh base still before Nano Banana 3 asset engineering, use Codex's built-in `image_gen` tool for that base still only. Native RGBA transparency, layer decomposition, PBR map extraction, and pixel-locked edits require Nano Banana 3 via Skillry Credits or `FAL_KEY`.
3. **Custom Provider API Key (Optional)**: Run Nano Banana 3 directly through FAL using `--provider fal` with the user's own `FAL_KEY` (or supply pre-prepared local assets for zero generation credits).

### Skillry execution, quoting, and budget approval

When the user chooses **Skillry Credits**:

1. **Preflight first (read-only, no charge)**: Call `prepare_skill_execution` with `bs-nb3-sprite-playable-game` and required capabilities `["images", "models"]`. Always show its `userMessage` and available credit balance in the user's language. If the connection, permissions, membership, or balance is not ready, preserve the brief and stop with the returned recovery link/action. Never ask the user to paste an API key into chat, and never treat a missing shell `SKILLRY_API_KEY` as proof that the MCP connector lacks credentials.
2. **Verify live model specs and quote before spending**:
   - **With Skillry MCP (preferred)**: Call `list_media_models` to confirm live support for `nano-banana-3` (supports 2K/1K transparent RGBA PNG sprite sheets and 4-layer backdrop decomposition (ask before switching layer-decomposition to --provider fal if not yet listed on Skillry MCP)) without silent downgrades. Upload local source images via `upload_image_reference` to obtain `reference_id`, then call `quote_media` (free, no charge) for each planned paid step.
   - **Without MCP (script / CLI fallback)**: Run `node scripts/generate-game-assets.mjs --theme "clockwork fox explorer" --out ./work --quote-only` to retrieve the live quote before any paid submission.
3. **Present exact spec and cost, then obtain explicit confirmation in chat**:
   - If the quote returns `price_kind: "usage_cap"` (or `display.kind === "usage_cap"`), state the ceiling as **"up to X credits"** (or the equivalent in the user's language, explaining that the approved ceiling can be charged if supplier billing evidence is unavailable).
   - Otherwise state **"estimated X credits"** (or the equivalent in the user's language).
   - For multi-step jobs, list every step and the combined total ceiling. **Ask the user to confirm the plan and total credit budget directly in chat first; never call `start_skill_run` or submit paid work before receiving explicit confirmation in chat.**
4. **Create one shared budgeted run (`runId`) immediately after chat confirmation**: Generate and save one UUID `runId` for the task, then call `start_skill_run` with `runId`, a short descriptive `name`, `skillSlug: "bs-nb3-sprite-playable-game"`, `plan`, and exact `budgetPoints` equal to the confirmed quote total (up to 7 decimal places; do not inflate or guess).
   - Without MCP, run `skillry run start --name "<task>" --skill bs-nb3-sprite-playable-game --budget-points <confirmed-total> --run-id <uuid>` and pass `--run-id <uuid>` to the bundled script.
   - `start_skill_run` returns `status: "approved"` immediately (no browser confirmation link is required).
   - Never call `increase_skill_budget` automatically; changing specs or adding steps requires a fresh quote and new explicit chat confirmation first.
5. **Submit once per step, poll, download, and report actual charges**:
   - Persist a distinct UUID `requestId` alongside each step's prompt/spec and output path before submission.
   - Refresh `quote_media` with the approved `runId` and `stepLabel`, then call `generate_media` once with the unchanged input, saved `requestId`, `quoteToken`, and `approvedPoints`.
   - Poll `media_status` respecting `check_after_seconds`, download via `download_media` to an absolute path, and visually inspect resolution, alignment, and alpha transparency.
   - **Never auto-retry paid requests**: on timeout or disconnect, query the original `requestId` only. Never create a replacement `requestId` or silently switch providers.
   - In the final delivery report, include output file paths and confirmed charges plus `settlement_basis` from `skill_run_status`.

## Workflow Steps

### Step 1 — Generate RGBA Sprite Sheets & Parallax Backdrop
Run `node scripts/generate-game-assets.mjs --theme "<hero and world>" --out <workdir>`:
- Calls Nano Banana 3 (`background: "transparent"`, `output_format: "png"`, `thinking_level: "high"`) to generate:
  1. `hero_sheet.png` — 1×4 horizontal run-cycle sprite sheet (consistent scale and ground baseline, zero grid lines or text)
  2. `props_sheet.png` — 1×3 isolated transparent collectible/hazard props (coin, crystal, patrolling drone)
- Calls Nano Banana 3 + layer decomposition (`num_layers: 4`, `background: "auto"`) for multi-plane side-scrolling sky/far/mid/foreground layers.

### Step 2 — Scrub Alpha, Slice Frames & Compile HTML5 Game
Run `node scripts/build-game.mjs --work <workdir> --out <workdir>/index.html`:
- Clamps `alpha < 16 → 0` on all sprite sheets, extracts individual tight-cropped frames normalized to a common baseline, and saves reusable PNGs to `assets/`.
- Compiles a single-file 60fps HTML5 Canvas game featuring:
  - Smooth run/jump/double-jump physics, 4-plane parallax scrolling, floating coins & crystals, patrolling bronze drones, particle bursts, procedural Web Audio SFX, and high-score tracking
  - Auto-demo AI runner toggle + full keyboard (`Space`/`W`/`Up`) and mouse/touch playability + **Inspect Sprites** drawer

### Step 3 — Verify & Deliver
Playtest `index.html` across keyboard & click controls, verify zero console errors and clean frame alignment, and deliver `index.html` plus the sliced `assets/` folder.

See `references/sprite-slicing-guide.md` for baseline alignment and Godot/Phaser export tips.
