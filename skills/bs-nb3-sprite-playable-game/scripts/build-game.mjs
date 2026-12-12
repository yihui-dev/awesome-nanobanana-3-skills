#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './lib/nb3-client.mjs';

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log('Usage: node scripts/build-game.mjs --work <dir> --out <index.html>');
  process.exit(0);
}
const workDir = path.resolve(args.work || './work');
const outHtml = path.resolve(args.out || path.join(workDir, 'index.html'));
const template = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../examples/demo.html');
if (!fs.existsSync(template)) throw new Error('Template examples/demo.html not found');
fs.mkdirSync(path.dirname(outHtml), { recursive: true });
fs.copyFileSync(template, outHtml);
console.log(`Packaged playable HTML5 2D platformer at ${outHtml}`);
