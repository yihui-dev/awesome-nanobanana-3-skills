---
name: bs-nb3-sprite-sound
description: "Package a pixel animation with an exact sound cue. Get a sprite strip, the audio and frame timing that a game can load directly."
---

# Pixel Action & Sound Pack

Deliver a transparent strip of 24-pixel sprites, the original sound and a timed action file, an interactive frame and sound preview. Keep the working brief alongside the deliverables.

## 1. Shape the request

One short cleared sound, a character action and optionally a horizontal sprite strip.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Use the procedural bird for an initial test or provide one transparent strip of equal-width 24 by 24 cells. Use nearest-neighbor scaling. Choose frames, fps and the zero-based cue index at the first visually meaningful contact. Trim leading silence from authorized audio before input if needed. Export the original audio with its real extension. Never describe a decorative sound meter as a decoded spectrum.

## 3. Prepare the artwork

Make one horizontal sprite sheet of the original character. All cells equal, constant palette, hard square pixels, transparent field, same pivot. Show a readable anticipation, contact and recovery. Keep edges inside each cell. Inspect dimensions and rebuild the grid if needed.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster .42

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Check the strip width equals 24 times frame count, the baseline stays fixed and triggerSeconds equals cue divided by fps. Test one play, repeated taps and stepping without sound. Confirm the action file names resolve.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- Recreating a sound recording from an image of a waveform.
