---
name: bs-nb3-type-in-motion
description: "Place crisp moving type behind a product photograph. Export a six-second loop and a matching cover for the same launch."
---

# Kinetic Product Posters

Deliver a silent looping product film, a matching poster image, separate text, accent and timing settings. Keep the working brief alongside the deliverables.

## 1. Shape the request

One transparent product cutout, a headline up to twelve characters and confirmed brand copy.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Use the actual uploaded cutout or isolate it once. Preserve logo shapes and product proportions. Set headline to the largest word, sub to the smaller foreground phrase and signature to the final thought. The back layer follows a periodic path. Keep the foreground phrase away from marks. Run the movie export and choose a frame with a clear silhouette.

## 3. Prepare the artwork

Isolate the exact supplied product without changing colors, seams, logo or contour. Keep the entire silhouette on transparent background, no lettering beyond real marks, no floor and no baked shadow. Retain the original angle.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --movie --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. For the full motion deliverable, include the movie flag. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Compare a paused frame against the source, including laces, printed marks and sole geometry. Inspect the loop seam at normal speed. Never fabricate material or performance claims.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- A new product angle or an inferred three-dimensional model.
