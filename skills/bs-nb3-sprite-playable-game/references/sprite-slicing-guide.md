# Nano Banana 3 Sprite Slicing & Baseline Alignment Guide

## Prompting Rules for Clean 4-Channel Sprites
- Set `background: "transparent"` and `output_format: "png"`.
- Never write "checkerboard", "white background", or "grid lines" in the prompt.
- Specify an exact single horizontal row (e.g. 4 evenly spaced columns, pure side profile facing right, consistent ground baseline).

## Post-Processing Pipeline
1. Clamp `alpha < 16` to `0` to strip faint matte residue.
2. Slice columns by horizontal alpha projection valleys (falling back to equal column splits) and trim each frame to its tight bounding box.
3. Anchor every sliced frame bottom-center on a uniform square canvas so the character never jitters vertically during run cycles.
