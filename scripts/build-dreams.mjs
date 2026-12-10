// Builds the notable-dreams gallery from chain (the maintainer, 2026-12-07: on-chain data only).
//
//   node scripts/build-dreams.mjs                # incremental: fetches only new/missing dreams
//   node scripts/build-dreams.mjs --refresh      # re-fetches every dream from chain
//   node scripts/build-dreams.mjs --only 6298    # re-fetches matching slug / tokenId / tx hash(es)
//
// For each commitDreamToCanvas transaction in DREAMS it reads the calldata (the parcel
// and its 32x32 heightmap, decimal, two rows per uint256), the block time, the
// dreamer and their ENS name (reverse record, forward-checked by ENS's ReverseRecords
// contract), and the parcel's traits from its tokenURI. The render is the parcel as it
// looked when the dream went in (the maintainer, 2026-12-09: "represented as they would have
// appeared at the time they were dreamt"): Terraforms' own tokenHTML(tokenId), called
// at the dream's block, so it is drawn by the renderer the parcel used then (v0 for
// every dream before 2023-12-24), with that renderer's code and antenna state as they
// were. The build then finds which renderer that was: the one whose tokenHTML, given
// this dream's heightmap, returns the same page. That also proves the parcel still held
// this dream at the end of its block. Old blocks need an archive node.
//
// Writes src/data/dreams.json and public/dreams/<slug>.html. No RPC at request time.
// Titles are ours (what's drawn); everything else comes from chain.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Calls at old blocks need an archive node: publicnode refuses them without a token, and
// nodies rate-limits, so it comes last.
const RPCS = (process.env.RPC_URLS || 'https://eth.drpc.org,https://1rpc.io/eth,https://eth-pokt.nodies.app').split(',');

const TERRAFORMS = '0x4e1f41613c9084fdb9e34e11fae9412427480e56';
const ENS_REVERSE_RECORDS = '0x3671ae578e63fdf66ad4f3e12cc0c0d71ac7510c';

