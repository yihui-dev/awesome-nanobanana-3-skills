# Nano Banana 3 Poster Localization & Reflow Playbook

## Text Fidelity Rules
- Always use at least `2K` resolution and `thinking_level: "high"` for CJK (Japanese, Traditional Chinese, Simplified Chinese) and small subtitles — 1K blurs fine strokes.
- Explicitly name the exact original string AND exact replacement string plus material cue (e.g., "glowing red-gold neon", "brushed chalk", "embossed gold foil") in the edit prompt.
- Convert prices and venues naturally (`$14` → `¥1,800` for Tokyo, `NT$380` for Taipei).

## Safe Multi-Ratio Reflow
- **3:4 → 16:9**: Shift hero subject to the right 45%, extend atmospheric backdrop smoothly, align headline & badge left-justified.
- **3:4 → 9:16**: Preserve top 14% and bottom 18% safe zones for Stories/Reels UI overlays.
