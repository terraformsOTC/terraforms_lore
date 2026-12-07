'use client';

import { useState } from 'react';

// The dream's 32x32 heightmap as committed. A row renders 1.5 columns tall on the
// parcel, so the cells here are 2:3 too. 9 is an empty cell on-chain.
const W = 10;
const H = 15;

export default function HeightmapGrid({ rows }) {
  const [digits, setDigits] = useState(false);

  return (
    <div>
      <div className="flex gap-3 mb-3">
        <button onClick={() => setDigits(false)} className="btn-primary btn-sm" style={{ opacity: digits ? 0.35 : 1 }}>[heights]</button>
        <button onClick={() => setDigits(true)} className="btn-primary btn-sm" style={{ opacity: digits ? 1 : 0.35 }}>[digits]</button>
      </div>
      <svg
        viewBox={`0 0 ${32 * W} ${32 * H}`}
        role="img"
        aria-label="The dream's heightmap, 32 by 32"
        style={{ display: 'block', width: '100%', maxWidth: 320, border: '1px solid var(--border-color)' }}
      >
        {rows.map((row, y) => [...row].map((c, x) => {
          const h = Number(c);
          if (digits) {
            return (
              <text key={`${x}-${y}`} x={x * W + W / 2} y={y * H + H * 0.72} textAnchor="middle"
                fontSize="10" fill="var(--text-primary)" opacity={h === 9 ? 0.25 : 0.85}>
                {c}
              </text>
            );
          }
          if (h === 9) return null;
          return (
            <rect key={`${x}-${y}`} x={x * W} y={y * H} width={W} height={H}
              fill="var(--text-primary)" opacity={0.16 + (h / 8) * 0.76} />
          );
        }))}
      </svg>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-xs dim-55">
        {!digits && [0, 1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
          <span key={h} className="flex items-center gap-1">
            <span style={{ display: 'inline-block', width: 8, height: 12, background: 'var(--text-primary)', opacity: 0.16 + (h / 8) * 0.76 }} />
            {h}
          </span>
        ))}
        <span>9 = empty cell</span>
      </div>
    </div>
  );
}
