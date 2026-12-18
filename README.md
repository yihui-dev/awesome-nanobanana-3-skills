# Awesome Nano Banana 3 Skills

**[Try all 26 demos on Skillry](https://skillry.dev/nano-banana-3)** · [Install a Skill](#quick-start) · [Browse the source](./skills/) · [MIT](./LICENSE)

What can you make from one picture? Give a portrait a gaze, pull a shadow puppet apart at the joints, or turn a sketch into a book you can actually flip through. Each example below links to a finished piece and the Skill that made it.

<table>
<tr>
  <td width="33%" valign="top"><a href="https://skillry.dev/skills/bs-live2d-stage"><img src="https://skillry.dev/skills/bs-live2d-stage/media/preview-1.webp?v=e64aac76-1ff1-4572-bd99-63f7034f93f1&amp;variant=card" width="100%" alt="Live2D Character Stage" /></a><br/><a href="https://skillry.dev/skills/bs-live2d-stage"><b>Live2D Character Stage</b></a> · <a href="./skills/bs-live2d-stage/">Source</a></td>
  <td width="33%" valign="top"><a href="https://skillry.dev/skills/bs-shadow-puppet-stage"><img src="https://skillry.dev/skills/bs-shadow-puppet-stage/media/preview-1.webp?v=4f3e80b1-1a5b-41fb-afd9-85df4b0a2f42&amp;variant=card" width="100%" alt="Chinese Shadow Puppets" /></a><br/><a href="https://skillry.dev/skills/bs-shadow-puppet-stage"><b>Chinese Shadow Puppets</b></a> · <a href="./skills/bs-shadow-puppet-stage/">Source</a></td>
  <td width="33%" valign="top"><a href="https://skillry.dev/skills/bs-nb3-paper-pop-up"><img src="https://skillry.dev/skills/bs-nb3-paper-pop-up/media/preview-1.webp?v=c0401215-3760-4632-aece-443806b70ae2&amp;variant=card" width="100%" alt="Pop-up Storybook" /></a><br/><a href="https://skillry.dev/skills/bs-nb3-paper-pop-up"><b>Pop-up Storybook</b></a> · <a href="./skills/bs-nb3-paper-pop-up/">Source</a></td>
</tr>
<tr>
  <td width="33%" valign="top"><a href="https://skillry.dev/skills/bs-nb3-focus-shop"><img src="https://skillry.dev/skills/bs-nb3-focus-shop/media/preview-1.webp?v=762f4c29-863e-4647-87e6-08d20429c272&amp;variant=card" width="100%" alt="Tap-to-Focus Shop" /></a><br/><a href="https://skillry.dev/skills/bs-nb3-focus-shop"><b>Tap-to-Focus Shop</b></a> · <a href="./skills/bs-nb3-focus-shop/">Source</a></td>
  <td width="33%" valign="top"><a href="https://skillry.dev/skills/bs-layered-parallax-reel"><img src="https://skillry.dev/skills/bs-layered-parallax-reel/media/preview-1.webp?v=86f0bb4b-c1fa-4d3e-9779-df698da1febd&amp;variant=card" width="100%" alt="2.5D Parallax Film" /></a><br/><a href="https://skillry.dev/skills/bs-layered-parallax-reel"><b>2.5D Parallax Film</b></a> · <a href="./skills/bs-layered-parallax-reel/">Source</a></td>
  <td width="33%" valign="top"><a href="https://skillry.dev/skills/bs-nb3-scroll-recipe"><img src="https://skillry.dev/skills/bs-nb3-scroll-recipe/media/preview-1.webp?v=e959b671-2c17-4043-9cff-c8a183f87c51&amp;variant=card" width="100%" alt="Scroll to Bake" /></a><br/><a href="https://skillry.dev/skills/bs-nb3-scroll-recipe"><b>Scroll to Bake</b></a> · <a href="./skills/bs-nb3-scroll-recipe/">Source</a></td>
</tr>
</table>

## Quick start

### Run a demo offline

With Node.js installed, run these two commands from the root of a fresh clone or an unzipped copy. This example needs no API key, model call or downloaded artwork.

```sh
node skills/bs-nb3-sketch-terrain/scripts/create.mjs --init ./valley-demo
node skills/bs-nb3-sketch-terrain/scripts/create.mjs ./valley-demo/brief.json ./valley-demo/index.html
```

Open `valley-demo/index.html` in your browser. Draw a river, add a hill, then drag the landscape to see the relief. Edit `brief.json` to change the starting map.

### Install a Skill in your agent

Choose a Skill in [the gallery](https://skillry.dev/nano-banana-3), or install one directly from this repository with the Skills CLI.

```sh
npx skills add yihui-dev/awesome-nanobanana-3-skills --skill bs-live2d-stage
```

For a manual install, copy the entire Skill folder, including its scripts and references, into your agent’s skills directory. For example, use `~/.agents/skills/` for Codex or `~/.claude/skills/` for Claude Code.

Attach a portrait you have permission to use and try this request.

> Use bs-live2d-stage to make an interactive character from this portrait. Keep the same face and colors. Let the eyes follow my pointer and add a happy expression. Save it as a standalone HTML file. Show me any generation costs before you start.

To try a second project, install `bs-shadow-puppet-stage` and give it a drawing with a clear silhouette.

> Turn my drawing into a shadow puppet. Use warm backlighting, movable joints and a view that shows how the parts fit together.

**All 26 Skills are free to download and modify.** You can read or clone this repository without a Skillry account. The Skillry installer uses a free account. Generating new media can cost credits or use your own provider account where supported. Review the quote before authorizing a model call. The requirements and offline options vary by Skill.

## Interactive stories and characters

| Skill & source | What you can make | Example |
|---|---|---|
| [Live2D Character Stage](./skills/bs-live2d-stage/) | Turn one portrait into a character that follows your pointer, blinks and changes expression. | [Try it](https://skillry.dev/skills/bs-live2d-stage) |
| [Chinese Shadow Puppets](./skills/bs-shadow-puppet-stage/) | Rig a paper figure, move its joints and light an interactive stage. | [Try it](https://skillry.dev/skills/bs-shadow-puppet-stage) |
| [Scroll to Bake](./skills/bs-nb3-scroll-recipe/) | Scrub through a recipe by scrolling the page. | [Try it](https://skillry.dev/skills/bs-nb3-scroll-recipe) |
| [Pop-up Storybook](./skills/bs-nb3-paper-pop-up/) | Fold illustrated characters into a book with turnable pages. | [Try it](https://skillry.dev/skills/bs-nb3-paper-pop-up) |
| [Tap-to-Focus Shop](./skills/bs-nb3-focus-shop/) | Tap an object in a still life to bring it into focus and open its product card. | [Try it](https://skillry.dev/skills/bs-nb3-focus-shop) |

## Products and brands

| Skill & source | What you can make | Example |
|---|---|---|
| [Kinetic Product Poster](./skills/bs-nb3-type-in-motion/) | Animate product artwork and type separately. | [Try it](https://skillry.dev/skills/bs-nb3-type-in-motion) |
| [Packaging Slider](./skills/bs-nb3-package-compare/) | Slide between two packages photographed at the same angle. | [Try it](https://skillry.dev/skills/bs-nb3-package-compare) |
| [Outfit Switcher](./skills/bs-nb3-lookbook-switch/) | Compare outfits on the same pose. | [Try it](https://skillry.dev/skills/bs-nb3-lookbook-switch) |
| [Logo Match Cuts](./skills/bs-nb3-logo-match-cuts/) | Cut between nine textures without moving the mark. | [Try it](https://skillry.dev/skills/bs-nb3-logo-match-cuts) |
| [Four-Panel App Story](./skills/bs-nb3-app-comic/) | Explain a product workflow in four illustrated beats. | [Try it](https://skillry.dev/skills/bs-nb3-app-comic) |
| [Multilingual Posters](./skills/bs-nb3-poster-localize-reformat/) | Replace the copy and change the aspect ratio while keeping the artwork. | [Try it](https://skillry.dev/skills/bs-nb3-poster-localize-reformat) |

## Places and motion

| Skill & source | What you can make | Example |
|---|---|---|
| [Day-to-Dusk Panorama](./skills/bs-nb3-panorama-stay/) | Look around a room and switch the lighting. | [Try it](https://skillry.dev/skills/bs-nb3-panorama-stay) |
| [Weather Dial](./skills/bs-nb3-weather-dial/) | Turn a sunny photo into fog and rain with a slider. | [Try it](https://skillry.dev/skills/bs-nb3-weather-dial) |
| [Travel Darkroom](./skills/bs-nb3-travel-darkroom/) | Frame a shot and develop the print in the browser. | [Try it](https://skillry.dev/skills/bs-nb3-travel-darkroom) |
| [2.5D Parallax Film](./skills/bs-layered-parallax-reel/) | Move the camera past the foreground of a single photograph. | [Try it](https://skillry.dev/skills/bs-layered-parallax-reel) |
| [Ink Landscape Film](./skills/bs-nb3-ink-flight/) | Travel through layers of ink scenery in a short title sequence. | [Try it](https://skillry.dev/skills/bs-nb3-ink-flight) |
| [Sketch to 3D Terrain](./skills/bs-nb3-sketch-terrain/) | Paint a landform and orbit the resulting mesh. | [Try it](https://skillry.dev/skills/bs-nb3-sketch-terrain) |

## Objects and illustrations

| Skill & source | What you can make | Example |
|---|---|---|
| [Foil Keepsake](./skills/bs-nb3-foil-keepsake/) | Tilt a collectible card to move the highlight. | [Try it](https://skillry.dev/skills/bs-nb3-foil-keepsake) |
| [Tabletop Stop Motion](./skills/bs-nb3-tabletop-stop-motion/) | Keep the camera fixed as objects move between frames. | [Try it](https://skillry.dev/skills/bs-nb3-tabletop-stop-motion) |
| [Stickers and GIFs](./skills/bs-nb3-sticker-gif-pack/) | Make eight expressions and an animated loop from a pet photo. | [Try it](https://skillry.dev/skills/bs-nb3-sticker-gif-pack) |
| [Editable System Map](./skills/bs-nb3-editable-architecture/) | Turn notes into a diagram with movable boxes and editable labels. | [Try it](https://skillry.dev/skills/bs-nb3-editable-architecture) |

## Games and sound

| Skill & source | What you can make | Example |
|---|---|---|
| [One-Room Treasure Hunt](./skills/bs-nb3-room-of-clues/) | Hide clickable objects in an illustrated room. | [Try it](https://skillry.dev/skills/bs-nb3-room-of-clues) |
| [Twin Turntables](./skills/bs-nb3-twin-turntables/) | Mix two audio clips on a playable record deck. | [Try it](https://skillry.dev/skills/bs-nb3-twin-turntables) |
| [Sprite Platformer](./skills/bs-nb3-sprite-playable-game/) | Run and double-jump through a platform game with your own character. | [Try it](https://skillry.dev/skills/bs-nb3-sprite-playable-game) |
| [Hidden Word Architecture](./skills/bs-nb3-facade-riddle/) | Hide letters in the lines of a building. | [Try it](https://skillry.dev/skills/bs-nb3-facade-riddle) |
| [Pixel Action and Sound](./skills/bs-nb3-sprite-sound/) | Match sound cues to individual sprite frames. | [Try it](https://skillry.dev/skills/bs-nb3-sprite-sound) |

## Files and requirements

Each directory in [skills](./skills/) contains an English `SKILL.md` with the workflow and any scripts, templates and references it needs. Keep the folder together. [catalog.json](./catalog.json) lists every version, path and example. For the full interactive gallery, visit [skillry.dev/nano-banana-3](https://skillry.dev/nano-banana-3).

Check the selected Skill for its runtime requirements. Some use Node.js, Python or FFmpeg. The two character stages run in the browser. The Live2D-style stage is a standalone WebGL renderer and does not require the Cubism SDK.

## Growing an AI Product

Built by the same team behind Skillry: **[BizPeel](https://bizpeel.com/?utm_source=github_nb3&utm_medium=readme&utm_campaign=bizpeel_30d)** tracks verified revenue, traffic sources and growth playbooks for 900+ profitable indie & AI products — plus **1 free MIT Skill packing 9 live-data growth playbooks** for Claude Code, Codex and Cursor.

- **[CreativeClaw ($328.6K / 30d)](https://bizpeel.com/project/creativeclaw?utm_source=github_nb3&utm_medium=readme&utm_campaign=bizpeel_30d)** — How an AI media assistant scaled past $300K monthly revenue
- **[Gomotion AI ($74.7K / 30d)](https://bizpeel.com/project/iker?utm_source=github_nb3&utm_medium=readme&utm_campaign=bizpeel_30d)** — How a prompt-to-motion video app hit $56.4K MRR
- **[AnyAPI ($53.1K / 30d)](https://bizpeel.com/project/anyapi-labs-inc?utm_source=github_nb3&utm_medium=readme&utm_campaign=bizpeel_30d)** — How a unified data API marketplace grew to $53K/mo
- **[Free Growth & SEO Suite (Skillry × BizPeel)](https://skillry.dev/bizpeel?utm_source=github_nb3&utm_medium=readme&utm_campaign=bizpeel_30d)** — 1 free Skill with 9 live-data playbooks for market opportunity, SEO audit, competitor teardown and AI visibility right in your terminal

## License and credits

The Skillry-authored code and instructions are available under the [MIT License](./LICENSE). See [third-party notices](./THIRD_PARTY_NOTICES.md) for the icon credits. The license does not cover external services, brand marks, user uploads or media hosted on other sites. This is an independent Skillry collection.