const SEL = {
  commitDreamToCanvas: '502f260c', // commitDreamToCanvas(uint256,uint256[16])
  tokenHTML: '2907c2c4',           // tokenHTML(uint256,uint256,uint256,uint256,uint256[]) on a renderer
  tokenHTMLOf: 'b79bebaf',         // tokenHTML(uint256) on Terraforms
  tokenURIAddresses: '73e687a8',   // tokenURIAddresses(uint256): the renderers, in the order added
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
// tokenURIAddresses: v0 at mint; v1 and v2 added 2023-12-24 00:20:23 and 00:21:23 UTC.
const RENDERER_NAMES = ['v0', 'v1', 'v2'];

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
    note: "The mandala tool's wheel ring style follows this dream." },
  // Added 2026-12-09 from a scan of every dream (the maintainer: "include them along with the
  // explanation"), plus three he remembered: the Mona Lisa on a Kairo biome-0 parcel,
  // a CryptoPunk on a Mt Zuka parcel and the mandala on an Angel parcel.
  { tx: '0xb54abe86603a8ae3ac4d59fef6892e327d83c46c8d2e80d566f2ce14d58e87c4', title: 'Mandala',
    note: "The mandala that inspired the [mandala tool](https://terraformmandala.xyz), symmetric eight ways like the tool's classic pattern. Its dreamer also dreamt the Flower on #6454." },
  { tx: '0x5ed216d9c34da49b949b688105bd85943e15351af464668bd705ea325908bc4d', title: 'Mona Lisa',
    note: 'The Mona Lisa, on a Kairo biome 0 parcel, two days after the reveal. Twenty-six minutes later the same wallet dreamt the Rickroll onto #5041.' },
  { tx: '0x78275ff77541edeefaaf7bba95df75a5da133a70d4c9405dc9281c0a639bbf63', title: 'CryptoPunk' },
  { tx: '0x7fc77cb496e56369f70e50e1e75e5d78642c968a168ea38c849396b9161e4364', title: 'The first dream',
    note: 'The first dream ever committed: the first Terraformed event on chain, on reveal day. The same heightmap was dreamt 14 times, on 13 parcels.' },
  { tx: '0x9328a4b8ebec15ca0f6c75bec83b08308863c6617f826844d6439f57d10bdb8d', title: 'Never gonna give you up',
    note: 'The earliest joke among the dreams, two days after the reveal. Its dreamer had put the Mona Lisa on #295 twenty-six minutes before.' },
  { tx: '0x88450a48341d8d288cbf16c97b2bcaeb84a00879551184759ab73377c12b8784', title: 'Marilyn',
    note: "Warhol's Marilyn, two days after the reveal. An hour later the same wallet dreamt his Campbell's soup can onto #616." },
  { tx: '0x0b84af6fba7d90f405ad4ca5fa784175adb5918ca24360d5b0570156562c9393', title: "Campbell's soup can",
    note: "Warhol's soup can, dreamt an hour after the same wallet dreamt his Marilyn onto #681." },
  { tx: '0x889ed9e8856aaa341928aba27248bebb88ac8bd0e7b22d2ff0317c18f2af3029', title: 'The Scream',
    note: 'The most-copied picture among all the dreams: dreamt onto 17 parcels by 3 wallets.' },
  { tx: '0x045cce789643c8ddc5159dc6e7e9ef23c97987fddef95fd98f171cee7cdfce28', title: 'RIP DEVS', slug: '6298-rip-devs',
    note: 'The same wallet\'s fourth dream on this parcel in two months, after a Tesla logo, a bird and "2022" on New Year\'s Eve.' },
  { tx: '0xedf36ec70f253d289f91c064ebbb9b58d6643515d930e27be19831967d94e2fe', title: 'Everything is not fine',
    note: 'By the wallet that marked the new year on #6298 and later dreamt RIP DEVS there. Read together, its dreams are something like a diary.' },
  { tx: '0xcd1833338eacd7f61fd34716d52f38de7d684b1990b51aaf72a43392e3be8a75', title: '1',
    note: "Terraforms' first birthday, marked on the day. The collection launched on 17 December 2021." },
  { tx: '0x746f5089ab95f962f433a87006bb129ded11ad7642e3ac79dc65a094f62edcc3', title: 'Two faces',
    note: 'A line drawing of two faces, by the wallet that marked the new year on #6298.' },
  { tx: '0x38fe99969a0cd08ed6dd12c0eb56cef3f6c6db7c1611e2fb1dd1aef731a3ad7d', title: 'First dream on v2',
    note: 'The first dream committed on a parcel already on the v2 renderer, almost eight hours after v2 went live.' },
  { tx: '0xda02d2a95d1039da43c5f5ad5c2396c77d7779e78072cd8ee8d481b98d49fb56', title: 'Portrait',
    note: 'One of the most detailed drawings among all the dreams, by the wallet that dreamt the Flower on #6454 and the mandala on #7999.' },
  { tx: '0x4b57fc56eaf6ffc3bc8f7e01b15d9e3d9824f255c7f4185fbf87d921aaa017d9', title: 'Rorschach',
    note: "An inkblot mirrored like a Rorschach card, by the Flower's dreamer." },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rpc(method, params) {
  let last;
  for (let round = 0; round < 3; round++) {
    for (const url of RPCS) {
      try {
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
          signal: AbortSignal.timeout(20_000),
        });
        if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
        const j = await r.json();
        if (j.error) throw new Error(`${url}: ${JSON.stringify(j.error)}`);
        if (j.result == null) throw new Error(`${url}: null result for ${method}`);
        return j.result;
      } catch (e) { last = e; }
    }
    if (round < 2) await sleep(1500 * (round + 1));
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
  // Match the array's own closing bracket: zone names like "[BOSS]" hold brackets too.
  const start = json.indexOf('[', json.indexOf('"attributes"'));
  let depth = 0, inString = false, end = -1;
  for (let i = start; i < json.length && end < 0; i++) {
    const c = json[i];
    if (inString) { if (c === '\\') i++; else if (c === '"') inString = false; }
    else if (c === '"') inString = true;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) end = i;
  }
  const attrs = JSON.parse(json.slice(start, end + 1));
  return Object.fromEntries(attrs.map((a) => [a.trait_type, a.value]));
}

const argv = process.argv.slice(2);
const REFRESH = argv.includes('--refresh');
const onlyIdx = argv.indexOf('--only');
const ONLY = onlyIdx >= 0
  ? new Set(argv.slice(onlyIdx + 1).filter((a) => !a.startsWith('--')).map((a) => a.toLowerCase()))
  : null;

