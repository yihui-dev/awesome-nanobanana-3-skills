---
name: bs-nb3-package-compare
description: "Compare packaging on the same photograph with a draggable divider. Inspect the exact print area without changing the surroundings."
---

# Packaging Before & After

Deliver an interactive split comparison, before and after images, a black-and-white print area mask. Keep the working brief alongside the deliverables.

## 1. Shape the request

One straight-on photo of a blank cylindrical package and an optional replacement label file.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Use a straight cylindrical body. If the original has printing, request a cleaned plate or a replacement separately. The first image is the plate. An optional second image is the final flat label. Set box to normalized left, top, width, height of the straight print area only. Without a second file use the editable citrus concept. Keep label copy approved and put the seam outside the front face. The optical wrap uses cylindrical sampling.

## 3. Prepare the artwork

Remove printing only within the specified label area while retaining the original light, surface, metal edges, droplets and surrounding fruit. Match the exact crop. Do not draw a replacement label, lettering or a brand.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Check left and right endpoints, rim, shoulder and base. Verify identical pixels outside the print area on the clean exports. Mark the composition as a mockup. Never imply regulatory compliance or invent required nutrition claims.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- A dieline, print proof or legal label review.
