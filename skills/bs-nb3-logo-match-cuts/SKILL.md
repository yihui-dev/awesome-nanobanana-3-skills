---
name: bs-nb3-logo-match-cuts
description: "Keep a logo perfectly centered as nine tactile surfaces cut to the beat. Get a portrait reel and a contact sheet for the same identity."
---

# Nine-Texture Logo Reel

Deliver a vertical nine-cut reel, a nine-tile identity sheet, a widescreen motion study. Keep the working brief alongside the deliverables.

## 1. Shape the request

Nine square material close-ups, a transparent logo and optionally its approved dark version.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Arrange nine texture photographs in shot order, then the light mark at index 9 and optional dark mark at 10. Set dark values by measured contrast. Never synthesize a replacement identity. Set duration to nine times the desired beat interval. This silent edit does not embed a song. Use the portrait file for social delivery.

## 3. Prepare the artwork

Single square macro photograph of the chosen unbranded material with realistic fine grain and soft daylight. Straight-on, clean center, shallow edge detail only. No text, symbols, logo or marks. The supplied logo is added after generation.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --movie --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. For the full motion deliverable, include the movie flag. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Superimpose the center of the mark in cuts one, five and nine. Inspect both horizontal and portrait crops. Confirm no background has an unrelated logo and the sheet contains nine different materials.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- Logo invention, commissioned music or trademark clearance.
