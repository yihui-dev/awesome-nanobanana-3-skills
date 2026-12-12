# Optional image production

Before generating any new paid media, present these options upfront and confirm the user's choice:

1. **Skillry Credits (Default)**: Use Skillry via Skillry MCP tools (preferred when available), a logged-in `skillry` CLI session, or `SKILLRY_API_KEY`.
2. **Codex Built-in Image Generation (Recommended in Codex, images only)**: When running inside a Codex client (`CODEX_THREAD_ID`, `CODEX_SESSION_ID`, or native `image_gen` tool detected), use Codex's built-in `image_gen` tool directly for still image steps with this Skill's exact prompt, aspect ratio, and reference rules instead of an API key.
3. **Custom Provider API Key (Optional)**: Use a separately configured host FAL client with the user's own `FAL_KEY` (or supply your own media when supported).

### Skillry execution, quoting, and budget approval

When the user chooses **Skillry Credits**:

1. **Preflight first (read-only, no charge)**: Call `prepare_skill_execution` with this Skill's slug and required capabilities (`["images", "models"]` for image/cutout steps, `["models"]` for text-to-video/audio steps; include `"images"` when uploading local reference images for video). Always show its `userMessage` and available credit balance in the user's language. If the connection, permissions, membership, or balance is not ready, preserve the brief and stop with the returned recovery link/action. Never ask the user to paste an API key into chat, and never treat a missing shell `SKILLRY_API_KEY` as proof that the MCP connector lacks credentials.
2. **Verify live model specs and quote before spending**:
   - **With Skillry MCP (preferred)**: Call `list_media_models` to confirm the required model, quality, dimensions, and reference support without silent downgrades. Upload any local reference images with `upload_image_reference` to obtain `reference_id` values. Then call `quote_media` (free, no charge) for each planned paid step.
   - **Without MCP (script / CLI fallback)**: Run the bundled script with `--quote-only` (or `skillry media --quote-only ...`) to retrieve the live quote before any paid submission.
3. **Present exact spec and cost, then obtain explicit confirmation in chat**:
   - If the quote returns `price_kind: "usage_cap"` (or `display.kind === "usage_cap"`), state the ceiling as **"up to X credits"** (or the equivalent in the user's language, explain that the approved ceiling can be charged if the supplier does not provide usable billing evidence).
   - Otherwise, state the price as **"estimated X credits"** (or the equivalent in the user's language).
   - For multi-step jobs, list each step and the combined total ceiling. **Ask the user to confirm the plan and total credit budget directly in chat first; never call `start_skill_run` or submit paid work before receiving explicit confirmation in chat.**
4. **Create one shared budgeted run (`runId`) immediately after chat confirmation**: Generate and save one UUID `runId` for the task, then call `start_skill_run` with `runId`, a short descriptive `name`, `skillSlug`, `plan`, and exact `budgetPoints` equal to the confirmed quote total (up to 7 decimal places; do not inflate or guess).
   - Without MCP, register the same budget using `skillry run start --name "<task>" --skill <slug> --budget-points <confirmed-total> --run-id <uuid>` with the same credential and API base. Use that registered UUID on each paid command (via `--run-id` when supported, or `SKILLRY_RUN_ID` for the bundled adapter).
   - `start_skill_run` returns `status: "approved"` immediately (no browser confirmation link is required).
   - Never call `increase_skill_budget` automatically; adding items, changing specs, or raising the ceiling requires a fresh quote and new explicit confirmation in chat first (then call `increase_skill_budget` with the same `runId` and an idempotent `approvalId`).
5. **Submit once per step, poll, download, and report actual charges**:
   - Before each paid step, persist a distinct UUID `requestId` alongside the prompt/spec and target output path.
   - Refresh `quote_media` with the approved `runId` and `stepLabel`, then call `generate_media` once with the unchanged input, saved `requestId`, `quoteToken`, and `approvedPoints` equal to the quote. (In script mode, pass `--run-id <runId>` and `--step <label>`.)
   - Poll `media_status` respecting `check_after_seconds`, download with `download_media` to a new absolute path, and inspect the actual format, dimensions, and visual quality.
   - **Never auto-retry paid requests**: on timeout, disconnect, or uncertain status, query the original `requestId` only. Never create a replacement `requestId` or silently switch providers.
   - In the final delivery report, include the output file paths and confirmed charges from `skill_run_status` (or job settlement). Surface `settlement_basis`, including any fallback to the approved ceiling.

## Bundled fallback

The script uses Skillry by default. Without --quote-only or --submit it only prints the proposed direction and reference count. Passing a local --reference to the quote step transfers that picture to the chosen service. Confirm permission first. Use a host FAL integration only if the user explicitly selected their own FAL_KEY, after a separate quote and confirmation. Never fall through on an error.

For the script route, use the same subject, step, ratio and references throughout. On a confirmed run pass --run-id, --approved-points, --output and --submit once, only after confirming the quote with the user. Preserve the adjacent receipt. For an ambiguous response, look up the saved request ID instead of resubmitting.
