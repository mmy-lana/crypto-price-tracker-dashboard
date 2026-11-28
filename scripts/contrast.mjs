#!/usr/bin/env node
/**
 * Palette contrast gate.
 *
 * Reads the `--color-*` tokens out of src/assets/styles/index.css — the file
 * Tailwind actually compiles — and measures every pair the UI relies on. Exits
 * non-zero on any failure, so a token edit that breaks legibility fails a
 * command instead of quietly shipping.
 *
 * Run: npm run contrast
 */
import fs from 'node:fs';
import path from 'node:path';

const CSS_PATH = path.join(process.cwd(), 'src/assets/styles/index.css');

function readTokens() {
  const css = fs.readFileSync(CSS_PATH, 'utf8');
  const tokens = new Map();
  const pattern = /--color-([a-z-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g;
  let match;
  while ((match = pattern.exec(css)) !== null) {
    tokens.set(match[1], match[2].toLowerCase());
  }
  return tokens;
}

function toRgb(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

function luminance([r, g, b]) {
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a, b) {
  const la = luminance(toRgb(a));
  const lb = luminance(toRgb(b));
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

const tokens = readTokens();
const missing = new Set();

function color(name) {
  const value = tokens.get(name);
  if (!value) {
    missing.add(name);
    return '#000000';
  }
  return value;
}

/** Text and UI pairs that must hold, with the surface each is painted on. */
const PAIRS = [
  // body text
  ['ink / canvas', 'ink', 'canvas', 4.5],
  ['ink / surface', 'ink', 'surface', 4.5],
  ['ink / elevated', 'ink', 'elevated', 4.5],
  ['muted / canvas', 'muted', 'canvas', 4.5],
  ['muted / surface', 'muted', 'surface', 4.5],
  ['muted / elevated', 'muted', 'elevated', 4.5],
  ['faint / surface', 'faint', 'surface', 4.5],
  ['faint / elevated', 'faint', 'elevated', 4.5],
  // accent + state text
  ['accent / surface', 'accent', 'surface', 4.5],
  ['accent-ink / surface', 'accent-ink', 'surface', 4.5],
  ['accent-ink / elevated', 'accent-ink', 'elevated', 4.5],
  ['up / surface', 'up', 'surface', 4.5],
  ['down / surface', 'down', 'surface', 4.5],
  ['warn-ink / warn-surface', 'warn-ink', 'warn-surface', 4.5],
  // solid fills with white text
  ['white / accent-solid', 'white', 'accent-solid', 4.5],
  ['white / accent-solid-hover', 'white', 'accent-solid-hover', 4.5],
  ['white / accent-solid-active', 'white', 'accent-solid-active', 4.5],
  ['white / up-solid', 'white', 'up-solid', 4.5],
  ['white / down-solid', 'white', 'down-solid', 4.5],
  // non-text UI boundaries and focus
  ['focus / canvas', 'focus', 'canvas', 3],
  ['focus / surface', 'focus', 'surface', 3],
  ['accent-ink / canvas', 'accent-ink', 'canvas', 3],
  ['up / canvas', 'up', 'canvas', 3],
  ['down / canvas', 'down', 'canvas', 3],
  ['warn / surface', 'warn', 'surface', 3],
  ['warn / canvas', 'warn', 'canvas', 3],
];

const WHITE = '#ffffff';

function swatch(name) {
  return name === 'white' ? WHITE : color(name);
}

let failures = 0;
const rows = [];

for (const [label, fg, bg, minimum] of PAIRS) {
  const ratio = contrast(swatch(fg), swatch(bg));
  const pass = ratio >= minimum;
  if (!pass) failures += 1;
  rows.push({ label, ratio, minimum, pass });
}

const width = Math.max(...rows.map((row) => row.label.length));
for (const row of rows) {
  const ratio = row.ratio.toFixed(2).padStart(5);
  const min = `${row.minimum.toFixed(1)}:1`;
  console.log(`${row.pass ? 'PASS' : 'FAIL'}  ${row.label.padEnd(width)}  ${ratio}:1  (min ${min})`);
}

if (missing.size > 0) {
  console.error(`\nUnknown token(s): ${[...missing].join(', ')}`);
  process.exit(1);
}

if (failures > 0) {
  console.error(`\n${failures} contrast pair(s) below target.`);
  process.exit(1);
}

console.log(`\nAll ${rows.length} pairs pass.`);
