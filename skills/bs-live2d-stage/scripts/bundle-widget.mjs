#!/usr/bin/env node
/**
 * Compiles rig.json + parts/*.png into a single standalone Shadow-DOM Website Mascot script
 * (<character>-widget.js) embeddable in any webpage with 1 <script> tag.
 *
 * Usage:
 *   node scripts/bundle-widget.mjs --rig rig.json --parts-dir parts --out character-widget.js [--demo character-widget-demo.html]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_TEMPLATE = path.resolve(__dirname, '../references/templates/widget-shell.js');

function parseArgs(argv) {
  const opts = {};
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      const v = argv[i + 1];
      if (!v || v.startsWith('--')) opts[k] = true;
      else {
        opts[k] = v;
        i += 1;
      }
    }
  }
  return opts;
}

const opts = parseArgs(process.argv);
if (!opts.rig || !opts['parts-dir'] || !opts.out) {
  console.error(
    'Usage: node scripts/bundle-widget.mjs --rig <rig.json> --parts-dir <dir> --out <character-widget.js> [--demo <demo.html>]'
  );
  process.exit(1);
}

const rigPath = path.resolve(opts.rig);
const partsDir = path.resolve(opts['parts-dir']);
const outPath = path.resolve(opts.out);
const tplPath = path.resolve(opts.template || DEFAULT_TEMPLATE);

const rig = JSON.parse(fs.readFileSync(rigPath, 'utf8'));
const template = fs.readFileSync(tplPath, 'utf8');

if (!template.includes('/*__WIDGET_BUNDLE_DATA__*/null')) {
  throw new Error(`Widget template ${tplPath} missing /*__WIDGET_BUNDLE_DATA__*/null marker`);
}

const textures = {};
let totalAssetBytes = 0;

for (const layer of rig.layers) {
  const fileName = layer.file || `${layer.id}.png`;
  const abs = path.join(partsDir, fileName);
  if (!fs.existsSync(abs)) throw new Error(`Missing layer image: ${abs}`);
  const buf = fs.readFileSync(abs);
  totalAssetBytes += buf.length;
  const ext = path.extname(fileName).toLowerCase();
  const mime = ext === '.webp' ? 'image/webp' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
  textures[layer.id] = `data:${mime};base64,${buf.toString('base64')}`;
}

const payload = {
  schema: 'bs-live2d-stage.v1',
  builtAt: new Date().toISOString(),
  rig,
  textures,
};

const jsOut = template.replace('/*__WIDGET_BUNDLE_DATA__*/null', JSON.stringify(payload));
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, jsOut, 'utf8');

const finalBytes = fs.statSync(outPath).size;
let demoOutPath = null;

