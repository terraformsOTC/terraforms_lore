'use client';

import { useState } from 'react';

// The encoder (gifenc + gifExporter) loads on the first export, not with the page.
const loadExporter = () => import('@/lib/gifExporter');

export default function ExportGifButton({ slug, tokenId, heightmap, isOrigin = false }) {
  const [phase, setPhase] = useState('idle');
  const [progress, setProgress] = useState(0);
  const [sizeLabel, setSizeLabel] = useState(null);
  const [error, setError] = useState(null);

  const onClick = async () => {
    if (!slug || !heightmap) return;
    setPhase('encoding');
    setProgress(0);
    setSizeLabel(null);
    setError(null);
    try {
      const [res, { exportGif, downloadBlob }] = await Promise.all([
        fetch(`/dreams/${slug}.html`),
        loadExporter(),
      ]);
      if (!res.ok) throw new Error(`failed to load dream render (HTTP ${res.status})`);
      const html = await res.text();
      const result = await exportGif({
        animData: { html, status: isOrigin ? 4 : 2 },
        heightmap,
        options: { seconds: [4, 6] },
        onProgress: (p) => setProgress(p),
        onRetry: () => {
          // The first pass measured the dream; this one aims just under 15 MB.
          setPhase('fitting');
          setProgress(0);
        },
      });
      const { blob } = result;
      setSizeLabel(`${(blob.size / 1e6).toFixed(1)} MB`);
      downloadBlob(blob, `dream-${slug || tokenId || 'export'}.gif`);
      setPhase('done');
    } catch (err) {
      setError(err?.message || 'gif export failed');
      setPhase('error');
    }
  };

  const busy = phase === 'encoding' || phase === 'fitting';

  let label;
  if (phase === 'encoding') {
    label = `[encoding ${Math.round(progress * 100)}%…]`;
  } else if (phase === 'fitting') {
    label = `[fitting to 15 MB ${Math.round(progress * 100)}%…]`;
  } else if (phase === 'done') {
    label = `[export gif — last: ${sizeLabel || ''}]`;
  } else {
    label = '[export gif]';
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        className="btn-primary btn-sm text-xs"
        onClick={onClick}
        disabled={busy || !slug || !heightmap}
      >
        {label}
      </button>
      {error && (
        <p className="text-xs" style={{ color: '#f87171' }}>{error}</p>
      )}
    </div>
  );
}
