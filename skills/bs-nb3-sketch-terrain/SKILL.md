---
name: bs-nb3-sketch-terrain
description: "Sketch rivers and ridges, then turn the terrain to see the relief. Export the editable heights and a mesh for an early map study."
---

# Sketch to 3D Terrain

Deliver a paintable height map, an orbitable terrain with sun and snow controls, mesh and height data exports. Keep the working brief alongside the deliverables.

## 1. Shape the request

A color-key sketch, a small height grid or a description of a valley.
Reuse already supplied material first. Ask for a missing essential or describe an editable placeholder. Use only approved assets and factual copy. Separate real product or travel claims from concept art.

## 2. Make a working copy

Run commands from the installed Skill folder. Set PROJECT to a new absolute work directory outside this Skill. Never change the installation or the original media.

    node scripts/create.mjs --init "$PROJECT"

The example JSON names the input slots. Example media is not included. Copy your files into the project, use relative filenames and replace all sample text, images and arrays. Empty tracks or images stay as arrays. Translate visible content including controls into the requested language. Set optional controls.play, controls.pause, controls.group, controls.png, controls.svg, controls.map, controls.obj, controls.node, controls.original and controls.find in the project JSON to localize utility controls. Keep a matching short title and an instruction in hint.

Map blue to water, green to low ground, warm red or brown to hills. Use a clean square sketch as image one or supply row-major heights in land. Omit the image and leave land empty for the starter island. Set width and height to integers from 8 to 60. Imported colors become numeric elevations. Drawing changes the grid. Save the edited map before rebuilding. Reuse that JSON for an edited OBJ export. Include overhead.png as a clean 1600 × 1600 overhead view. The standalone Save top view button exports the current brush strokes, snow line and lighting. Set controls.plan to translate its label.

## 3. Prepare the artwork

A clean plan-view terrain concept made only from flat blue water, green valley floor and warm rust-colored peaks. No gradients, lettering, outlines, trees or landmarks. Use the source sketch as a layout lock. Preserve all waterways.

New stills are optional. Use existing files when ready. Before any paid step read references/media.md. Offer Skillry credits by default, Codex built-in image_gen for stills in Codex, or the optional personal FAL_KEY route. Never ask for a secret in chat. Preflight, quote, ask for approval of the combined amount and create a single budgeted run only after approval. No automatic paid retries or provider changes.

For a local no-network plan use the command below. The same command plus --quote-only requests a free live quote. Include --reference "$PROJECT/input.png" only if authorized.

    node scripts/assets.mjs --step artwork-01 --subject "Replace with the approved subject and change"

## 4. Assemble and export

    node scripts/create.mjs "$PROJECT/brief.json" --check
    node scripts/create.mjs "$PROJECT/brief.json" "$PROJECT/index.html"
    node scripts/render.mjs "$PROJECT/brief.json" "$PROJECT/exports" --poster .15

Node.js 20+ builds the complete standalone HTML with no dependencies. File exports are separate from the browser preview. For the renderer, resolve @napi-rs/canvas (tested with 1.1.0) from the brief folder. For video use FFmpeg with libx264 on PATH. Check availability first. If a dependency is missing, still build the browser file and explain exactly which export is pending. Use a new directory for revisions, or --force only for your own disposable output.

## 5. Check the result

Trace the original river continuity from above and from the side. Verify a new brush stroke changes the mesh, the OBJ has width times height vertices, and the concept label remains visible. No geographic measurements are inferred.

Open the assembled page locally. Check pointer, keyboard, a narrow viewport and any media controls. Use the standalone file for links and downloads. The strict storefront preview is sandboxed. Hand back the actual files, exact working inputs and unresolved points. Do not claim publication, exact depth recovery, a measured property or a paid model run without evidence.

Out of scope for this project
- Surveying, navigation or real elevation data.
