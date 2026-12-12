---
name: bs-shadow-puppet-stage
description: "Turn any uploaded photo or character brief into an interactive Chinese shadow puppet theater you can open with a double-click. Uses Nano Banana 3 transparent layer decomposition and automatic joint pinning to deliver luminous backlit donkey-hide carvings, four built-in carved scenic backdrops, a 3D exploded layer viewer, martial duel choreography, and pre-bundled studio percussion audio. Ideal for illustrators, storytellers, and creators turning portraits, pets, or heroes into playable shadow-puppet scenes with bilingual English and Chinese controls."
---

# Chinese Shadow Puppet Workshop (`bs-shadow-puppet-stage`)

Turn **any uploaded image** (portrait photo, pet, anime/cartoon character, figure, or mascot) **or any character name / concept brief** (e.g., Sun Wukong, Erlang Shen, Mu Guiying, Nezha, or an original hero) into a **double-clickable, zero-server single-file interactive Shadow Puppet Workshop (`shadow-puppet-stage.html`)**.

This Skill pairs a reusable, data-driven **backlit shadow theater and 3D exploded layer viewer (`references/templates/shadow-stage.html`)** with a **Nano Banana 3 bipartite zero-overlap transparent decomposition workflow** and a **zero-dependency Node.js 20+ rigging and automatic overlap-centroid joint-solving toolkit (`scripts/`)**.

## Deliverables

- `work/master.png` — canonical right-facing open-stance carved shadow puppet master (`2K`, `3:4`, transparent PNG).
- `parts/*.png` — pixel-aligned, edge-defringed articulated RGBA leather parts (typically 10–14 layers in Studio Pro tier, or 6–7 in Lite tier).
- `rig.json` — universal data-driven rig manifest (`bs-shadow-puppet.v1` schema) with mathematically solved rivet joint pivots and 4 character-specific poses.
- `qa/pose-sheet.png` — 4-pose kinematic QA contact sheet (Neutral + Joint Pins, High Strike, Guard/Crane, Deep Lunge) verifying zero joint detachment before bundling.
- `<character>-shadow-stage.html` — self-contained single-file interactive **Shadow Puppet Workshop** (`file://` compatible, zero CDN requests):
  - **`Stage`**: Backlit silk screen with translucent donkey-hide optics (default `Gap = 0.00` razor-sharp press-to-screen + `Glow` + `Light` + `Warmth`), 4 lighting presets (`Oil`, `Gas`, `Moon`, `Fire`), movable 2D lamp pad, **4 pre-bundled carved scenic backdrops** (`Heavenly Gate`, `Lantern Night`, `Pine Pavilion`, `Plain Silk`), direct bamboo-rod dragging, 2nd-order spring-damper joints with martial snap and rod quiver, 8 joint sliders, 4 bespoke poses, rich **7-act `Play` and 6-round `VS Duel`** choreography (360/720-degree weapon flourishes, opera footwork, flying kicks, multi-stage somersaults, parries with directional sparks and shockwaves), **9 pre-bundled ElevenLabs studio sound effects** (normalized MP3s embedded inline for offline playback, plus optional custom SFX via `eleven-sfx-v2` or `ELEVENLABS_API_KEY`), live joint pin calibration, PNG snapshot, WebM video recording, and **complete bilingual English / Chinese UI** with a live bottom-left language switcher.
  - **`Layers`**: Interactive 3D exploded specimen stack showing every transparent leather layer spaced in Z-depth, localized in both English and Chinese.
- `<character>.puppet.json` — portable character pack so any puppet created with this Skill can be imported into another stage for cross-character **VS Duel** matchups.

## Required Skillry Connection & Billing Guardrails

Before generating any paid media, offer these provider options upfront:
- **Skillry Credits (Default)**: Uses Skillry MCP tools (`prepare_skill_execution`, `list_media_models`, `upload_image_reference`, `quote_media`, `start_skill_run`, `generate_media`, `media_status`, `download_media`), or `scripts/generate-layers.mjs` with `SKILLRY_API_KEY` / `skillry` CLI.
- **Custom FAL Key or Pre-Split Layers (Optional)**: Run `scripts/generate-layers.mjs --provider fal` with the user's own `FAL_KEY`, or supply pre-split transparent PNG layers (`0` credits) and jump straight to Phase 3.

