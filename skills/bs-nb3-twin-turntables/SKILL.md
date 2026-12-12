---
name: bs-nb3-twin-turntables
description: "Turn a release into a page with two playable records. Drag a vinyl disc to seek and slide the crossfader to blend both tracks."
---

# Mixable Album Page

Deliver two synchronized turntable displays, manual seeking from either disc, a live equal-power crossfade. Keep the working brief alongside the deliverables.

## 1. Shape the request

Two licensed audio excerpts and two cover images, in matching order.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Use two authorized short WAV or MP3 loops, normalized to similar perceived loudness and trimmed to a clean seam. Map tracks, labels and artwork left to right. No sound begins before a gesture. The disc follows real playback position. Rotation seeks through the selected source. Use the crossfader for level only. Never invent rights to a recording.

## 3. Prepare the artwork

Generate an original square sleeve field inspired by the supplied licensed track description, leaving a strong central circular motif for a spinning label. No artist marks, typography or borrowed album design. Do not generate the audio.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Verify silent load, play, pause, a forward and reverse drag on each disc and both mix endpoints. Hide the page and check that playback stops. Keep web-friendly audio small enough for a self-contained file.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- Beat matching, music licensing or a recorded remix.
