---
name: bs-nb3-paper-pop-up
description: "Turn a sketchbook into a pop-up story that opens in the browser. A paper character rises from each spread and folds back as you turn the page."
---

# Sketchbook Pop-up Stories

Deliver a turnable pop-up picture book, a hinged paper figure on each spread, optional silent page-turn film. Keep the working brief alongside the deliverables.

## 1. Shape the request

Two to ten original character cutouts or sketches, one short scene title and one line per page.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Keep the original contour. Request a transparent cutout for each figure with its feet or lowest support on one baseline. Keep 3 percent clear margin. Put each image, chapter name and sentence at the same array index. The foot is pinned to the page and the rest of the sheet is projected about the fold. Use --promo --movie for the page-turn film.

## 3. Prepare the artwork

Extract only the complete drawn subject from the supplied sketch, preserving pencil marks and small details. Give it a warm narrow paper edge, transparent exterior and a clear flat support at the bottom. No drop shadow or background.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --movie --promo --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. Use both movie flags when a clip is requested. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Turn forward and back. Confirm a stable hinge, no stray marks from adjacent artwork and no missing extremities on the open pages. Check that the story is readable with motion reduced.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- A print-ready engineering die line or a bound physical book.
