#!/usr/bin/env node
/**
 * Step 1: Automatic Element Decomposition using Nano Banana 3.
 *
 * Follows the Skillry Option A provider contract:
 *   - Default: --provider skillry (supports --quote-only, --run-id, --step)
 *   - Optional: --provider fal (uses FAL_KEY directly on google/nano-banana-3/layer-decomposition)
 *
 * Outputs clean back-to-front PNG layers, restacked verification image,
 * visual checkerboard contact sheet, and editable composition-plan.json for Step 2.
 */
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  formatQuoteDisplay,
  inspectImageDimensions,
  resolveProvider,
  sha256Hex,
  skillryDownload,
  skillryPollUntilDone,
  skillryQuote,
  skillrySubmit,
} from './lib/skillry-media.mjs';

const VALID_DURATIONS = new Set([8, 12, 15]);
const VALID_PRESETS = new Set([
  'dolly-orbit',
  'push-pan',
  'dramatic-tilt',
  'explode-to-parallax',
]);
const VALID_PARTICLES = new Set([
  'auto',
  'sakura',
  'embers',
  'rain-sparks',
  'dust',
  'none',
]);

function parseArgs(argv) {
  const opts = {
    image: '',
    generatePrompt: '',
    out: '',
    aspectRatio: 'auto',
    resolution: '2K',
    numLayers: 4,
    layers: [],
    prompt: '',
    duration: 12,
    preset: 'dolly-orbit',
    particles: 'dust',
    provider: 'auto',
    quoteOnly: false,
    runId: process.env.SKILLRY_RUN_ID || '',
    step: 'decompose-layers',
    sfxPrompt: '',
    sfxDuration: 0,
    seed: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--image') opts.image = next();
    else if (a === '--generate-prompt') opts.generatePrompt = next();
    else if (a === '--out') opts.out = next();
    else if (a === '--aspect-ratio') opts.aspectRatio = next();
    else if (a === '--resolution') opts.resolution = next();
    else if (a === '--num-layers') opts.numLayers = Number(next());
    else if (a === '--layers' || a === '--layer') opts.layers.push(next());
    else if (a === '--prompt') opts.prompt = next();
    else if (a === '--duration') opts.duration = Number(next());
    else if (a === '--preset') opts.preset = next();
    else if (a === '--particles') opts.particles = next();
    else if (a === '--provider') opts.provider = next();
    else if (a === '--quote-only') opts.quoteOnly = true;
    else if (a === '--run-id') opts.runId = next();
    else if (a === '--step') opts.step = next();
    else if (a === '--sfx-prompt') opts.sfxPrompt = next();
    else if (a === '--sfx-duration') opts.sfxDuration = Number(next());
    else if (a === '--seed') opts.seed = Number(next());
    else if (a === '--help' || a === '-h') {
      printUsage();
      process.exit(0);
    }
  }
  return opts;
}

function printUsage() {
  console.log(`Usage:
  node scripts/decompose.mjs --image <path-or-url> --out <project-dir> [options]

Options:
  --image <path|url>           Source still image to decompose (required unless --generate-prompt)
  --generate-prompt <text>     Optional: generate a fresh 2K still first, then decompose
  --out <dir>                  Project output directory (required)
  --aspect-ratio <ratio>       auto | 9:16 | 16:9 | 4:5 | 3:4 | 1:1 (default: auto)
  --resolution <tier>          1K | 2K | 4K (default: 2K)
  --num-layers <3-6>           Layer count when --layers is omitted (default: 4)
  --layers <desc>              Repeatable ordered layer description (3 to 6 items)
  --prompt <text>              Optional extra decomposition guidance
  --duration <8|12|15>         Target video duration in seconds for Step 2 plan (default: 12)
  --preset <name>              dolly-orbit | push-pan | dramatic-tilt | explode-to-parallax
  --particles <name>           auto | sakura | embers | rain-sparks | dust | none
  --sfx-prompt <text>          Optional ambient SFX prompt (ElevenLabs SFX v3)
  --sfx-duration <sec>         SFX duration in seconds, 0.5-30s (default: matches --duration)
  --provider <auto|skillry|fal> Execution route (default: auto -> Skillry first)
  --quote-only                 Retrieve Skillry credit quote without submitting
  --run-id <uuid>              Confirmed Skillry run ID for budgeted execution
  --step <label>               Step label recorded in Skillry run telemetry
  --seed <int>                 Optional random seed`);
}

