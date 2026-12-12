# Nano Banana 3 Transparent-Layer Decomposition Playbook

Use Skillry's managed `nano-banana-3` model with **`background: "transparent"`** and **`output_format: "png"`** so every part arrives with native alpha transparency and zero green-screen spill.

## Canonical Framing Rules (Master Sheet)

Generate or normalize `work/master.png` at **`aspect_ratio: "3:4"`, `resolution: "2K"`, `background: "transparent"`**:
- **Pose**: Symmetrical straight front-facing neutral A-pose. Arms angled gently ~15–20° away from waist so sleeves never overlap torso or skirt silhouettes.
- **Framing**: Head-to-upper-thigh (leave 8–10% transparent breathing room above the ahoge/headgear and left/right of elbows).
- **Expression**: Neutral bright open eyes looking directly at camera, soft closed smile, flat clean anime studio lighting (no harsh directional side shadows that break when mirrored/turned).
- **Lineart & Shading**: Crisp modern cel-shaded linework so alpha edges stay razor-clean at any zoom.

Upload `work/master.png` via `upload_image_reference` (`masterRefId`) and pass `reference_ids: [masterRefId]` on **every** decomposition pass below!

## Grouped Decomposition Passes (7 Calls for Studio Pro / 4 Calls for Lite)

### Pass A — Clean Under-Body & Earless Face (`1K`, `transparent`)
> Prompt directive: Keep the exact pixel position, proportions, scale, lighting, and cel-shading of the reference character. Remove ALL hair (front bangs, side locks, back hair, ahoge), remove all head accessories, remove eyebrows, eyes, nose, mouth, arms, outer vest/jacket, tie, and skirt. Show ONLY: (1) a completely smooth, hairless, earless, featureless blank skin face oval with clean forehead skin where bangs used to be, and (2) the inner torso blouse/base with the neck cleanly extended upward slightly behind the chin line so tilting the head never exposes a gap. Transparent background, exact canvas registration.

### Pass B — Back Hair Only (`1K`, `transparent`)
> Prompt directive: Using the exact canvas scale and head position of the reference character, isolate ONLY the back hair silhouette that sits behind the head, neck, and shoulders. Fill in the hidden middle area behind the neck continuously with matching hair color and shading so no hollow cutout hole appears when the head turns. Remove the face, body, clothes, arms, front bangs, and side locks completely. Pure transparent background.

### Pass C — Front Bangs, Side Locks, Ahoge & Head Accessories (`1K`, `transparent`)
> Prompt directive: Using the exact canvas scale and pixel alignment of the reference character, isolate ONLY the front hair layer (forehead bangs, crown hair, left and right face-framing side locks, top ahoge strand, and hairclip/headgear). Remove the face, eyes, brows, ears, neck, back hair, body, and clothing completely. Preserve clean crisp hair strand tips over pure transparent background.

### Pass D — Independent Arms & Outer Outfit / Skirt (`1K` × 2, `transparent`)
Split into two ultra-clean passes so sleeves never touch torso and skirt never fuses into vest:
- **D1 (Arms + Dangling Tie/Ribbons)**: Isolate ONLY both arms/sleeves (extending cleanly inward slightly at the shoulder cap so rotating arms never reveals a seam) plus independent front dangling accessories (ribbon tie, straps, charms) in their exact reference positions. Everything else transparent.
- **D2 (Outerwear + Pleated Skirt)**: Isolate ONLY the outer torso garment (vest/jacket/blouse front) and pleated skirt (completing the top waistband cleanly under the vest edge if separated into two layers). Remove head, neck, hair, and arms completely. Pure transparent background.

### Pass E — Alternate Eyes Kit (`1K`, `transparent`)
> Prompt directive: Keep the exact same head position, face scale, and art style as the reference character. Show ONLY a clean symmetrical front face wearing happy curved closed-smile eyes (gentle upward anime smile arcs in matching dark lash color) and joyful sparkly starry-electric highlight overlays on a clean expressionless face. (Or generate two dedicated isolated eye-state sheets: happy closed eye arcs and sparkling excited eyes, registered to the exact eye centers of the reference.)

### Pass F — AIUEO Mouth Expression Sheet (`1K`, `transparent`)
> Prompt directive: Keep the exact pixel position, head scale, and art style of the reference character. Keep the exact same face/head framing, but replace ONLY the mouth with a wide cheerful open anime "A" mouth showing dark warm inner mouth cavity, upper white tooth edge, and soft pink tongue, cleanly centered at the exact mouth coordinates of the reference.
- Optional 2nd mouth pass (or clean micro-edit): Cute rounded "O / U" pout mouth centered at the exact same coordinates.

## Pixel-Locked Facial Micro-Slicing Strategy

For razor-sharp **0px drift** on neutral facial features:
1. Run `rig-toolkit.mjs clean-align` on every NB3 pass against `work/master.png`.
2. Extract **neutral eyes** (sclera, iris, main/sub glints, upper/lower lashes, eyelid crease), **brows**, **nose**, **ears**, and **closed mouth** directly from `work/master.png` (using the clean featureless skin tone from Pass A as a difference mask!), ensuring the neutral assembled rig matches `work/master.png` 1:1 with zero seam!
3. Extract **closed-eye arcs**, **sparkle eye overlays**, **open mouth cavity/tongue/teeth/lip**, and **round O-pout mouth** from Passes E & F after aligning to `work/master.png`.
