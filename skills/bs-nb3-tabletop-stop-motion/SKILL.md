---
name: bs-nb3-tabletop-stop-motion
description: "Make an object assemble itself while the rest of the desk stays perfectly still. A numbered frame sequence lets you replace one beat without remaking the loop."
---

# Locked-Camera Stop Motion

Deliver a silent stop-motion loop, a numbered sequence of full frames, a fixed action rectangle over the original desk. Keep the working brief alongside the deliverables.

## 1. Shape the request

One locked background and a single moving object, plus optional aligned transparent poses.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Start from a clean plate. Set bounds to normalized left, top, width and height. Use just the clean desk for the seven-piece paper bird. For any other object append three to sixteen aligned cutouts to images in order, with identical canvas dimensions and a shared baseline. If the source includes the subject, replace only its footprint in the plate. Composite locally to immobilize all other props.

## 3. Prepare the artwork

Use the previous isolated object and a locked top-down camera. Create the next small assembly step on transparent background, preserving paper grain, scale, origin, light and folds. Do not regenerate the table or surrounding props.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --movie --poster .63

Node.js 20+ builds the complete standalone HTML with no dependencies. For the full motion deliverable, include the movie flag. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Compare outside pixels across frames and inspect the boundary for clipped wings, pieces or shadows. Confirm entry, hold and return at real speed. Replace a failed foreground frame alone.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- A moving camera or several interacting objects.