function inferAspectRatio(width, height) {
  if (!width || !height) return '16:9';
  const r = width / height;
  const candidates = [
    ['9:16', 9 / 16],
    ['3:4', 3 / 4],
    ['4:5', 4 / 5],
    ['1:1', 1.0],
    ['4:3', 4 / 3],
    ['16:9', 16 / 9],
  ];
  let best = '16:9';
  let bestDiff = Infinity;
  for (const [label, val] of candidates) {
    const diff = Math.abs(r - val);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = label;
    }
  }
  return best;
}

function targetOutputDims(aspectRatio) {
  const map = {
    '9:16': [1080, 1920],
    '16:9': [1920, 1080],
    '4:5': [1080, 1350],
    '3:4': [1080, 1440],
    '4:3': [1440, 1080],
    '1:1': [1080, 1080],
  };
  return map[aspectRatio] || [1920, 1080];
}

function readLedger(ledgerPath) {
  if (!fs.existsSync(ledgerPath)) return { jobs: {} };
  try {
    return JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
  } catch {
    return { jobs: {} };
  }
}

function writeLedger(ledgerPath, ledger) {
  fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
  fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2));
}

async function falRequest(url, falKey, payload = null, method = 'GET') {
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Key ${falKey}`,
      'Content-Type': 'application/json',
      'User-Agent': 'bs-layered-parallax-reel/1.0',
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`FAL HTTP ${res.status} (${url}): ${text.slice(0, 400)}`);
  }
  return JSON.parse(text);
}

async function runFalQueueIdempotent({ endpoint, payload, ledgerPath, jobKey, falKey }) {
  const ledger = readLedger(ledgerPath);
  const fingerprint = sha256Hex(JSON.stringify({ endpoint, payload }));
  let entry = ledger.jobs[jobKey];

  if (entry && entry.fingerprint === fingerprint && entry.status === 'COMPLETED' && entry.result) {
    console.log(`[${jobKey}] Reusing completed cached result from ledger.`);
    return entry.result;
  }

  if (!entry || entry.fingerprint !== fingerprint || !entry.statusUrl) {
    const submitUrl = `https://queue.fal.run/${endpoint}`;
    console.log(`[${jobKey}] Submitting to ${endpoint}...`);
    const sub = await falRequest(submitUrl, falKey, payload, 'POST');
    entry = {
      jobKey,
      endpoint,
      fingerprint,
      requestId: sub.request_id || randomUUID(),
      statusUrl: sub.status_url,
      responseUrl: sub.response_url,
      status: 'IN_QUEUE',
      submittedAt: new Date().toISOString(),
    };
    ledger.jobs[jobKey] = entry;
    writeLedger(ledgerPath, ledger);
  } else {
    console.log(`[${jobKey}] Resuming existing FAL task ${entry.requestId} (no duplicate submission)...`);
  }

  const started = Date.now();
  while (true) {
    const st = await falRequest(entry.statusUrl, falKey, null, 'GET');
    entry.status = st.status;
    if (st.status === 'COMPLETED') {
      const result = await falRequest(entry.responseUrl, falKey, null, 'GET');
      entry.result = result;
      entry.completedAt = new Date().toISOString();
      ledger.jobs[jobKey] = entry;
      writeLedger(ledgerPath, ledger);
      console.log(`[${jobKey}] Completed in ${((Date.now() - started) / 1000).toFixed(1)}s.`);
      return result;
    }
    if (st.status === 'FAILED' || st.status === 'CANCELLED') {
      ledger.jobs[jobKey] = entry;
      writeLedger(ledgerPath, ledger);
      throw new Error(`[${jobKey}] Task failed (will not auto-retry): ${JSON.stringify(st).slice(0, 400)}`);
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
}

async function downloadToFile(url, dstPath) {
  fs.mkdirSync(path.dirname(dstPath), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dstPath, buf);
  return buf;
}

function fileToDataUri(filePath) {
  const bytes = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime =
    ext === '.jpg' || ext === '.jpeg'
      ? 'image/jpeg'
      : ext === '.webp'
        ? 'image/webp'
        : 'image/png';
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

function normalizeLayersAndBuildPlan({
  projectDir,
  origPath,
  rawLayerPaths,
  layerDescriptions,
  aspectRatio,
  duration,
  preset,
  particles,
  audioPath,
}) {
  const [outW, outH] = targetOutputDims(aspectRatio);
  const pyCode = `
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

cfg = json.loads(sys.argv[1])
orig = Image.open(cfg["origPath"]).convert("RGBA")
ow, oh = orig.size
raw_paths = cfg["rawLayerPaths"]
descs = cfg["layerDescriptions"]

items = []
for idx, p in enumerate(raw_paths):
    im = Image.open(p).convert("RGBA")
    if im.size != (ow, oh):
        im = im.resize((ow, oh), Image.Resampling.LANCZOS)
    arr = np.array(im, dtype=np.uint8)
    cov = float((arr[:, :, 3] > 20).mean())
    items.append((idx, p, im, cov))

# Detect opaque background plate (some endpoints place background at the last index)
bg_idx = max(range(len(items)), key=lambda i: items[i][3])
ordered = [items[bg_idx]] + [items[i] for i in range(len(items)) if i != bg_idx]

layers_dir = os.path.join(cfg["projectDir"], "layers")
os.makedirs(layers_dir, exist_ok=True)

role_names = ["background", "far-midground", "midground", "foreground", "overlay", "accent"]
n = len(ordered)
z_presets = {
    3: [-0.54, 0.0, 0.34],
    4: [-0.58, -0.22, 0.04, 0.36],
    5: [-0.60, -0.30, -0.02, 0.22, 0.42],
    6: [-0.62, -0.36, -0.12, 0.10, 0.28, 0.44],
}.get(n, [round(-0.58 + 0.96 * i / max(1, n - 1), 3) for i in range(n)])

comp = Image.new("RGBA", (ow, oh), (0, 0, 0, 255))
plan_layers = []
saved_imgs = []

for zi, (_, _, im, cov) in enumerate(ordered):
    role = "background" if zi == 0 else (role_names[zi] if zi < len(role_names) else f"layer-{zi}")
    fname = f"{zi:02d}-{role}.png"
    dst = os.path.join(layers_dir, fname)
    im.save(dst)
    comp = Image.alpha_composite(comp, im)
    saved_imgs.append((fname, im, cov))
    desc = descs[zi] if zi < len(descs) else role.replace("-", " ").title()
    is_fg = (zi == n - 1 and n >= 3)
    plan_layers.append({
        "index": zi,
        "id": role,
        "file": fname,
        "role": role,
        "label": f"L{zi} {role.replace('-', ' ').upper()}",
        "description": desc,
        "alphaCoverage": round(cov * 100.0, 1),
        "enabled": True,
        "zDepth": z_presets[zi],
        "overscan": 1.15 if (zi == 0 or is_fg) else 1.12,
        "blur": 1.6 if is_fg else 0.0,
        "swayDeg": 0.7 if is_fg else 0.0,
        "opacity": 1.0,
    })

restacked_path = os.path.join(layers_dir, "restacked.png")
comp.save(restacked_path)
mae = float(np.mean(np.abs(np.array(orig, dtype=np.float32)[:, :, :3] - np.array(comp, dtype=np.float32)[:, :, :3])))

# Build visual checkerboard contact sheet
tw = 360
th = int(tw * oh / ow)
yy, xx = np.mgrid[0:th, 0:tw]
board = ((xx // 14 + yy // 14) % 2 == 0)
gray = np.where(board, 224, 188).astype(np.uint8)
checker = Image.fromarray(np.stack([gray, gray, gray], axis=-1), "RGB").convert("RGBA")

panels = [("ORIGINAL", orig), (f"RESTACKED (MAE {mae:.1f})", comp)]
for zi, (fname, im, cov) in enumerate(saved_imgs):
    panels.append((f"L{zi} {fname} ({cov*100:.0f}%)", im))

cols = min(4, len(panels))
rows = (len(panels) + cols - 1) // cols
pad, hdr = 16, 34
grid = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + hdr + pad) + pad), (20, 22, 27))
draw = ImageDraw.Draw(grid)
font = None
for fp in ["/System/Library/Fonts/SFNSMono.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]:
    if os.path.exists(fp):
        try:
            font = ImageFont.truetype(fp, 15)
            break
        except Exception:
            pass
if font is None:
    font = ImageFont.load_default()

for idx, (label, im) in enumerate(panels):
    r, c = divmod(idx, cols)
    x = pad + c * (tw + pad)
    y = pad + r * (th + hdr + pad)
    thumb = im.resize((tw, th), Image.Resampling.LANCZOS)
    tile = Image.alpha_composite(checker, thumb).convert("RGB")
    grid.paste(tile, (x, y + hdr))
    draw.text((x + 6, y + 8), label[:32], fill=(242, 244, 248), font=font)

sheet_path = os.path.join(layers_dir, "contact-sheet.png")
grid.save(sheet_path)

plan = {
    "schemaVersion": 1,
    "sourceImage": os.path.relpath(cfg["origPath"], layers_dir),
    "aspectRatio": cfg["aspectRatio"],
    "outputWidth": cfg["outW"],
    "outputHeight": cfg["outH"],
    "duration": cfg["duration"],
    "fps": 60,
    "cameraPreset": cfg["preset"],
    "depthStrength": "cinematic",
    "particles": cfg["particles"],
    "introReveal": cfg["preset"] == "explode-to-parallax",
    "showHud": False,
    "hudLabel": "",
    "audioPath": os.path.relpath(cfg["audioPath"], layers_dir) if cfg["audioPath"] else "",
    "audioVolume": 0.85,
    "registrationMae": round(mae, 2),
    "layers": plan_layers,
}
plan_path = os.path.join(layers_dir, "composition-plan.json")
with open(plan_path, "w", encoding="utf-8") as f:
    json.dump(plan, f, indent=2)

print(json.dumps({
    "planPath": plan_path,
    "contactSheet": sheet_path,
    "restackedPath": restacked_path,
    "registrationMae": round(mae, 2),
    "layers": [os.path.join(layers_dir, x["file"]) for x in plan_layers],
}))
`;
  const payload = JSON.stringify({
    projectDir,
    origPath,
    rawLayerPaths,
    layerDescriptions,
    aspectRatio,
    outW,
    outH,
    duration,
    preset,
    particles,
    audioPath,
  });
  const proc = spawnSync('python3', ['-c', pyCode, payload], { encoding: 'utf8' });
  if (proc.status !== 0) {
    throw new Error(`Layer normalization failed:\n${proc.stderr || proc.stdout}`);
  }
  return JSON.parse(proc.stdout.trim());
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.out) {
    throw new Error('Missing required --out <project-dir>.');
  }
  if (!opts.image && !opts.generatePrompt) {
    throw new Error('Provide either --image <path-or-url> or --generate-prompt "<text>".');
  }
  if (!VALID_DURATIONS.has(opts.duration)) {
    throw new Error(`Invalid --duration ${opts.duration}. Choose 8, 12, or 15.`);
  }
  if (!VALID_PRESETS.has(opts.preset)) {
    throw new Error(`Invalid --preset "${opts.preset}".`);
  }
  if (!VALID_PARTICLES.has(opts.particles)) {
    throw new Error(`Invalid --particles "${opts.particles}".`);
  }

  const projectDir = path.resolve(opts.out);
  const artifactsDir = path.join(projectDir, 'artifacts');
  const rawLayersDir = path.join(artifactsDir, 'raw-layers');
  const ledgerPath = path.join(artifactsDir, 'decompose-ledger.json');
  fs.mkdirSync(rawLayersDir, { recursive: true });

  const provider = resolveProvider(opts.provider, { allowCodex: false });
  const origPath = path.join(projectDir, 'original.png');

  // Skillry quote-only path (free, zero charge)
  if (provider === 'skillry' && opts.quoteOnly) {
    const quote = await skillryQuote({
      model: 'nano-banana-3-layer-decomposition',
      modality: 'image',
      input: {
        resolution: opts.resolution,
        aspect_ratio: opts.aspectRatio,
        num_layers: opts.layers.length || opts.numLayers,
      },
    });
    const display = formatQuoteDisplay(quote);
    console.log(JSON.stringify({ provider: 'skillry', quoteOnly: true, quote, display }, null, 2));
    return;
  }

  // Skillry budgeted execution path
  if (provider === 'skillry') {
    if (!opts.runId) {
      const quote = await skillryQuote({
        model: 'nano-banana-3-layer-decomposition',
        modality: 'image',
        input: {
          resolution: opts.resolution,
          aspect_ratio: opts.aspectRatio,
          num_layers: opts.layers.length || opts.numLayers,
        },
      });
      const display = formatQuoteDisplay(quote);
      console.log(
        JSON.stringify(
          {
            status: 'confirmation_required',
            message: `Quote retrieved (${display.userMessage}). Confirm the budget in chat, create a budgeted run with skillry run start, and re-run with --run-id <uuid>.`,
            quote,
            display,
          },
          null,
          2
        )
      );
      return;
    }

    const imageInput = opts.image.startsWith('http')
      ? opts.image
      : fileToDataUri(path.resolve(opts.image));
    if (!opts.image.startsWith('http')) {
      fs.copyFileSync(path.resolve(opts.image), origPath);
    } else {
      await downloadToFile(opts.image, origPath);
    }
    const origBytes = fs.readFileSync(origPath);
    const dims = inspectImageDimensions(origBytes);
    const aspectRatio =
      opts.aspectRatio === 'auto' && dims
        ? inferAspectRatio(dims.width, dims.height)
        : opts.aspectRatio === 'auto'
          ? '16:9'
          : opts.aspectRatio;

    const handle = await skillrySubmit({
      model: 'nano-banana-3-layer-decomposition',
      modality: 'image',
      runId: opts.runId,
      stepLabel: opts.step,
      input: {
        image_url: imageInput,
        aspect_ratio: aspectRatio,
        resolution: opts.resolution,
        thinking_level: 'high',
        ...(opts.layers.length >= 3 ? { layers: opts.layers } : { num_layers: opts.numLayers }),
        ...(opts.prompt ? { prompt: opts.prompt } : {}),
      },
    });
    const settled = await skillryPollUntilDone(handle);
    const urls = (settled?.output?.layers || settled?.layers || []).map((x) => x.url).filter(Boolean);
    if (urls.length === 0) {
      const dl = await skillryDownload(handle);
      throw new Error(`Unexpected Skillry response shape (no layers array): ${JSON.stringify(dl).slice(0, 300)}`);
    }
    const rawLayerPaths = [];
    for (let i = 0; i < urls.length; i += 1) {
      const lp = path.join(rawLayersDir, `raw_${i}.png`);
      await downloadToFile(urls[i], lp);
      rawLayerPaths.push(lp);
    }
    const summary = normalizeLayersAndBuildPlan({
      projectDir,
      origPath,
      rawLayerPaths,
      layerDescriptions: opts.layers,
      aspectRatio,
      duration: opts.duration,
      preset: opts.preset,
      particles: opts.particles,
      audioPath: '',
    });
    console.log(JSON.stringify({ provider: 'skillry', aspectRatio, ...summary }, null, 2));
    return;
  }

  // FAL direct provider path (--provider fal with user's FAL_KEY)
  const falKey = String(process.env.FAL_KEY || '').trim();
  if (!falKey) {
    throw new Error('FAL_KEY environment variable is required when using --provider fal.');
  }

  let sourceUrl = '';
  let aspectRatio = opts.aspectRatio;

  if (opts.generatePrompt) {
    const genAspect = aspectRatio === 'auto' ? '9:16' : aspectRatio;
    const genPayload = {
      prompt: opts.generatePrompt,
      aspect_ratio: genAspect,
      resolution: opts.resolution,
      output_format: 'png',
      thinking_level: 'high',
      num_images: 1,
      ...(opts.seed !== null ? { seed: opts.seed } : {}),
    };
    const genRes = await runFalQueueIdempotent({
      endpoint: 'google/nano-banana-3',
      payload: genPayload,
      ledgerPath,
      jobKey: 'generate-source',
      falKey,
    });
    sourceUrl = genRes.images[0].url;
    await downloadToFile(sourceUrl, origPath);
    aspectRatio = genAspect;
  } else if (/^https?:\/\//i.test(opts.image)) {
    sourceUrl = opts.image;
    await downloadToFile(sourceUrl, origPath);
    if (aspectRatio === 'auto') {
      const dims = inspectImageDimensions(fs.readFileSync(origPath));
      aspectRatio = dims ? inferAspectRatio(dims.width, dims.height) : '16:9';
    }
  } else {
    const srcAbs = path.resolve(opts.image);
    if (srcAbs !== origPath) {
      fs.copyFileSync(srcAbs, origPath);
    }
    sourceUrl = fileToDataUri(origPath);
    if (aspectRatio === 'auto') {
      const dims = inspectImageDimensions(fs.readFileSync(origPath));
      aspectRatio = dims ? inferAspectRatio(dims.width, dims.height) : '16:9';
    }
  }

  const decompPayload = {
    image_url: sourceUrl,
    aspect_ratio: aspectRatio,
    resolution: opts.resolution,
    thinking_level: 'high',
    ...(opts.layers.length >= 3 ? { layers: opts.layers } : { num_layers: opts.numLayers }),
    ...(opts.prompt ? { prompt: opts.prompt } : {}),
    ...(opts.seed !== null ? { seed: opts.seed } : {}),
  };
  const decompRes = await runFalQueueIdempotent({
    endpoint: 'google/nano-banana-3/layer-decomposition',
    payload: decompPayload,
    ledgerPath,
    jobKey: 'decompose-layers',
    falKey,
  });

  const rawLayerPaths = [];
  for (let i = 0; i < decompRes.layers.length; i += 1) {
    const lp = path.join(rawLayersDir, `raw_${i}.png`);
    await downloadToFile(decompRes.layers[i].url, lp);
    rawLayerPaths.push(lp);
  }

  // Optional ambient SFX generation via ElevenLabs SFX v3 on FAL
  let audioPath = '';
  if (opts.sfxPrompt) {
    const sfxDur = Math.max(0.5, Math.min(30, opts.sfxDuration || opts.duration));
    const sfxRes = await runFalQueueIdempotent({
      endpoint: 'elevenlabs/sound-effects/v3',
      payload: {
        text: opts.sfxPrompt,
        duration_seconds: sfxDur,
        prompt_influence: 0.45,
      },
      ledgerPath,
      jobKey: 'ambient-sfx',
      falKey,
    });
    audioPath = path.join(projectDir, 'audio', 'ambient.mp3');
    await downloadToFile(sfxRes.audio.url, audioPath);
  }

  const summary = normalizeLayersAndBuildPlan({
    projectDir,
    origPath,
    rawLayerPaths,
    layerDescriptions: opts.layers,
    aspectRatio,
    duration: opts.duration,
    preset: opts.preset,
    particles: opts.particles,
    audioPath,
  });

  console.log(
    JSON.stringify(
      {
        provider: 'fal',
        projectDir,
        originalImage: origPath,
        aspectRatio,
        audioPath: audioPath || null,
        ...summary,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
