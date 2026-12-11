// Origin parcels (status 3/4) don't animate the blade. The v0/v2 renderers
// replace it with a seed-derived glyph set drawn from a fixed 28-entry unicode
// table (the same table the contract calls `uni`).
//
// NB: makeSet uses String.fromCharCode, which truncates code points > 0xFFFF to
// their low 16 bits — exactly as the contract does — so the characters here
// match the ones the renderer paints, glyph-for-glyph.

export const isOriginStatus = (status) => status === 3 || status === 4;

export const ORIGIN_UNI = [
  9600, 9610, 9620, 3900, 9812, 9120, 9590, 143345, 48, 143672, 143682, 143692, 143702,
  820, 8210, 8680, 9573, 142080, 142085, 142990, 143010, 143030, 9580, 9540, 1470,
  143762, 143790, 143810,
];
