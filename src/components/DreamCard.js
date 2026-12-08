'use client';

import Link from 'next/link';
import { useState } from 'react';

// A gallery card: a still of the render (public/dreams/<id>.webp, from
// scripts/dream-posters.py) that plays the live render only while a mouse is over
// it or it has keyboard focus, so a page of cards doesn't run a dozen animations.
export default function DreamCard({ slug, tokenId, title, date, dreamer }) {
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
        <img src={`/dreams/${tokenId}.webp`} alt={`${title}, dreamt on parcel #${tokenId}`} loading="lazy" decoding="async" style={fill} />
        {playing && (
          <iframe
            src={`/dreams/${tokenId}.html`}
            title={`${title}, playing`}
            scrolling="no"
            sandbox="allow-scripts"
            tabIndex={-1}
            aria-hidden="true"
            style={{ ...fill, border: 'none', pointerEvents: 'none' }}
          />
        )}
      </div>
      <p className="text-sm mt-3">{title}</p>
      <p className="text-xs mt-1 dim-55">#{tokenId} · {date}</p>
      <p className="text-xs mt-1 dim-40">{dreamer}</p>
    </Link>
  );
}
