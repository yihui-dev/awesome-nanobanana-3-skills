---
name: bs-nb3-focus-shop
description: "Make a still life shoppable with tap-to-focus product details. Buyers can inspect each item in place and open its matching product link."
---

# Tap-to-Focus Shop Window

Deliver a focusable product photograph, one labeled target per product, a detail view or verified store link for each item. Keep the working brief alongside the deliverables.

## 1. Shape the request

One horizontal still life plus a name, position, description and optional destination for each item.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Use a 3:2 front-facing still life with subjects near the vertical center. Each products row is [name, note, exact price or size, URL or empty string, centerX, centerY, radiusX, radiusY]. Measure coordinates on the source as fractions, left/top origin. Keep target centers between y=.20 and .78. The focus falloff is an elliptical mask, so split very crowded scenes. Leave URLs blank when the seller supplied none.

## 3. Prepare the artwork

Keep the product, label, silhouette and source lighting unchanged. If the owner requests space, extend a warm stone surface at the perimeter. Center each product with breathing room. Do not add invented packaging or text.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Click every visible marker, then the same product and the details action. Check the selected label, price or size and domain line by line. Ensure the blur never obscures the selected object or implies a computed depth map.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- Cart inventory, checkout or inferred product prices.
