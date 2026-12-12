---
name: bs-nb3-weather-dial
description: "Move from sun to fog to rain over a single photograph. A weather control changes the atmosphere without replacing the street or buildings."
---

# Weather Photo Studio

Deliver a weather-control page, sun, mist and rain stills, a silent weather cycle on request. Keep the working brief alongside the deliverables.

## 1. Shape the request

A street view or landscape with a visible horizon and defined near and far features.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Set the vanishing point on the displayed 16:9 crop. Trace the skyline with increasing normalized x values from zero to one and a y threshold at each point. Distant rain is clipped against the guide and nearer droplets move faster. Choose approved descriptive copy for the header. For a loop set duration to six seconds and export with --promo --movie.

## 3. Prepare the artwork

If a fictional starting plate is requested, create a sunny village lane with a clear vanishing point, distinct foreground roofs, distant hills and still air. No rain, fog, text or people. Leave room for a heading in the upper left.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --movie --promo --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. Use both movie flags when a clip is requested. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Test both endpoints and the middle. Inspect roof edges for stray streaks. The base geometry must remain steady and the original image untouched. This is an artistic treatment, not a weather observation.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- A live weather forecast or predictive lighting model.
