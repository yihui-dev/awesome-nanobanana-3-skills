# Chat Platform Sticker & Animated GIF Specifications

- **WeChat Stickers**: `240 × 240 px`, transparent GIF, `<= 500 KB`, clean die-cut border for dark mode legibility.
- **LINE Stickers**: `370 × 320 px` max, transparent PNG, `>= 10 px` safety margin.
- **Telegram / Discord**: `512 × 512 px` transparent PNG or WebP (`<= 512 KB`).

Always clamp `alpha < 16` to `0` before slicing and quantizing GIF transparency (disposal=2) so frames never ghost onto previous frames.