const DREAMS_JSON = path.join(ROOT, 'src/data/dreams.json');
const existingByTx = new Map();
if (fs.existsSync(DREAMS_JSON)) {
  for (const d of JSON.parse(fs.readFileSync(DREAMS_JSON, 'utf8'))) {
    existingByTx.set(d.tx.toLowerCase(), d);
  }
}

let seedHex = null;
const getSeedHex = async () => (seedHex ??= await call(TERRAFORMS, SEL.seed));
const out = [];
let fetched = 0;
fs.mkdirSync(path.join(ROOT, 'public/dreams'), { recursive: true });

for (const { tx: hash, title, note, slug: givenSlug } of DREAMS) {
  const prev = existingByTx.get(hash.toLowerCase());
  const prevSlug = prev ? (givenSlug || String(prev.tokenId)) : null;
  const htmlReady = prevSlug && fs.existsSync(path.join(ROOT, 'public/dreams', `${prevSlug}.html`));
  const matchesOnly = !ONLY || ONLY.has(hash.toLowerCase()) || (prev && (
    ONLY.has(String(prev.tokenId)) || ONLY.has(prev.slug.toLowerCase()) || ONLY.has(prevSlug.toLowerCase())
  ));
  const shouldFetch = REFRESH || !prev || !htmlReady || (ONLY && matchesOnly);

  if (!shouldFetch) {
    const entry = {
      ...prev,
      slug: prevSlug,
      title,
    };
    if (note) entry.note = note;
    else delete entry.note;
    out.push(entry);
    continue;
  }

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

  // Everything below is read at the dream's block: the parcel as it was then.
  const at = tx.blockNumber;
  const callAt = (to, data) => rpc('eth_call', [{ to, data: '0x' + data }, at]);
  const html = decodeString(await callAt(TERRAFORMS, SEL.tokenHTMLOf + word(tokenId)));
  const placement = await callAt(TERRAFORMS, SEL.tokenToPlacement + word(tokenId));
  const status = Number(BigInt(await callAt(TERRAFORMS, SEL.tokenToStatus + word(tokenId))));
  const origin = status === 3 || status === 4;
  const canvas = words.slice(1);
  const args = word(status) + placement.slice(2) + (await getSeedHex()).slice(2) + word(0)
    + word(5 * 32) + word(16) + canvas.map(word).join('');
  let renderer = null;
  for (let i = 0; renderer == null; i++) {
    let addr;
    try { addr = '0x' + (await callAt(TERRAFORMS, SEL.tokenURIAddresses + word(i))).slice(26); } catch { break; }
    if (decodeString(await callAt(addr, SEL.tokenHTML + args)) === html) renderer = RENDERER_NAMES[i] ?? `renderer ${i}`;
  }
  if (!renderer) throw new Error(`${hash}: no renderer draws this heightmap as #${tokenId} showed at block ${Number(BigInt(at))}`);
  // A second dream on one parcel takes its own slug, which names its files too.
  const slug = givenSlug || String(tokenId);
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`${hash}: invalid slug ${JSON.stringify(slug)} (must match ^[a-z0-9-]+$)`);
  fs.writeFileSync(path.join(ROOT, 'public/dreams', `${slug}.html`), html);

  const traits = parseTokenURI(decodeString(await callAt(TERRAFORMS, SEL.tokenURI + word(tokenId))));
  const dreamer = tx.from.toLowerCase();
  out.push({
    slug,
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
    renderer,
    rows,
  });
  fetched++;
  console.log(tokenId, title, renderer, out.at(-1).time.slice(0, 10), out.at(-1).ens || dreamer, `${(html.length / 1024).toFixed(0)} KB`);
}

out.sort((a, b) => a.time.localeCompare(b.time));
if (new Set(out.map((d) => d.slug)).size !== out.length) throw new Error('two dreams on one parcel: give them distinct slugs');
const tmp = DREAMS_JSON + '.tmp';
fs.writeFileSync(tmp, JSON.stringify(out, null, 1) + '\n');
fs.renameSync(tmp, DREAMS_JSON);
console.log(`wrote ${out.length} dreams (${fetched} fetched from chain, ${out.length - fetched} reused)`);
