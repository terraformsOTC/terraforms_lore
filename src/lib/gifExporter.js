// Encode a notable dream's parcel animation as a GIF via canvas re-render +
// gifenc (ported from Terraform Mandala). See canvasRenderer.js for the
// animation model — this file is the encoder driver.

import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { prepareRenderer, renderFrame, parseBaseFontPx } from './canvasRenderer.js';
import { isOriginStatus } from './originGlyphs.js';

export const DEFAULT_GIF_OPTS = {
  // 2× the iframe's 388×560 outer box. renderFrame scales padding and font
  // size from those reference dimensions, so cell geometry stays correct.
  width: 776,
  height: 1120,
  fps: 12,
  durationSec: 5,
  // Simulated "page time" at frame 0 — past CSS animation delays (up to ~6.9s)
  // so every class is mid-cycle from the start.
  startTimeMs: 8000,
};

// Twitter/X's 15 MB GIF upload limit. Exceeded GIFs are auto-shrunk by reducing
// canvas resolution (duration/fps are never touched).
export const MAX_GIF_BYTES = 15 * 1024 * 1024;

// Preferred floor (1× iframe size) and hard safety floor if an unusually noisy
// parcel still exceeds 15 MB at 1×.
const MIN_GIF_WIDTH = 388;
const HARD_MIN_GIF_WIDTH = 240;

function tick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function encodeGifBlob({
  state,
  heightmap,
  width,
  height,
  fps,
  durationSec,
  startTimeMs,
  onProgress,
}) {
  const totalFrames = Math.max(2, Math.round(fps * durationSec));
  const delay = Math.round(1000 / fps);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  // Sample 4 evenly-spaced frames to build the shared 256-color palette so
  // intermediate interpolated CSS keyframe colors are represented.
  const sampleStride = Math.max(1, Math.floor(totalFrames / 4));
  const sampleBufs = [];
  for (let f = 0; f < totalFrames; f += sampleStride) {
    const timeMs = startTimeMs + (f * 1000) / fps;
    renderFrame(ctx, state, heightmap, timeMs, { width, height });
    sampleBufs.push(new Uint8ClampedArray(ctx.getImageData(0, 0, width, height).data));
  }
  const combined = new Uint8ClampedArray(sampleBufs.reduce((s, b) => s + b.length, 0));
  let off = 0;
  for (const b of sampleBufs) { combined.set(b, off); off += b.length; }
  const palette = quantize(combined, 256);

  const gif = GIFEncoder();

  for (let f = 0; f < totalFrames; f++) {
    const timeMs = startTimeMs + (f * 1000) / fps;
    renderFrame(ctx, state, heightmap, timeMs, { width, height });
    const imgData = ctx.getImageData(0, 0, width, height);
    const indexed = applyPalette(imgData.data, palette);
    gif.writeFrame(indexed, width, height, { palette, delay });
    if (onProgress) onProgress((f + 1) / totalFrames);
    if (f % 4 === 3) await tick();
  }

  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}

/**
 * Export a dream's parcel animation as a GIF, auto-shrinking canvas resolution
 * if the first encode exceeds the 15 MB limit.
 *
 * Accepts either `{ html, isOrigin, heightmap }` or `{ animData, heightmap }`
 * (for parity with Terraform Mandala).
 */
export async function exportGif({
  html: directHtml,
  isOrigin: directOrigin,
  animData,
  heightmap,
  options,
  onProgress,
  onRetry,
}) {
  const html = directHtml ?? animData?.html;
  const isOrigin = directOrigin != null ? Boolean(directOrigin) : isOriginStatus(animData?.status);

  const opts = { ...DEFAULT_GIF_OPTS, ...(options || {}) };
  const { fps, durationSec, startTimeMs } = opts;
  const maxBytes = opts.maxBytes ?? MAX_GIF_BYTES;

  let width = opts.width;
  let height = opts.height;

  const baseFontPx = parseBaseFontPx(html);
  const cellH = (height - 2 * (24 * (height / 560))) / 32;
  const renderFontPx = Math.max(6, Math.round(cellH * (baseFontPx / 16)));
  const state = await prepareRenderer(html, {
    primeFontPx: renderFontPx,
    isOrigin,
    heightmap,
  });

  const MAX_ATTEMPTS = 4;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const blob = await encodeGifBlob({
      state,
      heightmap,
      width,
      height,
      fps,
      durationSec,
      startTimeMs,
      onProgress,
    });

    const withinLimit = blob.size <= maxBytes;
    const atHardFloor = width <= HARD_MIN_GIF_WIDTH;

    if (withinLimit || atHardFloor || attempt === MAX_ATTEMPTS) {
      return { blob, width, height, reducedResolution: attempt > 1 };
    }

    const scale = Math.sqrt(maxBytes / blob.size) * 0.93;
    const floor = width > MIN_GIF_WIDTH ? MIN_GIF_WIDTH : HARD_MIN_GIF_WIDTH;
    width = Math.max(floor, Math.round((width * scale) / 2) * 2);
    height = Math.round((opts.height / opts.width) * width);
    height = Math.round(height / 2) * 2;

    if (onRetry) onRetry({ attempt, width, height, prevSizeKb: Math.round(blob.size / 1024) });
  }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
