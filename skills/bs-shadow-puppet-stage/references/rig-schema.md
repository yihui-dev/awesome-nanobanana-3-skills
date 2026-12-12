# Universal Data-Driven Shadow Puppet Rig Schema (`bs-shadow-puppet.v1`)

`references/templates/shadow-stage.html` contains **zero character-specific hardcoding**. Every puppet's hierarchy, joint pivot, Z-order, spring plume, and 4 bespoke martial poses are driven purely by `rig.json`.

## Top-Level Structure

```json
{
  "schema": "bs-shadow-puppet.v1",
  "character": {
    "id": "sun-wukong",
    "name": "Monkey King",
    "nameZh": "Sun Wukong (optional localized Chinese name)",
    "subtitleEn": "Great Sage Equal to Heaven",
    "defaultLang": "en"
  },
  "canvas": { "width": 1752, "height": 2336 },
  "poses": [
    {
      "nameEn": "Overhead Smash",
      "nameZh": "Overhead Smash (optional localized Chinese label)",
      "params": {
        "frontUpperArm": -62,
        "frontForearm": -22,
        "weapon": -24,
        "backArm": 46,
        "torso": 14,
        "stride": 24,
        "knee": 28,
        "head": -8
      }
    }
  ],
  "layers": []
}
```

## Standard Articulated Roles & Z-Order

Canonical facing direction is **RIGHT (`+X`)**. In VS Duel mode, P2 is automatically horizontally mirrored (`scaleX = -1`) to face left toward P1.

| Role / ID | Parent | Recommended `order` | Driven By / Physics |
| --- | --- | ---: | --- |
| `back_prop` *(optional)* | `torso` | `1` | Angular pendulum spring (cape, battle flags, tail) |
| `back_forearm` | `back_upper_arm` | `2` | Coupled `backArm * 0.42` flex (tucks under upper-arm cuff) |
| `back_upper_arm` | `torso` | `3` | `backArm` slider & back-hand drag IK |
| `offhand_weapon` *(optional)* | `back_forearm` | `4` | Follows back hand + subtle `weapon` coupling |
| `back_shin` | `back_thigh` | `5` | `knee` slider (`knee * 0.85`; knee tab tucks under thigh cuff) |
| `back_thigh` | `pelvis_skirt` | `6` | `stride` slider (`+stride * 0.92`; hip tab tucks under skirt) |
| `front_shin` | `front_thigh` | `7` | `knee` slider (`+knee`; knee tab tucks under thigh cuff) |
| `front_thigh` | `pelvis_skirt` | `8` | `stride` slider (`-stride`; hip tab tucks under skirt) |
| `torso` | `pelvis_skirt` (or root) | `9` | `torso * 0.74` + breathing |
| `pelvis_skirt` | `null` (or `torso`) | `10` | Waist belt & apron cleanly cover waist & hip tabs |
| `head_plume` *(optional)* | `head` | `11` | High-energy whip pendulum spring (feathers, ribbons, hair tails) |
| `head` | `torso` | `12` | `head` slider + subtle breathing nod |
| `weapon` *(optional)* | `front_forearm` | `13` | `weapon` slider (held cleanly inside front gripping fingers) |
| `front_forearm` | `front_upper_arm` | `14` | `frontForearm` slider (or above `weapon` so fingers wrap in front) |
| `front_upper_arm` | `torso` | `15` | `frontUpperArm` slider |

## Per-Layer Fields

```json
{
  "id": "front_forearm",
  "file": "front_forearm.png",
  "label": { "en": "Front Forearm", "zh": "Front Forearm (localized Chinese)" },
  "role": "front_forearm",
  "parent": "front_upper_arm",
  "order": 14,
  "bounds": { "x": 864, "y": 890, "w": 268, "h": 212 },
  "pivot": [0.162, 0.485],
  "jointCanvas": [907.4, 992.8],
  "visible": true,
  "opacity": 1
}
```

- `bounds`: Exact cropped pixel box `{ x, y, w, h }` in canonical `canvas` coordinates (automatically emitted by `shadow-rig-toolkit.mjs components`).
- `pivot`: Normalized `[px, py]` rotation anchor relative to `bounds` — automatically computed by `shadow-rig-toolkit.mjs solve-joints` via **parent-child alpha overlap centroid**. Set `"pivotLocked": true` when manually overriding a specific pivot (e.g., centering a long weapon right on the gripping fist).
