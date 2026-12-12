---
name: bs-nb3-room-of-clues
description: "Turn a familiar room into a small hidden-object game. Visitors follow clues, reveal hints and unlock an ending they can play again."
---

# One-Room Treasure Hunt

Deliver a single-room browser game, three object targets with optional hints, a completion scene and replay control. Keep the working brief alongside the deliverables.

## 1. Shape the request

One cleared room scene, three existing objects, three clues and an ending.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Pick three distinct visible objects before writing clues. Each items entry contains [clue,answer,centerX,centerY,radius] in fractions of the displayed image, top left origin. Radius is relative to width. Keep them away from the top-left title and bottom controls. Objects can be found in any order. Make the ending independent of discovery order. Never use an unlicensed character, location or game scene.

## 3. Prepare the artwork

A brightly lit, original illustrator studio with a clock, camera and small yellow bath duck on separate shelves at comfortably tappable sizes. Keep all three in full view. Leave the top-left open. No people, visible writing, game interface or existing characters.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Select a wrong area, solve in reverse, tap a found object twice and confirm the count advances only once. Use a hint to finish by keyboard. Verify the ending appears after the third unique target and replay resets all three.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- A multiroom adventure or an existing commercial game.
