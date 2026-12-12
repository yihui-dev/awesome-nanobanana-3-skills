---
name: bs-nb3-scroll-recipe
description: "Turn a recipe into a page that changes as readers scroll. They can rewind a step and open your menu when the finished dish appears."
---

# Scroll-to-Bake Food Story

Deliver a reversible scroll story, a step-by-step recipe with synchronized captions, a menu card or a link to your existing menu. Keep the working brief alongside the deliverables.

## 1. Shape the request

Two to ten dish photos in order, short step captions and an optional public menu URL.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Use equal framing and leave the central 70 percent of every photo safe for a square crop. List images in real kitchen order. Write each step as a verb phrase and each note as one visible change. Set dish, details and price from the menu. With a URL the action opens that URL. Without it use the local menu card. Do not create an order or invent ingredients.

## 3. Prepare the artwork

For a requested missing intermediate, use the previous photo as reference. Match the exact overhead lens, plate center, granite veining, warm window light and portion. Change only the named preparation step. No steam on raw food. No lettering.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster .844

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Scroll slowly to each frame, move backward twice and jump by keyboard. The badge, step, plate and caption must agree in both directions. Check any price against the menu and test the target in the standalone page.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- A live ordering system or payment collection.
