# Nano Banana 3 Chinese Shadow Puppet Decomposition Playbook

Use Skillry's managed **`nano-banana-3`** model with **`background: "transparent"`** and **`output_format: "png"`** so every puppet master and isolated limb arrives with native alpha transparency, crisp hollow filigree carvings, and zero matte halos.

---

## Step 1: Canonical Right-Facing Martial Stance Master (`2K`, `3:4`, `transparent`)

Every puppet—whether converted from a user's uploaded photo or generated from a character name/brief—MUST first be normalized into a **canonical right-facing open martial stance** (`work/master.png`) with **zero self-overlapping limbs**.

### Why Open Side Profile Works 99%+ of the Time
- Traditional Chinese shadow puppets (Shaanxi / Tangshan style) are naturally **right-facing pure side-profile or 7/8 profile** rigid jointed cutouts.
- **Open stance layout**:
  - **Head**: Facing RIGHT, clear neck gap above collar.
  - **Front Arm (viewer's right)**: Extended forward-right at ~15-25 deg with elbow slightly bent, holding weapon/prop cleanly upright or forward (NOT crossing across chest or legs).
  - **Back Arm (viewer's left)**: Raised/angled back-left cleanly away from the torso.
  - **Front Leg (viewer's right)** & **Back Leg (viewer's left)**: Open martial bow-and-arrow stride with clear negative space between thighs and boots.
  - **Joints**: Visible small dark-bronze circular rivet pins at neck, shoulder, elbow, waist, hip, and knee.
  - **Margins**: Leave 8-10% empty transparent padding around all four edges (including tall plumes and weapons).

---

## CRITICAL Style-Fidelity Rule (Photo / Modern / Anime / Sci-Fi vs Classical Folklore)

- **For uploaded photos, modern people, pets, anime, sci-fi, or mecha**: Preserve **100% faithful original silhouette, proportions, costume/armor geometry, and exact color palette**. Express shadow-puppetry **STRICTLY through flat translucent dyed-leather material, crisp dark cutout outlines, subtle hollow slits along the subject's REAL structural seams/vents/folds, and tiny circular rivet joint pins** — **FORBID adding unrequested ancient Chinese cloud scrolls, golden waist tassets, opera ribbons, flame crests, or classical fretwork**.
- Only apply traditional Chinese cloud-scroll filigree and opera armor motifs when the user requests a classical Chinese folklore or historical figure.

### Path A Prompt Template — User Uploaded Photo / Portrait / Pet / Mascot / Mecha -> Shadow Puppet

Upload the user's photo via `upload_image_reference` (`userRefId`), then call `nano-banana-3` with `reference_ids: [userRefId]`, `resolution: "2K"`, `aspect_ratio: "3:4"`, `background: "transparent"`, `output_format: "png"`, `thinking_level: "medium"`:

> **Prompt Directive (Path A — Faithful Modern / Photo / Anime / Mecha Shadow Puppet):**
> Transform the exact subject from the reference image into a museum-grade 2D articulated translucent shadow puppet, full-body figure standing in a crisp RIGHT-FACING side-profile open stance.
> **Strict Identity & Design Fidelity (CRITICAL)**: Preserve 100% of the subject's exact silhouette, proportions, head shape, exact armor/clothing geometry, and exact original color palette from the reference image. Express the shadow-puppet medium ONLY through flat hand-dyed translucent leather/parchment texture, crisp dark ink cutout outlines, delicate backlit translucency, clean hollow cutout slits strictly following the subject's REAL structural seams/vents, and small dark-bronze circular rivet pins at neck, shoulders, elbows, waist, hips, and knees. **STRICT NEGATIVE**: Do NOT add Chinese cloud patterns, ancient armor skirts/tassets, opera ribbons, flame crowns, dragons, or traditional Chinese fretwork unless already present in the reference image.
> **Open Non-Overlapping Pose (CRITICAL)**: Facing RIGHT. Front arm (viewer's right side) extended forward-right away from the chest (holding signature prop/weapon cleanly out front with ZERO overlap over torso or legs). Back arm (viewer's left side) angled cleanly back-left away from the torso. Legs stepped apart in a dynamic balanced open stride with clear empty transparent gaps between front leg and back leg.
> **Framing & Finish**: Full body head-to-feet centered with 10% empty transparent margin on all sides. Even flat warm museum backlit illumination, ZERO cast drop shadow, ZERO wooden/bamboo control sticks drawn on the puppet (the stage renders dynamic rods live), ZERO background scenery, pure transparent alpha background.

---

### Path B Prompt Template — Traditional Folklore Character Brief -> Shadow Puppet

Design a concise **Character Blueprint** first (face/helmet profile, carved armor/robe motif, mineral color palette, signature weapon/prop, optional head plume or cape). Call `nano-banana-3` with `resolution: "2K"`, `aspect_ratio: "3:4"`, `background: "transparent"`, `output_format: "png"`, `thinking_level: "medium"`:

> **Prompt Directive (Path B — Classical Chinese Shadow Puppet):**
> Authentic museum-grade traditional Chinese shadow puppet (Shaanxi/Tangshan hand-carved translucent donkey-hide leather) of **[CHARACTER DESCRIPTION: e.g. Sun Wukong the Monkey King / Erlang Shen the Three-Eyed Celestial General]**, full-body figure in a crisp RIGHT-FACING side-profile open martial stance.
> **Craftsmanship**: Hand-carved translucent dyed donkey-hide leather with intricate hollow filigree lattice cutouts, brocade armor patterns, auspicious cloud hems, rich traditional mineral pigments (**[PALETTE: e.g. vermilion cinnabar, antique gold, ochre, jade green, deep indigo]**), crisp dark carved ink linework, and subtle circular leather joint tabs with tiny brass rivet pins at neck, shoulders, elbows, waist, hips, and knees.
> **Costume & Signature Prop**: **[SPECIFIC DETAILS: e.g. golden phoenix crown with twin long sweeping pheasant tail feathers arching up-left, monkey opera face paint in side profile, tiger-skin waist apron, holding the red-and-gold Ruyi Jingu Bang staff vertically in his forward right hand]**.
> **Open Non-Overlapping Pose (CRITICAL)**: Facing RIGHT. Front arm extended forward-right cleanly away from torso; weapon held vertically/diagonally in front so it does NOT cross over the body or legs. Back arm raised cleanly back-left away from torso. Legs stepped wide apart in a classic opera martial stride with wide transparent air gap between front thigh/boot and back thigh/boot.
> **Framing & Finish**: Entire puppet including tall headgear/plumes and full weapon fits comfortably inside the 3:4 frame with 8-10% transparent margin. Flat even backlit studio exposure, ZERO drop shadows, ZERO wooden control sticks, ZERO floor, ZERO background, pure transparent alpha background.

---

## Step 2: 4-Pass Bipartite Zero-Overlap Transparent Decomposition (`1K`, `3:4`, `transparent`)

Upload the approved `work/master.png` via `upload_image_reference` to obtain `masterRefId`. Pass `reference_ids: [masterRefId]` on **every single decomposition pass**.

**Core Principle (Graph-Coloring Isolation & Spatial Anchoring)**:
Never place two physically connected adjacent parts in the same pass. Every pass isolates 3-4 **widely separated** parts while instructing NB3 to **complete the rounded circular leather joint tabs** at hidden connection points so rotating limbs +/-60 deg never exposes hollow seams. Always pair anatomical names with **explicit image-side anchors (`VIEWER'S RIGHT-SIDE` for front limbs, `VIEWER'S LEFT-SIDE` for back limbs)** so NB3 never swaps left/right limbs on side-profile puppets.

### Pass A (`pass_a.png`) — `torso` + `front_forearm` + `back_shin` (+ `head_plume` if present)
> Keep the exact pixel position, exact scale, exact alignment, exact linework, and exact translucent carved leather colors of the reference shadow puppet (`master`). Isolate ONLY these 3-4 widely separated disconnected puppet pieces in their exact original canvas coordinates, completely erasing EVERY OTHER PART to pure transparency:
> 1. **Upper Torso (`torso`)** — ONLY the chest/upper-body armor or tunic from neck collar down to waist, with cleanly rounded circular leather joint tabs completed at neck, shoulders, and waist.
> 2. **VIEWER'S RIGHT-SIDE Front Forearm & Hand (`front_forearm`)** — ONLY the forward lower arm on the RIGHT side of the image from the rounded elbow joint tab to the forward hand (WITHOUT the weapon and WITHOUT the upper arm).
> 3. **VIEWER'S LEFT-SIDE Back Lower Leg & Boot (`back_shin`)** — ONLY the rear lower leg on the LOWER-LEFT side of the image from the rounded knee joint tab down to the rear boot (WITHOUT the rear thigh).
> 4. **[Optional if character has plumes/ribbons: Head Plumes (`head_plume`)]** — ONLY the twin sweeping headgear feathers/ribbons floating cleanly at the top-left (WITHOUT the head/crown).
> Delete head, pelvis/skirt, front upper arm, back arm, front leg, back thigh, and weapon completely. Pure transparent alpha background, exact 1:1 canvas registration.

### Pass B (`pass_b.png`) — `head` + `pelvis_skirt` + `front_upper_arm` + `back_forearm`
> Keep the exact pixel position, exact scale, exact alignment, and exact carved translucent shadow-puppet art of the reference puppet (`master`). Isolate ONLY these 4 widely separated disconnected puppet pieces in their exact original canvas coordinates, erasing EVERY OTHER PART to pure transparency:
> 1. **Head (`head`)** — ONLY the side-profile head and crown/helmet with a short rounded neck joint tab extending cleanly below the chin (WITHOUT sweeping long feathers/plumes if isolated in Pass A, and WITHOUT torso).
> 2. **Central Pelvis & Waist Skirt ONLY (`pelvis_skirt`)** — ONLY the central waist belt, hip block, and central front apron panel in the middle. CRITICAL: COMPLETELY ERASE BOTH left and right thighs / leg tassets below the hip rivet lines so NO thigh stays attached.
> 3. **VIEWER'S RIGHT-SIDE Front Upper Arm (`front_upper_arm`)** — ONLY the forward upper-arm segment on the RIGHT side of the torso between the rounded shoulder joint tab and rounded elbow joint tab (WITHOUT torso and WITHOUT forearm).
> 4. **VIEWER'S LEFT-SIDE Back Forearm & Hand (`back_forearm`)** — ONLY the rear lower arm on the FAR-LEFT side of the image from the rounded rear elbow joint tab to the rear hand (WITHOUT back upper arm).
> Delete torso, plumes, front forearm, weapon, and both legs completely. Pure transparent alpha background, exact 1:1 canvas registration.

### Pass C (`pass_c.png`) — `front_thigh` + `back_upper_arm` + `weapon`
> Keep the exact pixel position, exact scale, exact alignment, and exact carved translucent shadow-puppet art of the reference puppet (`master`). Isolate ONLY these 3 widely separated disconnected puppet pieces in their exact original canvas coordinates, erasing EVERY OTHER PART to pure transparency:
> 1. **VIEWER'S RIGHT-SIDE Front Thigh (`front_thigh`)** — ONLY the forward upper leg on the LOWER-RIGHT side of the hips from the rounded hip joint tab down to the rounded knee joint tab (WITHOUT pelvis/skirt and WITHOUT lower shin/boot).
> 2. **VIEWER'S LEFT-SIDE Back Upper Arm (`back_upper_arm`)** — ONLY the rear upper arm on the LEFT side of the torso from the rounded shoulder joint tab to the rounded elbow joint tab (WITHOUT torso and WITHOUT rear forearm).
> 3. **Signature Weapon / Held Prop (`weapon`)** — ONLY the complete held weapon/staff/blade/prop on the FAR-RIGHT side intact from top tip to bottom tip, seamlessly filling in the short shaft area behind the gripping fingers (COMPLETELY ERASE the hand and arm).
> *(Note: If the weapon comes within 20px of `front_thigh`, omit `weapon` here and generate it in a clean dedicated Pass E.)*
> Delete head, torso, pelvis/skirt, forearms, front shin, and back leg completely. Pure transparent alpha background, exact 1:1 canvas registration.

### Pass D (`pass_d.png`) — `front_shin` + `back_thigh` (+ `back_prop` cape/flags if separated)
> Keep the exact pixel position, exact scale, exact alignment, and exact carved translucent shadow-puppet art of the reference puppet (`master`). Isolate ONLY these 2-3 widely separated disconnected puppet pieces in their exact original canvas coordinates, erasing EVERY OTHER PART to pure transparency:
> 1. **VIEWER'S RIGHT-SIDE Front Lower Leg & Boot (`front_shin`)** — ONLY the forward lower leg on the LOWER-RIGHT side of the image from the rounded knee joint tab down to the forward boot (WITHOUT front thigh).
> 2. **VIEWER'S LEFT-SIDE Back Thigh (`back_thigh`)** — ONLY the rear upper leg on the LOWER-LEFT side of the hips from the rounded hip joint tab down to the rounded knee joint tab (WITHOUT pelvis/skirt and WITHOUT back shin/boot).
> 3. **[Optional if character has rear battle flags / flowing cloak clearly separated to the upper-left: Back Prop (`back_prop`)]**.
> Delete head, torso, pelvis/skirt, arms, weapon, front thigh, and back shin completely. Pure transparent alpha background, exact 1:1 canvas registration.

---

## Lite Mode (Fast 7-Joint Split — 2 Decomposition Passes Only)

For quick previews (~23 credits max):
- **Lite Pass 1**: `torso_pelvis` + `front_arm_weapon` + `back_leg`.
- **Lite Pass 2**: `head` + `back_arm` + `front_leg`.

---

## Pre-Bundled Scenic Stage Backdrops (`references/templates/backdrops/`)

All 3 carved scenic borders (+ Plain Silk screen) are pre-bundled inside `references/templates/backdrops/` at **0 extra credits**, leaving the center 60% x 78% completely open and transparent for the backlit silk screen and puppets:
1. **`nantianmen.webp` (Heavenly Gate)**: Upturned palace eaves, hanging bells, crimson dragon banners, halberd racks, and bottom scrolling clouds.
2. **`lantern.webp` (Lantern Night)**: Twin crimson-and-gold filigree palace lanterns with tassels, corner lattice fretwork, and bottom clouds.
3. **`pine.webp` (Pine Pavilion)**: Ink-green gnarled pine branches, slender bamboo stalks, timber pavilion corner, and scholar's rocks.
4. **`silk` (Plain Silk)**: Pure procedural backlit mulberry-silk theater screen with warm oil-lamp vignette.
