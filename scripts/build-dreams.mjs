// Builds the notable-dreams gallery from chain (the maintainer, 2026-12-07: on-chain data only).
//
//   node scripts/build-dreams.mjs
//
// For each commitDreamToCanvas transaction in DREAMS it reads the calldata (the parcel
// and its 32x32 heightmap, decimal, two rows per uint256), the block time, the
// dreamer and their ENS name (reverse record, forward-checked by ENS's ReverseRecords
// contract), and the parcel's fixed traits from its tokenURI. Then it asks the v2
// renderer to draw that heightmap on that parcel — the same eth_call the mandala site
// uses for its previews — so the gallery shows the dream even after the parcel is
// re-dreamt or returned to daydream.
//
// Writes src/data/dreams.json and public/dreams/<tokenId>.html. No RPC at request time.
// Titles are ours (what's drawn); everything else comes from chain.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Old blocks need an archive node; publicnode prunes before 15.5M.
const RPCS = (process.env.RPC_URLS || 'https://eth.drpc.org,https://eth-pokt.nodies.app').split(',');

const TERRAFORMS = '0x4e1f41613c9084fdb9e34e11fae9412427480e56';
const V2_RENDERER = '0x8af860c8f157f4e3b6a54913bfa6bb96ab2605c2';
const ENS_REVERSE_RECORDS = '0x3671ae578e63fdf66ad4f3e12cc0c0d71ac7510c';

const SEL = {
  commitDreamToCanvas: '502f260c', // commitDreamToCanvas(uint256,uint256[16])
  tokenHTML: '2907c2c4',           // tokenHTML(uint256,uint256,uint256,uint256,uint256[])
  tokenToPlacement: 'ab2f711e',    // tokenToPlacement(uint256)
  tokenToStatus: '6f705c08',       // tokenToStatus(uint256)
  seed: '7d94792a',                // seed()
  tokenURI: 'c87b56dd',            // tokenURI(uint256)
  getNames: 'cbf8b66c',            // getNames(address[])
};

// The gallery, in no particular order (the page sorts by date). the maintainer's ten reference
// dreams (2026-11-18), the Eye of Horus the mandala site's glyph copies, 113's, and
// #7463's wheel, the mandala that inspired the mandala tool (2026-12-09). A `note` is
// ours too, shown under the title; [text](url) makes a link.
const DREAMS = [
  { tx: '0x7f21b9224c4d80807dd5bdafe2d1e6fd615633968c9859d612ad7e858045085a', title: 'Eye of Horus' },
  { tx: '0x8711b96d3f31055dead04c94ae8874f4cf1aa36fc0651aff54cb02f5bfca8186', title: '2022',
    note: "Someone, somewhere decided to mark the new year on their parcel. There's something intimate and very human about this gesture." },
  { tx: '0x90360e3e6658b650d162181b38ea03ed1577633fa6b7d0cf9f688c7322fea5e0', title: 'Mathcastles logo' },
  { tx: '0xbd92da93af507204e12f4a4651c977aff864d231039656d0743dcf946d8782c6', title: 'HyperCastle' },
  // v2 was registered at 00:21:23 UTC on 2023-12-24 (block 18852041); 113 moved #5120 and
  // #2 onto it at 00:21:47 (the first switch) and #5867 at 01:57:47 in a batch of 118.
  { tx: '0x2b633c27dedcd9e65d9abfc836b75ef455c623065be854db30415969e990f733', title: "113's dream",
    note: "113's own dream, committed on 22 December 2023, a day and a half before the v2 renderer went live. On launch night 113 moved the first parcels onto v2, 24 seconds after it went live, and moved this one an hour and a half later." },
  { tx: '0x1b5294b76fd5a69f0b2bcc915f2de3ed2ae87631b6e329249af6ad9859473927', title: 'Flower' },
  { tx: '0x97f516f42b5740abea2ace3a4c6ffe498ca57fda053ebfb808f7ce55ccfcec47', title: 'Sunflower' },
  { tx: '0xf1fa73d670c12f2e3e66782d4f91833e0fcd9a03b5c83dc986eb5f887328284e', title: 'The Great Wave' },
  { tx: '0x4ffb4f73e27f69548debee2e194329fab09ed6bd6a4122987f0aa6c3dada681e', title: 'Pi' },
  { tx: '0xad04941f5d5234576ec09350c6b70adc823d79aa8423ed866f9a291d3cb1cda5', title: 'King' },
  { tx: '0xccba54f1105dccf0892197cb3c61d4004758c28013041a55a46f4a8e5b63d08d', title: 'Globe' },
  { tx: '0xd6e914edd745a346fb866b0a8ddf1f8aab6a999bf3702d8ed58600620d0c5fc4', title: 'Tigerbob',
    note: 'Tigerbob, the tiger head at the centre of Gossamer Rozen\'s "artist-founded, artist-led fine art, fashion, and character brand", dreamt by the artist. [More at tigerbob.global](https://tigerbob.global/about).' },
  { tx: '0x15c451ed41ba9d09d68355b41c9910afdaef24287e88174fcd8401110dcdf3a5', title: 'Wheel mandala',
    note: 'The mandala dream that inspired the [mandala tool](https://terraformmandala.xyz). Its wheel ring style follows this dream.' },
];

