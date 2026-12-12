# Universal Data-Driven Rig Schema (`bs-live2d-stage.v1`)

`references/templates/stage-shell.html` contains zero character-specific hardcoding. Every animation behavior is driven purely by `rig.json`.

## Top-Level Structure

```json
{
  "schema": "bs-live2d-stage.v1",
  "character": {
    "id": "rin-hoshiko",
    "name": "Rin Hoshiko"
  },
  "canvas": { "width": 864, "height": 1152 },
  "skeleton": {
    "torsoAnchor": [0.5, 0.78],
    "neckAnchor": [0.5, 0.40],
    "headAnchor": [0.5, 0.34],
    "leftEyeAnchor": [0.57, 0.25],
    "rightEyeAnchor": [0.43, 0.25],
    "mouthAnchor": [0.5, 0.31]
  },
  "fx": {
    "sparkAnchor": [0.56, 0.19]
  },
  "expressions": [],
  "layers": []
}
```

> **Coordinate Convention**: `left` (`L`) = character's left (viewer's right, `x > 0.5`). `right` (`R`) = character's right (viewer's left, `x < 0.5`). Normalized anchors are `[0..1]` in canonical `canvas` space.

## Semantic Layer Roles

| Role | Typical `order` | Recommended `grid` | Stencil / Pass Behavior |
|---|---:|---|---|
| `back_hair` | 0 | `[16, 14]` | 3-stage coupled S-wave angular hair pendulum |
| `rear_prop` | 1-2 | `[6, 12]` | Rear ribbons, capes, tails; 2-stage whip spring |
| `arm_right`, `arm_left` | 3-4 | `[10, 14]` | Shoulder-pivoted arms tucked behind torso |
| `torso_neck` | 5 | `[16, 36]` | Dense vertical mesh for smooth 3-tier neck bend; optional stencil provider for `neck_shadow` |
| `neck_shadow` | 6 | `[6, 4]` | `clipMask: "torso_neck"`; shifts with `headYaw` and `headPitch` |
| `garment_skirt` | 7 | `[16, 14]` | Heavy gravity pendulum and hem flare on `bodyRoll` |
| `garment_outer` | 8 | `[14, 12]` | Chest breathing expansion and subtle depth parallax |
| `dangling_prop` | 9-11 | `[6, 12]` | Ties, ribbons, straps, badges, charms |
| `ear_right`, `ear_left` | 12-13 | `[4, 4]` | Subtle reverse depth tuck behind cheeks |
| `face_skin` | 14 | `[14, 14]` | Clean earless/featureless face; writes stencil for bangs cast shadow and renders dynamic blush |
| `nose` | 15 | `[2, 2]` | Highest forward spherical skull parallax |
| `eye_sclera_right`, `eye_sclera_left` | 16-17 | `[8, 4]` | Hardware Stencil Writer for iris, glints, and sparkle FX |
| `eye_iris_right`, `eye_iris_left` | 18-19 | `[6, 6]` | `clipMask` to matching sclera; gaze + jelly spring |
| `eye_glint_right`, `eye_glint_left` | 20-23 | `[4, 4]` | `clipMask` to matching sclera; higher jelly bounce lag |
| `eye_fx_right`, `eye_fx_left` | 24-25 | `[4, 4]` | `clipMask` to sclera; cross-fades with `eyeFx` (`glowColor` optional) |
| `eye_lash_lower_right`, `eye_lash_lower_left` | 26-27 | `[6, 2]` | Smooth upward curve on smile/squint |
| `eye_lash_upper_right`, `eye_lash_upper_left` | 28-29 | `[8, 4]` | Blink lid curve + outer wing flutter + `overBangAlpha: 0.24` |
| `eye_lid_crease_right`, `eye_lid_crease_left` | 30-31 | `[6, 2]` | Follows upper eyelid fold |
| `eye_closed_right`, `eye_closed_left` | 32-33 | `[8, 4]` | Happy/closed curved lineart; shown when `eyeOpen < 0.22` |
| `mouth_interior` | 34 | `[8, 6]` | Hardware Stencil Writer for tongue and teeth |
| `mouth_tongue`, `mouth_teeth` | 35-36 | `[6, 4]` | `clipMask: "mouth_interior"` |
| `mouth_open_rim`, `mouth_round_o`, `mouth_closed` | 37-39 | `[8, 6]` | Smooth AIUEO cross-fade and corner smile/pout deformation |
| `brow_right`, `brow_left` | 40-41 | `[8, 2]` | 3-band height/tilt/arch + `overBangAlpha: 0.62` (translucent brow-over-bang pass) |
| `side_hair_right`, `side_hair_left` | 42-43 | `[10, 14]` | 2-stage coupled angular framing locks |
| `front_bangs` | 44 | `[14, 12]` | `castShadowOn: "face_skin"`; gentle bangs sway |
| `head_accessory_right`, `head_accessory_left` | 45-46 | `[6, 6]` | Hairclips, ribbons, animal ears; optional `glowColor` |
| `ahoge` | 47 | `[6, 6]` | High-bounce low-damping angular top strand |

## Per-Layer Fields

```json
{
  "id": "front_bangs",
  "file": "front_bangs.png",
  "label": { "en": "Front Bangs" },
  "category": "hair",
  "role": "front_bangs",
  "order": 44,
  "bounds": { "x": 280, "y": 90, "w": 400, "h": 240 },
  "pivot": [0.5, 0.14],
  "grid": [14, 12],
  "parallax": { "x": 1.1, "y": 1.05 },
  "physics": { "amplitude": 1.0 },
  "castShadowOn": "face_skin",
  "visible": true,
  "opacity": 1
}
```
