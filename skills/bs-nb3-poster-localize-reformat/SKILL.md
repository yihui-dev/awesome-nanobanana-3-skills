---
name: bs-nb3-poster-localize-reformat
description: "Decompose any campaign poster, flyer, or ad creative into editable transparent layers with Nano Banana 3, localize all headlines and prices into Japanese, Traditional Chinese, English, or Spanish while preserving neon, chalk, and gold-foil textures, and reformat cleanly into 3:4, 16:9, 9:16, and 1:1 deliverables."
---

# Nano Banana 3 Layered Poster Localizer & Resizer

Transform any single campaign poster or ad creative into separated transparent PNG layers, localized regional variants (with automatic currency/venue adaptation and exact material-faithful text rendering), and multi-ratio campaign formats via **Nano Banana 3**.

**Input priority**:
- Always start directly from the user's supplied poster/creative (`--image <path-or-url>`). Only generate an original campaign poster first if the user asks for one from scratch.

## Generation provider and Skillry credits (ask first)

Before generating or editing any new paid media, present these options upfront and confirm the user's choice:

1. **Skillry Credits (Default)**: Use Skillry (`--provider skillry`, default when omitted) via Skillry MCP tools (preferred when available), a logged-in `skillry` CLI session, or `SKILLRY_API_KEY`.
2. **Codex Built-in Image Generation (Recommended in Codex, optional initial still only)**: When running inside a Codex client (`CODEX_THREAD_ID`, `CODEX_SESSION_ID`, or native `image_gen` tool detected) and the user needs a fresh base still before Nano Banana 3 asset engineering, use Codex's built-in `image_gen` tool for that base still only. Native RGBA transparency, layer decomposition, PBR map extraction, and pixel-locked edits require Nano Banana 3 via Skillry Credits or `FAL_KEY`.
3. **Custom Provider API Key (Optional)**: Run Nano Banana 3 directly through FAL using `--provider fal` with the user's own `FAL_KEY` (or supply pre-prepared local assets for zero generation credits).

### Skillry execution, quoting, and budget approval

When the user chooses **Skillry Credits**:

1. **Preflight first (read-only, no charge)**: Call `prepare_skill_execution` with `bs-nb3-poster-localize-reformat` and required capabilities `["images", "models"]`. Always show its `userMessage` and available credit balance in the user's language. If the connection, permissions, membership, or balance is not ready, preserve the brief and stop with the returned recovery link/action. Never ask the user to paste an API key into chat, and never treat a missing shell `SKILLRY_API_KEY` as proof that the MCP connector lacks credentials.
2. **Verify live model specs and quote before spending**:
   - **With Skillry MCP (preferred)**: Call `list_media_models` to confirm live support for `nano-banana-3` (supports 2K/4K material-faithful CJK/Latin localized edits, aspect-ratio reflow (3:4, 16:9, 9:16, 1:1), and layer decomposition (ask before switching layer-decomposition to --provider fal if not yet listed on Skillry MCP)) without silent downgrades. Upload local source images via `upload_image_reference` to obtain `reference_id`, then call `quote_media` (free, no charge) for each planned paid step.
   - **Without MCP (script / CLI fallback)**: Run `node scripts/localize-poster.mjs --image ./poster.png --locales ja,zh-TW --ratios 16:9,9:16 --out ./work --quote-only` to retrieve the live quote before any paid submission.
3. **Present exact spec and cost, then obtain explicit confirmation in chat**:
   - If the quote returns `price_kind: "usage_cap"` (or `display.kind === "usage_cap"`), state the ceiling as **"up to X credits"** (or the equivalent in the user's language, explaining that the approved ceiling can be charged if supplier billing evidence is unavailable).
   - Otherwise state **"estimated X credits"** (or the equivalent in the user's language).
   - For multi-step jobs, list every step and the combined total ceiling. **Ask the user to confirm the plan and total credit budget directly in chat first; never call `start_skill_run` or submit paid work before receiving explicit confirmation in chat.**
4. **Create one shared budgeted run (`runId`) immediately after chat confirmation**: Generate and save one UUID `runId` for the task, then call `start_skill_run` with `runId`, a short descriptive `name`, `skillSlug: "bs-nb3-poster-localize-reformat"`, `plan`, and exact `budgetPoints` equal to the confirmed quote total (up to 7 decimal places; do not inflate or guess).
   - Without MCP, run `skillry run start --name "<task>" --skill bs-nb3-poster-localize-reformat --budget-points <confirmed-total> --run-id <uuid>` and pass `--run-id <uuid>` to the bundled script.
   - `start_skill_run` returns `status: "approved"` immediately (no browser confirmation link is required).
   - Never call `increase_skill_budget` automatically; changing specs or adding steps requires a fresh quote and new explicit chat confirmation first.
5. **Submit once per step, poll, download, and report actual charges**:
   - Persist a distinct UUID `requestId` alongside each step's prompt/spec and output path before submission.
   - Refresh `quote_media` with the approved `runId` and `stepLabel`, then call `generate_media` once with the unchanged input, saved `requestId`, `quoteToken`, and `approvedPoints`.
   - Poll `media_status` respecting `check_after_seconds`, download via `download_media` to an absolute path, and visually inspect resolution, alignment, and alpha transparency.
   - **Never auto-retry paid requests**: on timeout or disconnect, query the original `requestId` only. Never create a replacement `requestId` or silently switch providers.
   - In the final delivery report, include output file paths and confirmed charges plus `settlement_basis` from `skill_run_status`.

## Workflow Steps

### Step 1 — Decompose Source Poster Into Editable Layers
Run `node scripts/localize-poster.mjs --step decompose --image <path> --out <workdir>`:
- Calls Nano Banana 3 layer decomposition (`num_layers: 4`, `2K`, `background: "auto"`, `thinking_level: "high"`) to output clean separated background plate, hero product/subject, typography, and badge layers.

### Step 2 — Localize Copy With Preserved Material Physics
Run `node scripts/localize-poster.mjs --step localize --image <path> --locales ja,zh-TW --out <workdir>`:
- Translates every headline, subtitle, venue, and price into idiomatic regional copy (e.g., Taiwan Traditional Chinese vocabulary, natural Japanese katakana/kanji, local currency conversion).
- Locks the hero subject, lighting, background wood/stone, and typography material (neon glow, chalk strokes, metallic foil) pixel-for-pixel via Nano Banana 3 `edit` at `2K` + `thinking_level: "high"`.

### Step 3 — Reflow Across Campaign Aspect Ratios
Run `node scripts/localize-poster.mjs --step reformat --image <path> --ratios 16:9,9:16,1:1 --out <workdir>`:
- Spatially rearranges the hero subject and typography to fit widescreen 16:9 banners, vertical 9:16 Stories, and 1:1 square ads without stretching or clipping text.

### Step 4 — Visual QA & Delivery
Inspect every CJK/Latin character at 100% zoom for spelling accuracy and deliver the full `localized/`, `reformatted/`, and `layers/` folders.

See `references/localization-playbook.md` for currency rules and CJK legibility guidelines.