When using **Skillry Credits**:
1. Call `prepare_skill_execution` (with `bs-shadow-puppet-stage`, capabilities `["images"]`) or `account_status` + `list_media_models` first (read-only, no charge). Verify `nano-banana-3` (`backgrounds: ["transparent"]`, `output_format: "png"`, `reference_edit`) is available.
2. Never ask the user to paste supplier API keys in chat and never bypass Skillry billing.
3. Confirm the budget tier with the user before spending credits:
   - **Lite Tier (7 joints, 3 NB3 calls per puppet)**: 1x `2K` Master + 2x `1K` transparent split passes (~23 credits max per character; typical settled ~13–15 credits).
   - **Studio Pro Tier (12–13 joints, 5 NB3 calls per puppet — Recommended)**: 1x `2K` Master + 4x `1K` bipartite zero-overlap split passes (~36–39 credits max per character; typical settled ~21–24 credits; +1x `1K` only if an oversized weapon overlaps a leg).
   - **Stage Backdrops & ElevenLabs Audio**: All 4 traditional carved stage backdrops (`nantianmen`, `lantern`, `pine`, `silk`) and all 9 ElevenLabs studio percussion and martial foley cues (`references/templates/audio/*.mp3`: `step`, `liangxiang`, `flourish`, `clash`, `parry`, `kick`, `flip`, `jijifeng`, `finale`) are **pre-bundled at 0 extra credits**. To generate custom theme-specific sound effects, call **ElevenLabs Sound Effects** (Skillry `eleven-sfx-v2` / `eleven-sfx-v3` or the user's own `ELEVENLABS_API_KEY`) and pass `--audio-dir <custom-dir>` to `bundle-shadow-html.mjs`.
4. Call `quote_media` on the planned `nano-banana-3` specs first (or `node scripts/generate-layers.mjs --quote-only`). Present the exact per-call and total **maximum credits (`up to X credits`)** in chat and wait for explicit user confirmation.
5. After confirmation, call `start_skill_run` once with a fresh UUID `runId` and approved `budgetPoints`. Before submitting each `generate_media` step, call `quote_media` WITH that exact `runId`, `stepLabel`, and final `input` so the `quoteToken` binds cleanly. Save a distinct UUID `requestId` before submission and pass `approvedPoints` as the **exact unrounded `points` value** returned by `quote_media`. Poll `media_status` and save outputs via `download_media` into new absolute paths. Never retry an ambiguous paid request with a new `requestId`.
6. **Master-First Cost Guardrail**: Generate and visually inspect `work/master.png` first (confirming open right-facing stance, recognizable likeness/costume, and clear separation between limbs) before submitting the decomposition passes.

## End-to-End Workflow

### Phase 1: Input Normalization & Canonical Shadow Puppet Master (`work/master.png`)
Read [references/nb3-shadow-prompts.md](./references/nb3-shadow-prompts.md) before writing prompts.

1. **Identify input mode & style-fidelity boundary (CRITICAL)**:
   - **Style-Fidelity Rule**: Only add traditional Chinese decorative motifs (cloud scrolls, ancient armor tassets, opera ribbons, dragon/flame crests) when the user explicitly requests a **traditional Chinese folklore or classical figure** (e.g., Sun Wukong, Erlang Shen, Mu Guiying). For **ALL uploaded photos or non-Chinese/modern/anime/sci-fi characters** (modern people, pets, mecha, original mascots), **strictly preserve 100% of the character's original silhouette, proportions, armor/clothing geometry, colors, and weapons** — translate ONLY the **medium** into flat translucent backlit dyed leather cutouts, crisp dark outlines, subtle hollow slits strictly along real structural seams/vents, and circular joint rivet pins.
   - **Path A (Uploaded Image)**: Inspect the user's photo/illustration, upload it via `upload_image_reference` (`userRefId`), and generate `work/master.png` using `nano-banana-3` (`reference_ids: [userRefId]`, `2K`, `3:4`, `background: "transparent"`, `output_format: "png"`, `thinking_level: "medium"`). Faithfully keep exact likeness, silhouette, costume/armor geometry, and colors without inventing unrequested classical ornaments.
   - **Path B (Character Name or Concept Brief)**: Author a crisp Character Blueprint matching the subject's authentic aesthetic (traditional Chinese craft for classical folklore figures; faithful original silhouette in flat translucent shadow-puppet leather medium for modern/anime/sci-fi characters). Generate `work/master.png` with `nano-banana-3` (`2K`, `3:4`, `transparent`).
2. Visually inspect `work/master.png`:
   - Facing **RIGHT**, full body head-to-boots inside frame with ~8–10% margin.
   - **Zero limb self-overlap**: front arm forward, back arm back, front leg forward, back leg back, weapon clear of torso/legs, ZERO drawn control rods on the master artwork.
3. Upload approved `work/master.png` via `upload_image_reference` (`masterRefId`).

### Phase 2: Bipartite Zero-Overlap Transparent Decomposition (`nano-banana-3`)
Run the 4 bipartite passes (`1K`, `3:4`, `background: "transparent"`, `output_format: "png"`, `reference_ids: [masterRefId]`) from [references/nb3-shadow-prompts.md](./references/nb3-shadow-prompts.md), pairing anatomical names with explicit image-side spatial anchors (`VIEWER'S RIGHT-SIDE` for front limbs, `VIEWER'S LEFT-SIDE` for back limbs):
- **Pass A (`pass_a.png`)**: `torso` + `front_forearm` + `back_shin` (+ `head_plume` if present)
- **Pass B (`pass_b.png`)**: `head` + `pelvis_skirt` + `front_upper_arm` + `back_forearm`
- **Pass C (`pass_c.png`)**: `front_thigh` + `back_upper_arm` + `weapon` *(if weapon is oversized and overlaps `front_thigh`, isolate `weapon` in a dedicated Pass E)*
- **Pass D (`pass_d.png`)**: `front_shin` + `back_thigh` (+ optional `back_prop` cape/flags)

Because adjacent parent-child bones NEVER share the same pass, every kept leather piece floats cleanly separated by transparent air and has its rounded circular leather joint tabs completed underneath.

### Phase 3: Align, Slice, Auto-Solve Joints & Kinematic QA (`scripts/shadow-rig-toolkit.mjs`)
All scripts are zero-dependency Node.js 20+:

```bash
# 1. Align and defringe every NB3 decomposition pass back onto the exact master.png grid
node <skill>/scripts/shadow-rig-toolkit.mjs clean-align \
  --master work/master.png --in work/pass_a.png --out work/aligned_a.png

# 2. Extract filigree-safe disconnected pieces + numbered visual preview map
node <skill>/scripts/shadow-rig-toolkit.mjs components \
  --in work/aligned_a.png --out-dir work/split_a --min-pixels 400 --merge-dist 12 --pad 8
```

Inspect every `work/split_*/labeled-preview.png` visually. If a thin ribbon or tassel bridges two pieces, slice cleanly with `shadow-rig-toolkit.mjs cut-line --in <aligned.png> --out <cut.png> --line x1,y1,x2,y2 --width 14` and re-run `components`. Copy each verified component PNG into `parts/<role>.png`, write a draft `rig.json` following [references/rig-schema.md](./references/rig-schema.md), and run the automatic joint solver and 4-pose QA sheet:

```bash
# 3. Automatically compute exact anatomical rivet pivots from parent-child alpha overlap centroids
node <skill>/scripts/shadow-rig-toolkit.mjs solve-joints \
  --rig rig.json --parts-dir parts --out rig.json

# 4. Validate rig integrity & render 4-pose visual QA sheet (zero browser needed)
node <skill>/scripts/shadow-rig-toolkit.mjs validate --rig rig.json --parts-dir parts
node <skill>/scripts/shadow-rig-toolkit.mjs pose-sheet --rig rig.json --parts-dir parts --out qa/pose-sheet.png
```

Inspect `qa/pose-sheet.png` visually: verify every golden pin sits squarely on its anatomical joint in Panel 1 and zero limbs detach across extreme martial poses in Panels 2–4.

### Phase 4: Bundle Single-File Workshop & Portable `.puppet.json`

**Bilingual Internationalization Rule (Mandatory)**:
- Populate **both English and Chinese** strings in `rig.json` (`character.name` & `character.nameZh`, every `layers[].label.en` & `layers[].label.zh`, and every `poses[].nameEn` & `poses[].nameZh`) so the bottom-left live language switcher translates 100% of the stage cleanly with zero mixed-language leftovers.
- Set the default UI language automatically from the user's request language:
  - **Chinese user prompt** -> pass `--lang zh` (or `--prompt "<user request>"`).
  - **Any non-Chinese user prompt** (English, Japanese, Korean, French, etc.) -> pass `--lang en` (or `--prompt "<user request>"`).

```bash
node <skill>/scripts/bundle-shadow-html.mjs \
  --rig p1/rig.json --parts-dir p1/parts \
  --rig2 p2/rig.json --parts-dir2 p2/parts \
  --export-puppet p1.puppet.json \
  --export-puppet2 p2.puppet.json \
  --mode vs --backdrop nantianmen \
  --lang auto --prompt "<original user prompt>" \
  --out shadow-puppet-stage.html
```

Verify the final single-file stage opens offline with zero errors and looks clean in both `Stage` and `Layers` views, in both English and Chinese modes (see [references/studio-features.md](./references/studio-features.md)).

## Quality Gates (Must Pass Before Delivery)

| Gate | Requirement |
| --- | --- |
| **Offline Double-Click** | Opens directly via `file://`, zero external CDN/font requests, zero console errors |
| **Zero Limb Detachment** | `solve-joints` + `pose-sheet.png` confirmed clean across +/-60 deg extreme martial poses |
| **Authentic Shadow Optics** | Default `Gap = 0.00` crisp carved donkey-hide + translucent backlit glow + 4 lighting presets + 4 pre-bundled carved backdrops |
| **Rich Performance & Audio** | 2nd-order spring joints, 7-act `Play`, 6-round `VS Duel`, multi-stage Flip & Flash, weapon flourishes, sparks & embedded **ElevenLabs studio SFX** |
| **Complete EN / ZH i18n** | Bottom-left switcher translates 100% of UI/acts/layers; Chinese prompts default to Chinese, non-Chinese prompts default to English |
| **3D Exploded Inspection** | `Layers` fans out every transparent piece cleanly in 3D with zero opaque background boxes |
| **IP & Billing Safety** | Upfront `quote_media` ceiling confirmed, `runId` reused cleanly, original or user-owned assets only |
