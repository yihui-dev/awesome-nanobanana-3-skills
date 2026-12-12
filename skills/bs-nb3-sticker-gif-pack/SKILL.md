---
name: bs-nb3-sticker-gif-pack
description: "Turn one character portrait, mascot, or pet photo into a ready-to-upload transparent sticker set (8 consistent expressions for LINE, Telegram, and Discord) plus a looping 8-frame transparent animated GIF (240px WeChat & 512px chat specs)—powered by Nano Banana 3 face-locked native RGBA editing and automated alpha<16 edge slicing."
---

# Nano Banana 3 Character Sticker & Animated GIF Pack

Create a complete chat-ready **8-expression transparent sticker pack** and **8-frame transparent animated GIF** from a single character or pet photo using **Nano Banana 3** native RGBA sheets.

**Input priority**:
- Start from the user's supplied character, mascot, or pet image (`--image <path-or-url>`). Only generate a brand-new original mascot if the user has no image yet.

## Generation provider and Skillry credits (ask first)

Before generating or editing any new paid media, present these options upfront and confirm the user's choice:

1. **Skillry Credits (Default)**: Use Skillry (`--provider skillry`, default when omitted) via Skillry MCP tools (preferred when available), a logged-in `skillry` CLI session, or `SKILLRY_API_KEY`.
2. **Codex Built-in Image Generation (Recommended in Codex, optional initial still only)**: When running inside a Codex client (`CODEX_THREAD_ID`, `CODEX_SESSION_ID`, or native `image_gen` tool detected) and the user needs a fresh base still before Nano Banana 3 asset engineering, use Codex's built-in `image_gen` tool for that base still only. Native RGBA transparency, layer decomposition, PBR map extraction, and pixel-locked edits require Nano Banana 3 via Skillry Credits or `FAL_KEY`.
3. **Custom Provider API Key (Optional)**: Run Nano Banana 3 directly through FAL using `--provider fal` with the user's own `FAL_KEY` (or supply pre-prepared local assets for zero generation credits).

### Skillry execution, quoting, and budget approval

When the user chooses **Skillry Credits**:

1. **Preflight first (read-only, no charge)**: Call `prepare_skill_execution` with `bs-nb3-sticker-gif-pack` and required capabilities `["images", "models"]`. Always show its `userMessage` and available credit balance in the user's language. If the connection, permissions, membership, or balance is not ready, preserve the brief and stop with the returned recovery link/action. Never ask the user to paste an API key into chat, and never treat a missing shell `SKILLRY_API_KEY` as proof that the MCP connector lacks credentials.
2. **Verify live model specs and quote before spending**:
   - **With Skillry MCP (preferred)**: Call `list_media_models` to confirm live support for `nano-banana-3` (supports reference-locked 2K transparent RGBA PNG grids (background: "transparent", output_format: "png", thinking_level: "high")) without silent downgrades. Upload local source images via `upload_image_reference` to obtain `reference_id`, then call `quote_media` (free, no charge) for each planned paid step.
   - **Without MCP (script / CLI fallback)**: Run `node scripts/build-sticker-pack.mjs --image ./mascot.png --out ./work --quote-only` to retrieve the live quote before any paid submission.
3. **Present exact spec and cost, then obtain explicit confirmation in chat**:
   - If the quote returns `price_kind: "usage_cap"` (or `display.kind === "usage_cap"`), state the ceiling as **"up to X credits"** (or the equivalent in the user's language, explaining that the approved ceiling can be charged if supplier billing evidence is unavailable).
   - Otherwise state **"estimated X credits"** (or the equivalent in the user's language).
   - For multi-step jobs, list every step and the combined total ceiling. **Ask the user to confirm the plan and total credit budget directly in chat first; never call `start_skill_run` or submit paid work before receiving explicit confirmation in chat.**
4. **Create one shared budgeted run (`runId`) immediately after chat confirmation**: Generate and save one UUID `runId` for the task, then call `start_skill_run` with `runId`, a short descriptive `name`, `skillSlug: "bs-nb3-sticker-gif-pack"`, `plan`, and exact `budgetPoints` equal to the confirmed quote total (up to 7 decimal places; do not inflate or guess).
   - Without MCP, run `skillry run start --name "<task>" --skill bs-nb3-sticker-gif-pack --budget-points <confirmed-total> --run-id <uuid>` and pass `--run-id <uuid>` to the bundled script.
   - `start_skill_run` returns `status: "approved"` immediately (no browser confirmation link is required).
   - Never call `increase_skill_budget` automatically; changing specs or adding steps requires a fresh quote and new explicit chat confirmation first.
5. **Submit once per step, poll, download, and report actual charges**:
   - Persist a distinct UUID `requestId` alongside each step's prompt/spec and output path before submission.
   - Refresh `quote_media` with the approved `runId` and `stepLabel`, then call `generate_media` once with the unchanged input, saved `requestId`, `quoteToken`, and `approvedPoints`.
   - Poll `media_status` respecting `check_after_seconds`, download via `download_media` to an absolute path, and visually inspect resolution, alignment, and alpha transparency.
   - **Never auto-retry paid requests**: on timeout or disconnect, query the original `requestId` only. Never create a replacement `requestId` or silently switch providers.
   - In the final delivery report, include output file paths and confirmed charges plus `settlement_basis` from `skill_run_status`.

## Workflow Steps

### Step 1 — Generate Face-Locked Expression Grid & 8-Frame Animation Sheet
Run `node scripts/build-sticker-pack.mjs --step generate --image <path> --out <workdir>`:
- Calls Nano Banana 3 `edit` (`2K`, `16:9`, `background: "transparent"`, `output_format: "png"`, `thinking_level: "high"`) twice using the mascot reference:
  1. `sticker_sheet_4x2.png` — 8 distinct emotions evenly spaced in a 4×2 grid (zero grid lines, zero text)
  2. `bounce_frames_4x2.png` — 8 sequential frames of a seamless bouncing wave loop

### Step 2 — Scrub Alpha, Slice Individual Stickers & Compile Transparent GIFs
Run `python3 scripts/slice-and-animate.py --work <workdir>`:
- Cleans `alpha < 16 → 0` across both sheets.
- Slices 8 individual stickers into platform folders: `telegram-512/` (PNG & WebP), `line-370/`, and `discord-320/`.
- Aligns all 8 animation frames on their bottom-center anchor and compiles transparent looping GIFs: `wechat-240.gif` (<= 500 KB) and `hd-512.gif`.

### Step 3 — Visual QA & Delivery
Verify transparent silhouettes on dark & light chat bubbles and deliver the sliced stickers, animated GIFs, and preview contact sheet.

See `references/platform-sticker-specs.md` for exact WeChat, LINE, Telegram, and Discord size limits.
