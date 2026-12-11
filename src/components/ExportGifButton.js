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
        html,
        isOrigin,
        heightmap,
        onProgress: (p) => setProgress(p),
        onRetry: () => {
          // First encode was over 15 MB — a smaller pass is starting.
          setPhase('retrying');
          setProgress(0);
        },
      });
      const { blob } = result;
      const kb = Math.round(blob.size / 1024);
      setSizeLabel(kb >= 1024 ? `${(blob.size / (1024 * 1024)).toFixed(1)}mb` : `${kb}kb`);
      downloadBlob(blob, `dream-${slug || tokenId || 'export'}.gif`);
      setPhase('done');
    } catch (err) {
      setError(err?.message || 'gif export failed');
      setPhase('error');
    }
  };

  const busy = phase === 'encoding' || phase === 'retrying';

  let label;
  if (phase === 'encoding') {
    label = `[encoding ${Math.round(progress * 100)}%…]`;
  } else if (phase === 'retrying') {
    label = `[reducing size — re-encoding ${Math.round(progress * 100)}%…]`;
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
