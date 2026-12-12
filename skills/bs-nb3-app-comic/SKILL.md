---
name: bs-nb3-app-comic
description: "Tell one app story in four illustrated beats. Export the complete comic and separate panels for a social carousel."
---

# App Story in Four Panels

Deliver one four-panel comic, four square slides with editable captions, a reader for moving between panels. Keep the working brief alongside the deliverables.

## 1. Shape the request

A single app feature, one real pain point, four illustrations and an optional genuine screenshot.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Write the story as a mishap, an awkward workaround, one real action in the app and an observable outcome. Use the same character, prop and setting in all four square frames. Provide clean lettering separately in lines. Put an approved screenshot as image five when available. Redact private data first. A concept phone drawing must stay clearly fictional.

## 3. Prepare the artwork

Draw a square, wordless, softly textured print cartoon. Lock the orange shirt, cream cat, pink flowerpot, sunny studio and dark contour from the first frame. Change just the action. Reserve the lower fifth for a compositor caption. No fake app screens.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster 0

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Verify frame order in the full grid and the four slides. Confirm the third panel matches a real feature and captions do not cover eyes, hands or the changed state. Do not promise unverified outcomes.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- Invented feature demonstrations or unredacted private screens.
