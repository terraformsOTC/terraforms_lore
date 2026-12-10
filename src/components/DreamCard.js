'use client';

import Link from 'next/link';
import { useState } from 'react';

// A gallery card: a still of the render (public/dreams/<id>.webp, from
// scripts/dream-posters.py) that plays the live render only while a mouse is over
// it or it has keyboard focus, so a page of cards doesn't run a dozen animations.
export default function DreamCard({ slug, tokenId, title, date, dreamer, selfReferential }) {
  const [playing, setPlaying] = useState(false);
  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' };

  return (
    <Link
      href={`/dreams/${slug}`}
      className="card-border p-4 block dream-card"
      style={{ color: 'inherit' }}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPlaying(true)}
      onPointerLeave={() => setPlaying(false)}
      onFocus={() => setPlaying(true)}
      onBlur={() => setPlaying(false)}
    >
      <div className="bg-placeholder" style={{ position: 'relative', width: '100%', aspectRatio: '388 / 560' }}>
        <img src={`/dreams/${slug}.webp`} alt={`${title}, dreamt on parcel #${tokenId}`} loading="lazy" decoding="async" style={fill} />
        {playing && (
          <iframe
            src={`/dreams/${slug}.html`}
            title={`${title}, playing`}
            scrolling="no"
            sandbox="allow-scripts"
            tabIndex={-1}
            aria-hidden="true"
            style={{ ...fill, border: 'none', pointerEvents: 'none' }}
          />
        )}
      </div>
      <div className="flex items-start justify-between gap-2 mt-3">
        <p className="text-sm">{title}</p>
        {selfReferential && (
          <span
            className="text-xs px-1 shrink-0"
            style={{ color: '#34d399', border: '1px solid rgba(52, 211, 153, 0.45)' }}
            title="References the zone of the parcel it was dreamt on"
          >
            self-referential
          </span>
        )}
      </div>
      <p className="text-xs mt-1 dim-55">#{tokenId} · {date}</p>
      <p className="text-xs mt-1 dim-40">{dreamer}</p>
    </Link>
  );
}
