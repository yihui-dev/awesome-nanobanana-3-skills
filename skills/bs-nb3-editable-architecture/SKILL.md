---
name: bs-nb3-editable-architecture
description: "Turn technical notes into a diagram with editable labels and connectors. Move a component, rename it and keep the grouped vector source for later revisions."
---

# Notes to Editable System Map

Deliver a grouped SVG with live text, a presentation-ready PNG, a local editor with draggable nodes. Keep the working brief alongside the deliverables.

## 1. Shape the request

Architecture notes, a component list or a simple data flow.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Extract only explicit services and directed edges from the notes. Flag uncertain direction or missing dependencies. Use one to four groups and up to three contiguous rows per group. Each node is [stable-id,label,zero-based group,zero-based row]. Edges are [source-id,target-id]. Keep labels short, colors in group order. Export the diagram before and after editing. For larger systems divide by responsibility and deliver one file per view.

## 3. Prepare the artwork

Optional visual direction only. Make a minimal collection of warm, legible system diagram color swatches on off-white paper. No text, invented boxes or relationships. Capture the palette in the brief and draw the actual topology locally.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Confirm node count, names, edge direction and source terms against the notes. Open the SVG and verify every label is a text element, each connector retains data-source and data-target, and no ambiguous path crosses a node. Drag to correct overlaps before saving.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- Automatic discovery of a running system or undocumented dependencies.