if (opts.demo) {
  demoOutPath = path.resolve(opts.demo);
  const relScript = path.relative(path.dirname(demoOutPath), outPath).split(path.sep).join('/');
  const charName = rig.character?.name || 'Mascot';
  const scriptBase = path.basename(outPath);
  const embedSnippet = `<script src="./${scriptBase}" data-side="right" data-width="270" data-greet="Hi there! I am ${charName}, welcome to the site!"></script>`;

  let stageLink = null;
  if (opts.stage) {
    stageLink =
      './' + path.relative(path.dirname(demoOutPath), path.resolve(opts.stage)).split(path.sep).join('/');
  } else if (fs.existsSync(path.dirname(demoOutPath))) {
    const foundStage = fs.readdirSync(path.dirname(demoOutPath)).find((f) => f.endsWith('-live2d-stage.html'));
    if (foundStage) stageLink = `./${foundStage}`;
  }

  const demoHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${charName} - Website Mascot Embed Demo</title>
<style>
  :root { --bg: #0f131b; --card: #171d29; --line: rgba(255,255,255,0.09); --text: #eef2f8; --sub: #94a3b8; --acc: #38bdf8; }
  body.light { --bg: #f6f3ec; --card: #ffffff; --line: rgba(15,23,42,0.10); --text: #181c26; --sub: #526074; --acc: #0284c7; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; background: var(--bg); color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif;
    transition: background 0.2s, color 0.2s;
  }
  .page { max-width: 840px; margin: 0 auto; padding: 48px 28px 120px; }
  .eyebrow {
    display: inline-flex; align-items: center; gap: 7px;
    font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase;
    color: var(--acc); font-weight: 600;
  }
  .eyebrow svg { width: 15px; height: 15px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  h1 { font-size: 36px; margin: 14px 0 12px; line-height: 1.2; letter-spacing: -0.02em; }
  p { color: var(--sub); line-height: 1.68; font-size: 15px; max-width: 660px; }
  .card {
    margin-top: 22px; background: var(--card); border: 1px solid var(--line);
    border-radius: 16px; padding: 22px 24px;
  }
  .card h2 { margin: 0 0 12px; font-size: 16px; display: flex; align-items: center; gap: 8px; }
  .card h2 svg { width: 16px; height: 16px; stroke: var(--acc); fill: none; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  pre {
    margin: 0; padding: 14px 16px; border-radius: 10px;
    background: rgba(0,0,0,0.32); color: #7dd3fc;
    white-space: pre-wrap; word-break: break-all;
    font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 12.5px; line-height: 1.6;
  }
  body.light pre { background: #161c28; }
  .btn-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  button {
    appearance: none; border: 1px solid var(--line); background: transparent; color: var(--text);
    padding: 8px 14px; border-radius: 10px; font-size: 13px; font-weight: 500; cursor: pointer;
    display: inline-flex; align-items: center; gap: 6px;
    transition: border-color 0.15s, background 0.15s;
  }
  button svg { width: 14px; height: 14px; stroke: currentColor; fill: none; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  button:hover { border-color: var(--acc); background: rgba(56,189,248,0.12); }
  button.primary { background: var(--acc); color: #071019; border-color: transparent; font-weight: 600; }
</style>
</head>
<body>
  <main class="page">
    <div class="eyebrow">
      <svg viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>
      <span>WEBSITE MASCOT EMBED DEMO</span>
    </div>
    <h1>${charName} - Drop-In Website Mascot</h1>
    <p>Move your cursor anywhere on the page and the transparent corner mascot follows your gaze in real time. Gently pat the top of her head for blushing hearts, click her cheeks for a puff reaction, or collapse her into a corner portrait badge.</p>

    <div class="card">
      <h2>
        <svg viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
        <span>1-Line Shadow DOM Embed (Zero CSS Collisions)</span>
      </h2>
      <pre id="embed-code"></pre>
      <div class="btn-row">
        <button class="primary" id="btn-copy">
          <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          <span id="copy-label">Copy Embed Snippet</span>
        </button>
        <button id="btn-theme">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
          <span>Toggle Host Light / Dark</span>
        </button>
        <a id="stage-back-link" style="display:none;text-decoration:none;"><button type="button">Back to Full Stage</button></a>
      </div>
    </div>

    <div class="card">
      <h2>
        <svg viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
        <span>Host Website Event Hooks (window.Live2DMascot API)</span>
      </h2>
      <p style="margin-top:0;">Trigger expressions and spoken speech bubbles with automatic AIUEO lip-sync on checkout success, form submits, or AI chat responses:</p>
      <div class="btn-row">
        <button id="ev-spark">Simulate Checkout Success</button>
        <button id="ev-wink">Trigger Playful Wink</button>
        <button id="ev-shy">Trigger Shy Blush</button>
        <button id="ev-pout">Trigger Cheek Puff</button>
        <button id="ev-neutral">Reset Smile</button>
        <button id="ev-collapse">Collapse Badge</button>
        <button id="ev-expand">Expand Mascot</button>
      </div>
    </div>
  </main>

  <script>
    const SNIPPET = ${JSON.stringify(embedSnippet).replace(/<\/script/gi, '<\\/script')};
    const STAGE_LINK = ${JSON.stringify(stageLink)};
    document.getElementById('embed-code').textContent = SNIPPET;
    if (STAGE_LINK) {
      const a = document.getElementById('stage-back-link');
      a.style.display = 'inline-block';
      a.href = STAGE_LINK;
    }
    document.getElementById('btn-copy').onclick = () => {
      navigator.clipboard?.writeText(SNIPPET).catch(() => {});
      const lbl = document.getElementById('copy-label');
      lbl.textContent = 'Copied';
      setTimeout(() => { lbl.textContent = 'Copy Embed Snippet'; }, 1800);
    };
    document.getElementById('btn-theme').onclick = () => document.body.classList.toggle('light');
    document.getElementById('ev-spark').onclick = () => { window.Live2DMascot?.setExpression('spark'); window.Live2DMascot?.say('Starlight charge complete! Thank you for your order!', 4500); };
    document.getElementById('ev-wink').onclick = () => { window.Live2DMascot?.setExpression('wink'); window.Live2DMascot?.say('You found the secret easter-egg trigger!', 3800); };
    document.getElementById('ev-shy').onclick = () => { window.Live2DMascot?.setExpression('shy'); window.Live2DMascot?.say('If you keep staring at me like that, I am going to blush...', 4000); };
    document.getElementById('ev-pout').onclick = () => { window.Live2DMascot?.setExpression('pout'); window.Live2DMascot?.say('Hey, do not ignore me over here in the corner!', 3800); };
    document.getElementById('ev-neutral').onclick = () => window.Live2DMascot?.setExpression('neutral');
    document.getElementById('ev-collapse').onclick = () => window.Live2DMascot?.collapse();
    document.getElementById('ev-expand').onclick = () => window.Live2DMascot?.expand();
  </script>

  <script src="${relScript}" data-side="right" data-width="270"></script>
</body>
</html>`;
  fs.mkdirSync(path.dirname(demoOutPath), { recursive: true });
  fs.writeFileSync(demoOutPath, demoHtml, 'utf8');
}

console.log(
  JSON.stringify(
    {
      widgetJs: outPath,
      demoHtml: demoOutPath,
      character: rig.character?.name || 'Unnamed',
      layers: rig.layers.length,
      rawPngKB: Number((totalAssetBytes / 1024).toFixed(1)),
      widgetSizeMB: Number((finalBytes / (1024 * 1024)).toFixed(2)),
    },
    null,
    2
  )
);
