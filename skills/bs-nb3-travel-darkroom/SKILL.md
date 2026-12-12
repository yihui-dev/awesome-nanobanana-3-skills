---
name: bs-nb3-travel-darkroom
description: "Deliver photos as a small interactive darkroom. Visitors can frame a shot, watch the print develop and keep the original file from the standalone album."
---

# Travel Photo Darkroom

Deliver an offline photo album, a viewfinder, red tray and hanging print, original-file saving in the standalone album. Keep the working brief alongside the deliverables.

## 1. Shape the request

One to twelve cleared photographs and a caption for each.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Keep original images untouched. Use labels in the same order as images. Place the most important scene first. A focus tap moves the reticle, the shutter starts the tray, and a second action hangs the print. No camera or location permissions are needed. Original metadata can include location so request a share-safe source before distributing.

## 3. Prepare the artwork

Only for a clearly identified fictional album, create a sunny coastal rail-crossing postcard. Warm yellow commuter train, natural film grain, soft white coastal flowers, bright tide. No inscriptions or identifiable people. Never alter a client original.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Switch photos, enter the tray and finish the print. Test Save original from the standalone file and compare its hash to the input. Explain that an embedded storefront preview may restrict downloads.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- Physical film processing or a live camera feed.
