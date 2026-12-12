---
name: bs-layered-parallax-reel
description: "Turn any single illustration, poster, or photograph into an 8s, 12s, or 15s 1080p 2.5D parallax short video—plus every separated transparent PNG layer and clean background plate. Uses a clear two-step workflow: automatic layer decomposition first so you can inspect every isolated element, then customizable camera-driven 2.5D composition with depth drift, atmospheric particles, and optional sound design. Ideal for anime art, comic panels, covers, and visual storytelling without AI video morphing or character drift."
---

# Nano Banana 3 Layered 2.5D Parallax Reel

Turn **any existing image provided by the user** (local PNG/JPG/WebP file or image URL—anime art, comic panel, illustration, poster, book/album cover, or photograph) into a smooth 1080p 2.5D parallax short video (`8s`, `12s`, or `15s`) while delivering every separated transparent PNG element for reuse.

**Input priority**:
- **Primary path (default)**: Start directly from the user's own image (`--image <path-or-url>`). Never require regenerating the artwork when the user already supplied an image.
- **Optional path**: Only if the user has no image yet and explicitly asks to generate one first, create a still image with clear depth planes, show it for approval, and then run Step 1 decomposition on it.

This Skill strictly follows a **two-step workflow**:

1. **Step 1 — Automatic Element Decomposition**: Inspect the user's image, split it via Nano Banana 3 into 3 to 6 full-canvas aligned PNG layers (clean inpainted background plus transparent depth planes), generate a checkerboard contact sheet, and write an editable `composition-plan.json`. **Stop and present the separated elements to the user before rendering.**
2. **Step 2 — User-Guided 2.5D Assembly**: After the user reviews the decomposed elements and confirms duration (`8s`, `12s`, or `15s`), layer selection/order, depth preset, atmospheric particles, and optional audio, render the final 1080p MP4 locally and deliver both the video and every separated layer PNG.

## Generation provider and Skillry credits (ask first)

Before generating any new paid media (optional source artwork generation, Nano Banana 3 layer decomposition, or optional ambient audio), present these options upfront and confirm the user's choice:

1. **Skillry Credits (Default)**: Use Skillry (`--provider skillry`, default when omitted) via Skillry MCP tools (preferred when available), a logged-in `skillry` CLI session, or `SKILLRY_API_KEY`.
2. **Codex Built-in Image Generation (Recommended in Codex, optional source still image only)**: When running inside a Codex client (`CODEX_THREAD_ID`, `CODEX_SESSION_ID`, or native `image_gen` tool detected) and the user needs a new still image created before Step 1, use Codex's built-in `image_gen` tool for that still image step only. Layer decomposition and optional ambient SFX require Skillry Credits or `FAL_KEY`.
3. **Custom Provider API Key (Optional)**: Run Nano Banana 3 decomposition, optional source image generation, or optional ElevenLabs SFX directly through FAL using `--provider fal` with the user's own `FAL_KEY` (or supply pre-split layers and your own audio file with zero generation credits).

### Skillry execution, quoting, and budget approval

When the user chooses **Skillry Credits**:

1. **Preflight first (read-only, no charge)**: Call `prepare_skill_execution` with `bs-layered-parallax-reel` and required capabilities (`["images", "models"]` for decomposition/image steps; `["models"]` for optional audio SFX). Always show its `userMessage` and available credit balance in the user's language. If the connection, permissions, membership, or balance is not ready, preserve the brief and stop with the returned recovery link/action. Never ask the user to paste an API key into chat, and never treat a missing shell `SKILLRY_API_KEY` as proof that the MCP connector lacks credentials.
2. **Verify live model specs and quote before spending**:
   - **With Skillry MCP (preferred)**: Call `list_media_models` to confirm live support for Nano Banana 3 layer decomposition (`nano-banana-3-layer-decomposition`) and optional audio (`eleven-sfx-v3`, falling back to `eleven-sfx-v2` only if v3 is unavailable) without silent downgrades. If the live Skillry catalog does not yet expose the required layer-decomposition model, inform the user clearly and ask whether to switch to `--provider fal` (`FAL_KEY`) instead of silently substituting a non-layered model. Upload local source images with `upload_image_reference` to obtain `reference_id`, then call `quote_media` (free, no charge) for each planned paid step.
   - **Without MCP (script / CLI fallback)**: Run `node scripts/decompose.mjs --image <path> --out <workdir> --quote-only` to retrieve the live quote before any paid submission.
