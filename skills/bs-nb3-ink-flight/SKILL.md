---
name: bs-nb3-ink-flight
description: "Open an episode with a journey through ink-painted ridges. The title and credit are set independently so the sequence can return each week."
---

# Ink Landscape Title Film

Deliver a silent title film, a matching title frame, editable credit, seal, color and duration settings. Keep the working brief alongside the deliverables.

## 1. Shape the request

A title, a credit line and three transparent ridgelines from far to near.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Use three separate horizontal transparent paintings with no embedded type. Keep pale peaks in the far plane, a lower jade range in the middle and an open central valley between dark pines in front. Check overlap before timing. The camera uses perspective projection and forward motion through spaced scenic planes. Set supplied title, kicker, author and short mark separately. Use a font covering the output language.

## 3. Prepare the artwork

One independent very wide transparent Chinese ink-wash landscape ridge. Dry-brush pine detail, mist at its base, no sky, paper, signatures, red sun or words. Match a single light source and the assigned depth. Render the near ridge as two framing cliffs with an empty center.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --movie --poster .89

Node.js 20+ builds the complete standalone HTML with no dependencies. For the full motion deliverable, include the movie flag. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Inspect the ink opening, crossing point and final title. Check the front cliffs never close the title area, the thin strokes remain legible and there are no black matte edges. Never invent artist seals or attributions.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- A freely navigable reconstructed mountain range.
