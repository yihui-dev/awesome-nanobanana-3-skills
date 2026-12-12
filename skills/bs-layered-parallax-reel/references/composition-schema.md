# Composition Schema and Motion Presets

`scripts/decompose.mjs` writes `layers/composition-plan.json` after Step 1. Users or agents can edit this JSON directly before running Step 2 (`scripts/compose.py`), or override top-level options via CLI flags.

## Schema (`composition-plan.json`)

```json
{
  "schemaVersion": 1,
  "sourceImage": "original.png",
  "aspectRatio": "9:16",
  "outputWidth": 1080,
  "outputHeight": 1920,
  "duration": 12,
  "fps": 60,
  "cameraPreset": "dolly-orbit",
  "depthStrength": "cinematic",
  "particles": "dust",
  "introReveal": false,
  "showHud": false,
  "hudLabel": "",
  "audioPath": "",
  "audioVolume": 0.85,
  "layers": [
    {
      "index": 0,
      "id": "background",
      "file": "00-background.png",
      "role": "background",
      "label": "L0 BACKGROUND",
      "enabled": true,
      "zDepth": -0.58,
      "overscan": 1.15,
      "blur": 0.0,
      "swayDeg": 0.0,
      "opacity": 1.0
    }
  ]
}
```

## Duration Profiles

| Duration | Pacing Structure | Best Use Case |
| --- | --- | --- |
| `8` seconds | Fast establishing beat (`0.7s`) + energetic single-arc camera glide (`6.4s`) + crisp settle (`0.9s`) | Social hooks, vertical Shorts/Reels, rapid portfolio loops |
| `12` seconds | Balanced stillness (`1.0s`) + sweeping cinema parallax orbit (`9.6s`) + poetic settle (`1.4s`) | Default recommendation for anime scenes, book/music covers, storytelling |
| `15` seconds | Full showcase: optional 3D glass-stack layer reveal (`0–4.2s`) + extended multi-plane parallax flight (`4.2–13.4s`) + settle (`1.6s`) | Demonstrating layer separation, client pitches, hero landing reels |

## Camera Presets

| Preset | Motion Grammar | Ideal Artwork |
| --- | --- | --- |
| `dolly-orbit` | Smooth forward dolly zoom (`1.00x -> 1.12x`) + gentle figure-8 horizontal/vertical sway | Scenic anime landscapes, portraits, moody atmospheric art |
| `push-pan` | Continuous lateral cinema tracking glide + subtle depth push (`1.00x -> 1.10x`) | Widescreen 16:9 cityscapes, cyberpunk alleys, panoramic comic spreads |
| `dramatic-tilt` | Dynamic perspective yaw/pitch lunge with punchy spring ease-in and subtle roll | American superhero comics, mecha, action poses, high-contrast posters |
| `explode-to-parallax` | Isometric 3D glass-card fan-out showing every isolated PNG layer cleanly, then snapping smoothly into 2.5D camera flight | Showcasing decomposition craft, social demos, interactive breakdowns |

## Particle Atmospheres

Inter-layer particles render between midground planes so elements naturally pass in front of and behind atmospheric effects:

- `sakura`: Soft drifting pink blossom petals plus warm twilight bokeh motes.
- `embers`: Rising glowing orange-gold sparks and comic-book heat ash.
- `rain-sparks`: Diagonal neon cyan/magenta mist streaks and shimmering rain glints.
- `dust`: Floating sunlit volumetric dust motes.
- `none`: Pure clean layers with zero overlays.

## Depth Strength Multipliers

- `subtle` (`0.65x`): Gentle museum-grade parallax for tight portraits or delicate geometry.
- `cinematic` (`1.00x`, default): Pronounced multi-plane depth with automatic overscan compensation to prevent border gaps.
- `dramatic` (`1.35x`): Bold pop-out foreground sweep best for scenes with clear corner framing elements.