3. **Present exact spec and cost, then obtain explicit confirmation in chat**:
   - If the quote returns `price_kind: "usage_cap"` (or `display.kind === "usage_cap"`), state the ceiling as **"up to X credits"** (or the equivalent in the user's language, explaining that the approved ceiling can be charged if the supplier does not provide usable billing evidence).
   - Otherwise, state the price as **"estimated X credits"** (or the equivalent in the user's language).
   - For multi-step jobs, list each step and the combined total ceiling. **Ask the user to confirm the plan and total credit budget directly in chat first; never call `start_skill_run` or submit paid work before receiving explicit confirmation in chat.**
4. **Create one shared budgeted run (`runId`) immediately after chat confirmation**: Generate and save one UUID `runId` for the task, then call `start_skill_run` with `runId`, a short descriptive `name`, `skillSlug: "bs-layered-parallax-reel"`, `plan`, and exact `budgetPoints` equal to the confirmed quote total (up to 7 decimal places; do not inflate or guess).
   - Without MCP, register the same budget using `skillry run start --name "<task>" --skill bs-layered-parallax-reel --budget-points <confirmed-total> --run-id <uuid>` with the same credential and API base, then pass `--run-id <uuid>` (or set `SKILLRY_RUN_ID`) to `scripts/decompose.mjs`.
   - `start_skill_run` returns `status: "approved"` immediately (no browser confirmation link is required).
   - Never call `increase_skill_budget` automatically; adding items, changing specs, or raising the ceiling requires a fresh quote and new explicit confirmation in chat first (then call `increase_skill_budget` with the same `runId` and an idempotent `approvalId`).
5. **Submit once per step, poll, download, and report actual charges**:
   - Before each paid step, persist a distinct UUID `requestId` alongside the prompt/spec and target output path.
   - Refresh `quote_media` with the approved `runId` and `stepLabel`, then call `generate_media` once with the unchanged input, saved `requestId`, `quoteToken`, and `approvedPoints` equal to the quote. (In script mode, pass `--run-id <runId>` and `--step <label>`.)
   - Poll `media_status` respecting `check_after_seconds`, download with `download_media` to a new absolute path, and inspect the actual format, dimensions, and visual quality.
   - **Never auto-retry paid requests**: on timeout, disconnect, or uncertain status, query the original `requestId` only. Never create a replacement `requestId` or silently switch providers.
   - In the final delivery report, include the output file paths and confirmed charges from `skill_run_status` (or job settlement). Surface `settlement_basis`, including any fallback to the approved ceiling.

## Requirements

- Node.js 20+ (no third-party npm packages required for `scripts/decompose.mjs` and `scripts/lib/skillry-media.mjs`).
- Python 3.9+ with `Pillow` and `numpy` (optional `scipy` for fine mask utilities).
- `ffmpeg` and `ffprobe` on `PATH`.

Read [references/composition-schema.md](references/composition-schema.md) for the `composition-plan.json` schema, camera presets, particle themes, and duration pacing profiles.

## Step 1: Automatic element decomposition

1. **Inspect the source image first**. If the user supplied a local image, inspect it visually to identify 4 distinct depth planes from back to front (for example: far sky/horizon, mid-far scenery, midground hero subject, immediate foreground framing). Match the source image's exact aspect ratio (`9:16`, `16:9`, `4:5`, `3:4`, `1:1`) to prevent spatial drift.
2. **Optional source generation**: If the user has no source image yet and asks to create one (such as Japanese anime, American comic, or editorial illustration), generate a single high-contrast 2K still designed with clear depth separation first and let the user view it before decomposing.
3. **Decompose into aligned PNG layers**:
   ```bash
   node <skill-dir>/scripts/decompose.mjs \
     --image /abs/path/to/source.png \
     --out /abs/path/to/project \
     --aspect-ratio 9:16 \
     --resolution 2K \
     --layers "Far background sky and ocean cleanly inpainted" \
     --layers "Mid-far cliffs and distant buildings" \
     --layers "Midground hero character and stage" \
     --layers "Immediate foreground framing branches or debris" \
     --provider skillry \
     --run-id <confirmed-run-uuid> \
     --step decompose-layers
   ```
   (Use `--provider fal` when the user selects their own `FAL_KEY`. Pass `--quote-only` first when checking Skillry pricing without MCP.)
4. **Normalize Z-order and inspect visually**: `decompose.mjs` automatically detects the opaque inpainted background plate (even when the upstream endpoint places it at the end of the array), writes cleanly ordered files into `<project>/layers/`:
   - `00-background.png` (clean inpainted background)
   - `01-layer.png`, `02-layer.png`, `03-layer.png` ... (transparent RGBA cutouts in back-to-front order)
   - `restacked.png` (stacked verification image with MAE metric vs source)
   - `contact-sheet.png` (checkerboard grid showing original, restacked, and every individual element)
   - `composition-plan.json` (editable Step 2 blueprint)
5. **Mandatory Step 1 handoff to the user**: Show `<project>/layers/contact-sheet.png` and list every extracted PNG path. Ask the user to confirm Step 2 assembly choices before rendering:
   - **Duration**: `8` seconds (punchy social hook), `12` seconds (balanced cinematic, default), or `15` seconds (extended showcase, ideal with 3D exploded intro).
   - **Layer assembly**: confirm whether to keep all layers, toggle any layer off, swap/edit an element externally, or reorder depth.
   - **Camera preset**: `dolly-orbit` (default), `push-pan`, `dramatic-tilt`, or `explode-to-parallax` (brief 3D exploded card reveal followed by smooth 2.5D fly-in).
   - **Particles & audio**: particle atmosphere (`auto`, `sakura`, `embers`, `rain-sparks`, `dust`, `none`) and optional ambient audio (`none`, Skillry/FAL ElevenLabs SFX `eleven-sfx-v3`, or local audio file).

## Step 2: User-guided 2.5D parallax assembly

1. **Apply user adjustments** in `<project>/layers/composition-plan.json` (layer `enabled`, `zDepth`, `blur`, `sway`, `duration`, `cameraPreset`, `particles`, `audioPath`, `introReveal`, `titlePill`).
2. **Render the 1080p MP4**:
   ```bash
   python3 <skill-dir>/scripts/compose.py \
     --plan /abs/path/to/project/layers/composition-plan.json \
     --out /abs/path/to/project/reel.mp4 \
     --duration 12 \
     --preset dolly-orbit \
     --particles sakura \
     --fps 60 \
     --qa-out /abs/path/to/project/qa-storyboard.png
   ```
   - Optional `--audio /abs/path/to/ambient.mp3` mixes stereo audio with clean fade-in/fade-out and loudness limiting.
   - Optional `--intro-reveal` (or preset `explode-to-parallax`) opens with a crisp 3D glass-stack split reveal of the separated layers before locking into the 2.5D camera glide.
   - Optional `--no-hud` renders a clean borderless, text-free video frame with zero overlay badges.
3. **Visual QA before delivery**: Inspect `<project>/qa-storyboard.png` with your image viewer. Verify zero black border leaks, clean layer registration, natural depth parallax across frames, and zero overlap with any optional title pill. Re-render immediately if any depth offset exposes an edge.

## Deliverables

Always return both outputs to the user:

1. **Final 2.5D Parallax Video**: `<project>/reel.mp4` (`8s`, `12s`, or `15s`, 1080p H.264 + optional AAC audio).
2. **Separated Element Pack**: Every isolated layer PNG in `<project>/layers/` (`00-background.png`, `01-*.png`, ...), plus `<project>/layers/contact-sheet.png` and `<project>/layers/composition-plan.json` so the user can re-edit, swap assets, or re-render anytime with zero extra API credits.
