# Shadow Puppet Workshop Stage Features & Verification Checklist

## Interactive Capabilities (`references/templates/shadow-stage.html`)

1. **Dual Mode Top Tabs**:
   - **`Stage`**: 16:9 backlit silk shadow-puppet theater with real-time translucent donkey-hide optical shader (plus automatic 2D fallback).
   - **`Layers`**: Interactive 3D exploded glass-pane specimen viewer (`perspective: 1400px`) showing every carved transparent leather slice separated in Z-depth with drag-to-orbit, scroll-to-zoom, hover part labels, spread slider, and auto-orbit toggle.
2. **Optical Backlit Donkey-Hide Shader**:
   - Procedural backlit raw-silk / mulberry-paper weave + dynamic lamp spot centered at `(lampX, lampY)`.
   - **`Gap` (Default `0.00`)**: Press-to-screen razor-sharp leather carvings at `0.00`, transitioning smoothly into real 13-tap optical penumbra blur + lamp projection shift + smoky ink silhouette when increased (plus transient depth pulse during aerial somersaults).
   - **`Glow`**: Subsurface backlit radiance passing through dyed translucent leather and filigree cutouts while dark ink outlines stay crisp.
   - **4 Light Presets**: `Oil` (`gap: 0.00`, flickering warm oil lamp), `Gas` (`gap: 0.00`, bright crisp ivory), `Moon` (`gap: 0.06`, cool moonlit celadon), `Fire` (`gap: 0.00`, dramatic pulsing crimson firelight).
   - **4 Pre-Bundled Stage Backdrops**: `Heavenly Gate` (`nantianmen`), `Lantern Night` (`lantern`), `Pine Pavilion` (`pine`), and `Plain Silk` (`silk`).
3. **1P & VS Duel + Cross-Stage `.puppet.json` Portability**:
   - Default `1P` (or `VS` when 2 fighters are bundled).
   - Every stage can export any character as a portable `.puppet.json` and import additional `.puppet.json` packs at runtime to stage custom cross-character matchups.
4. **Puppeteer Controls, 2nd-Order Spring Physics & Rich Opera Choreography**:
   - Direct canvas dragging (front wrist, back wrist, head, torso walking) with toggleable traditional bamboo control rods (`Rods`).
   - 2nd-order spring-damper joint solver with authentic martial snap overshoot, post-strike bamboo-rod quiver, and secondary angular pendulum physics for plumes and capes.
   - 8 precision joint sliders + `Coupled` toggle + 4 bespoke pose buttons per character.
   - Bottom performance bar:
     - `Flash`: 3-stage crouch -> lightning thrust + 360-degree weapon flourish + sparks -> guard backstep.
     - `Flip`: 3-stage deep crouch anticipation -> high tucked 360-degree aerial somersault with subtle depth-blur pulse -> springy landing absorb.
     - `Duel`: 6-round call-and-response duel choreography with live bilingual round banners, directional clash sparks, and expanding shockwaves.
     - `Play`: 7-act solo/duo showcase (entrance walk -> 720-degree weapon flourish -> low stalk & lookout -> crane stance & flying kick -> cloud-vault somersault -> three-strike martial barrage -> grand opera finale).
   - Live **`Pins`** calibration mode: drag golden joint pins right on screen and export calibrated `rig.json`.
   - **Pre-Bundled ElevenLabs Studio Sound Effects (100% Offline)**: 9 loudnorm-mastered (`-16 LUFS`, 64 kbps mono MP3, ~93 KB total) sound effects generated via **ElevenLabs Sound Effects (`eleven_text_to_sound_v2`)** and embedded inline inside the standalone stage (`step`, `liangxiang`, `flourish`, `clash`, `parry`, `kick`, `flip`, `jijifeng`, `finale`), played through a soft dynamics compressor with subtle organic pitch variation (+/-3%). Supports custom per-theme audio packs via `--audio-dir <dir>` (generated with Skillry `eleven-sfx-v2` / `eleven-sfx-v3` or `ELEVENLABS_API_KEY`).
   - **1-Click Export**: High-res PNG screenshot (`Snap`) and 30fps WebM recording (`Rec`).
5. **Full Bilingual EN / ZH Internationalization**:
   - Persistent bottom-left live language switcher visible in both `Stage` and `Layers` views, translating 100% of labels, sliders, poses, backdrops, light presets, 3D layer inspector tags, act banners, toasts, and page `<title>`.
   - Auto-selected at bundle time via `--lang auto --prompt "<user request>"` (Chinese prompt -> Chinese; any non-Chinese prompt -> English) and also honors `?lang=zh` / `?lang=en` query strings in embedded iframe previews.

## Mandatory Pre-Delivery QA Gates

Before delivering the final stage to the user, verify:
1. Run `node <skill>/scripts/shadow-rig-toolkit.mjs validate --rig rig.json --parts-dir parts` -> `ok: true`, zero missing files, zero cycles.
2. Run `node <skill>/scripts/shadow-rig-toolkit.mjs pose-sheet --rig rig.json --parts-dir parts --out qa/pose-sheet.png` and **visually inspect `qa/pose-sheet.png`**:
   - Panel 1 (Neutral + Joint Pins): Every golden rivet dot sits squarely inside its anatomical joint (neck, shoulders, elbows, waist, hips, knees, wrist grip).
   - Panels 2-4 (High Strike, Guard/Crane, Deep Lunge): **ZERO floating/detached limbs**, **ZERO white/grey halo fringes**, clean overlap coverage at hips/waist/shoulders.
3. Verify the bundled stage loads offline (`file://`) with zero external network requests, zero console errors, `Gap = 0.00` default crispness, working `Play` and `Duel`, working 3D `Layers` explosion, embedded ElevenLabs audio (`window.__SHADOW_SFX__.mode === 'elevenlabs'`), and clean 100% bilingual switching in both English and Chinese.
