// Thin Nano Banana 3 generation, editing, and layer-decomposition helper.
// Uses Skillry Credits by default (via ./skillry-media.mjs) with optional FAL_KEY fallback.
import fs from 'node:fs';
import path from 'node:path';
import {
  resolveProvider,
  skillryQuote,
  formatQuoteDisplay,
  skillryGenerate,
} from './skillry-media.mjs';

export function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[k] = true;
      } else {
        args[k] = next;
        i++;
      }
    }
  }
  return args;
}

export function toDataUri(filePathOrUrl) {
  if (/^https?:\/\//i.test(filePathOrUrl) || filePathOrUrl.startsWith('data:')) {
    return filePathOrUrl;
  }
  const abs = path.resolve(filePathOrUrl);
  const ext = path.extname(abs).toLowerCase();
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${fs.readFileSync(abs).toString('base64')}`;
}

async function callFalEndpoint(endpoint, body) {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error('FAL_KEY is required when using --provider fal');
  const res = await fetch(`https://fal.run/${endpoint}`, {
    method: 'POST',
    headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`FAL ${endpoint} HTTP ${res.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

async function downloadFile(url, destPath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buf);
  return destPath;
}

export async function quoteSteps(steps, requestedProvider) {
  const provider = resolveProvider(requestedProvider, { preferSkillry: true });
  if (provider === 'skillry') {
    const quotes = [];
    for (const st of steps) {
      try {
        const q = await skillryQuote({
          kind: 'image',
          model: 'nano-banana-3',
          resolution: st.resolution || '2K',
          prompt: st.prompt || st.label,
        });
        quotes.push({ step: st.label, display: formatQuoteDisplay(q), raw: q });
      } catch (err) {
        quotes.push({ step: st.label, note: `Quote fallback (${err.message})`, model: 'nano-banana-3' });
      }
    }
    return { provider, steps: quotes };
  }
  return {
    provider: 'fal',
    note: 'Billed directly to your FAL_KEY account (no Skillry credits spent).',
    steps: steps.map((s) => ({ step: s.label, endpoint: s.falEndpoint || 'fal-ai/nano-banana-3' })),
  };
}

export async function runImageStep({ provider: reqProvider, mode, prompt, imageUrls, aspectRatio, resolution, background, numLayers, outPath, runId, stepName }) {
  const provider = resolveProvider(reqProvider, { preferSkillry: true });
  if (provider === 'fal') {
    if (mode === 'decompose') {
      const data = await callFalEndpoint('fal-ai/nano-banana-3/layer-decomposition', {
        image_url: toDataUri(imageUrls[0]),
        num_layers: numLayers || 5,
        output_format: 'png',
      });
      const files = [];
      for (let i = 0; i < (data.images || []).length; i++) {
        const dest = path.join(outPath, `raw_layer_${i}.png`);
        await downloadFile(data.images[i].url, dest);
        files.push(dest);
      }
      return files;
    }
    const endpoint = mode === 'edit' ? 'fal-ai/nano-banana-3/edit' : 'fal-ai/nano-banana-3';
    const payload = {
      prompt,
      aspect_ratio: aspectRatio || '16:9',
      resolution: resolution || '2K',
      output_format: 'png',
      thinking_level: 'high',
    };
    if (background === 'transparent') payload.background = 'transparent';
    if (mode === 'edit') payload.image_urls = imageUrls.map(toDataUri);
    const data = await callFalEndpoint(endpoint, payload);
    const url = data.images?.[0]?.url;
    if (!url) throw new Error(`No image returned from ${endpoint}`);
    await downloadFile(url, outPath);
    return [outPath];
  }

  // Default Skillry Credits route via official adapter
  const res = await skillryGenerate({
    kind: 'image',
    model: 'nano-banana-3',
    prompt,
    resolution: resolution || '2K',
    aspectRatio: aspectRatio || '16:9',
    background,
    referenceImages: imageUrls,
    mode,
    numLayers,
    runId,
    step: stepName,
    outputPath: outPath,
  });
  return Array.isArray(res?.files) ? res.files : [outPath];
}
