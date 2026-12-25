// The GIF of a dream draws what its page shows: every cell, against the dream's own on-chain script, and
// every colour, against Chrome. Runs before every build (package.json), so a GIF that drifts from the page
// cannot be deployed. The exporter's files are shared with the mandala site (see gifExporter.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { colorAtTime, prepareRenderer, renderFrame } from '../src/lib/canvasRenderer.js';
import { frameDelay, frameTime, quietestLoop } from '../src/lib/gifTiming.js';
import { mismatches, openParcel } from './helpers/parcelPage.mjs';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const dreams = JSON.parse(read('src/data/dreams.json'));
// What Chrome showed for heights 0-8, by dream and ms after loading (2026-12-25). Newer dreams have none.
const chrome = JSON.parse(read('tests/fixtures/dream-colors.json'));
const TIMES = [8000, 9111, 14400, 20000, 30017, frameTime(170), frameTime(260)];

const open = async (d) => {
  const html = read(`public/dreams/${d.slug}.html`), heightmap = d.rows.join('');
  return { html, heightmap, state: await prepareRenderer(html, { isOrigin: Boolean(d.origin), heightmap }) };
};

test('every cell of every dream GIF is the page\'s', async () => {
  for (const d of dreams) {
    const { html, heightmap, state } = await open(d);
    const { count, first } = mismatches(openParcel(html), renderFrame, state, heightmap, TIMES);
    assert.equal(count, 0, `${d.slug}: ${count} cells differ; the first is ${first}`);
  }
});

test('the colours of every dream GIF are Chrome\'s', async () => {
  for (const d of dreams.filter(({ slug }) => chrome[slug])) {
    const { state } = await open(d);
    for (const [ms, colors] of Object.entries(chrome[d.slug])) colors.forEach((want, h) => {
      const got = colorAtTime('abcdefghi'[h], Number(ms), state);
      assert.ok(got.every((v, i) => Math.abs(v - want[i]) <= 1), `${d.slug} at ${ms} ms, height ${h}: page ${want}, GIF ${got}`);
    });
  }
});

test('one GIF frame for each move of the glyphs, and a loop of four to six seconds', async () => {
  const step = (frame) => Math.floor(0.1 * frameTime(frame) * 0.15);
  for (let f = 0; f < 600; f++) assert.equal(step(f + 1) - step(f), 1);
  assert.equal(frameDelay(0) + frameDelay(1) + frameDelay(2), 200);   // three moves
  for (const d of dreams.slice(0, 8)) {
    const { heightmap, state } = await open(d);
    const loop = quietestLoop(state, heightmap, [4, 6]);
    assert.ok(loop.frames >= 60 && loop.frames <= 90, d.slug);
  }
});
