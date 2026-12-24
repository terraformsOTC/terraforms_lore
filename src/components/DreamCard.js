'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadHtml, withPauser } from '@/lib/parcelPauser';

// A gallery card: a still of the render (public/dreams/<id>.webp, from
// scripts/dream-posters.py) that plays the live render only while a mouse is over
// it or it has keyboard focus, so a page of cards doesn't run a dozen animations.
// When the pointer leaves, the render holds the frame it reached and the next
// hover carries on from there, as terraforms.art's cards do (2026-12-24;
// lib/parcelPauser.js). The frame stays, held still, while the card is within about
// two screens, and goes once it is further off.
const KEEP_MARGIN = '1800px 0px';

export default function DreamCard({ slug, tokenId, title, date, dreamer, selfReferential }) {
  const [html, setHtml] = useState(null);
  const [shown, setShown] = useState(false);
  const box = useRef(null);
  const frame = useRef(null);
  const wanted = useRef(false);
  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' };

  const say = useCallback((what) => frame.current?.contentWindow?.postMessage(what, '*'), []);

  useEffect(() => {
    if (!html || !box.current || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { setHtml(null); setShown(false); }
    }, { rootMargin: KEEP_MARGIN });
    io.observe(box.current);
    return () => io.disconnect();
  }, [html]);

  const play = () => {
    wanted.current = true;
    if (html) { say('play'); return; }
    loadHtml(`/dreams/${slug}.html`).then((h) => setHtml(withPauser(h)), () => {});
  };
  const still = () => {
    wanted.current = false;
    say('still');
  };

  return (
    <Link
      href={`/dreams/${slug}`}
      className="card-border p-4 block dream-card"
      style={{ color: 'inherit' }}
      onPointerEnter={(e) => e.pointerType === 'mouse' && play()}
      onPointerLeave={still}
      onFocus={play}
      onBlur={still}
    >
      <div ref={box} className="bg-placeholder" style={{ position: 'relative', width: '100%', aspectRatio: '388 / 560' }}>
        <img src={`/dreams/${slug}.webp`} alt={`${title}, dreamt on parcel #${tokenId}`} loading="lazy" decoding="async" style={fill} />
        {html && (
          <iframe
            ref={frame}
            srcDoc={html}
            title={`${title}, playing`}
            scrolling="no"
            sandbox="allow-scripts"
            tabIndex={-1}
            aria-hidden="true"
            onLoad={() => {
              setShown(true);
              if (wanted.current) say('play');
            }}
            style={{ ...fill, border: 'none', pointerEvents: 'none', opacity: shown ? 1 : 0 }}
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