async function rpc(method, params) {
  let last;
  for (const url of RPCS) {
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      });
      const j = await r.json();
      if (j.error) throw new Error(`${url}: ${JSON.stringify(j.error)}`);
      if (j.result == null) throw new Error(`${url}: null result for ${method}`);
      return j.result;
    } catch (e) { last = e; }
  }
  throw last;
}

const word = (n) => BigInt(n).toString(16).padStart(64, '0');
const call = (to, data) => rpc('eth_call', [{ to, data: '0x' + data }, 'latest']);

function decodeString(hex) {
  const h = hex.slice(2);
  const off = Number(BigInt('0x' + h.slice(0, 64))) * 2;
  const len = Number(BigInt('0x' + h.slice(off, off + 64)));
  return Buffer.from(h.slice(off + 64, off + 64 + len * 2), 'hex').toString('utf8');
}

async function ensName(addr) {
  // getNames(address[]) returns string[]; empty when there is no verified reverse record.
  const data = SEL.getNames + word(32) + word(1) + addr.slice(2).toLowerCase().padStart(64, '0');
  const h = (await call(ENS_REVERSE_RECORDS, data)).slice(2);
  const arr = Number(BigInt('0x' + h.slice(0, 64))) * 2;
  const first = arr + 64 + Number(BigInt('0x' + h.slice(arr + 64, arr + 128))) * 2;
  const len = Number(BigInt('0x' + h.slice(first, first + 64)));
  const name = Buffer.from(h.slice(first + 64, first + 64 + len * 2), 'hex').toString('utf8');
  return name || null;
}

function parseTokenURI(uri) {
  let json;
  if (uri.startsWith('data:application/json;base64,')) json = Buffer.from(uri.slice(29), 'base64').toString('utf8');
  else if (uri.startsWith('data:application/json,')) json = decodeURIComponent(uri.slice(22));
  else throw new Error('unexpected tokenURI ' + uri.slice(0, 40));
  // TokenURI v2 breaks its JSON from 2026-12-17 19:04 UTC (a bad year number); read
  // the attributes array on its own so this keeps working.
  const m = json.match(/"attributes"\s*:\s*(\[[\s\S]*?\])/);
  const attrs = JSON.parse(m[1]);
  return Object.fromEntries(attrs.map((a) => [a.trait_type, a.value]));
}

const seedHex = await call(TERRAFORMS, SEL.seed);
const out = [];
fs.mkdirSync(path.join(ROOT, 'public/dreams'), { recursive: true });

for (const { tx: hash, title, note } of DREAMS) {
  const tx = await rpc('eth_getTransactionByHash', [hash]);
  const rc = await rpc('eth_getTransactionReceipt', [hash]);
  const blk = await rpc('eth_getBlockByNumber', [tx.blockNumber, false]);
  const input = tx.input.slice(2);
  if (tx.to.toLowerCase() !== TERRAFORMS) throw new Error(`${hash}: not sent to Terraforms`);
  if (input.slice(0, 8) !== SEL.commitDreamToCanvas) throw new Error(`${hash}: not commitDreamToCanvas`);
  if (rc.status !== '0x1') throw new Error(`${hash}: reverted`);

  const words = [];
  for (let i = 0; i < 17; i++) words.push(BigInt('0x' + input.slice(8 + i * 64, 8 + (i + 1) * 64)));
  const tokenId = Number(words[0]);
  const rows = [];
  for (let i = 1; i <= 16; i++) {
    const s = words[i].toString().padStart(64, '0');
    rows.push(s.slice(0, 32), s.slice(32));
  }

  const placement = await call(TERRAFORMS, SEL.tokenToPlacement + word(tokenId));
  const status = Number(BigInt(await call(TERRAFORMS, SEL.tokenToStatus + word(tokenId))));
  const origin = status === 3 || status === 4;
  // Draw it as committed: Terraformed (2), or for an origin parcel, Origin terraformed (4).
  const renderStatus = origin ? 4 : 2;
  const canvas = words.slice(1);
  const htmlData = SEL.tokenHTML + word(renderStatus) + placement.slice(2) + seedHex.slice(2) + word(0)
    + word(5 * 32) + word(16) + canvas.map(word).join('');
  const html = decodeString(await call(V2_RENDERER, htmlData));
  fs.writeFileSync(path.join(ROOT, 'public/dreams', `${tokenId}.html`), html);

  const traits = parseTokenURI(decodeString(await call(TERRAFORMS, SEL.tokenURI + word(tokenId))));
  const dreamer = tx.from.toLowerCase();
  out.push({
    slug: String(tokenId),
    title,
    ...(note ? { note } : {}),
    tokenId,
    tx: hash,
    block: Number(BigInt(tx.blockNumber)),
    time: new Date(Number(BigInt(blk.timestamp)) * 1000).toISOString(),
    dreamer,
    ens: await ensName(dreamer),
    zone: traits.Zone ?? null,
    biome: traits.Biome != null ? Number(traits.Biome) : null,
    level: traits.Level != null ? Number(traits.Level) : null,
    chroma: traits.Chroma ?? null,
    origin,
    rows,
  });
  console.log(tokenId, title, out.at(-1).time.slice(0, 10), out.at(-1).ens || dreamer, `${(html.length / 1024).toFixed(0)} KB`);
}

out.sort((a, b) => a.time.localeCompare(b.time));
if (new Set(out.map((d) => d.slug)).size !== out.length) throw new Error('two dreams on one parcel: give them distinct slugs');
fs.writeFileSync(path.join(ROOT, 'src/data/dreams.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`wrote ${out.length} dreams`);
