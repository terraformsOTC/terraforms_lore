// Builds the notable-dreams gallery from chain (2026-12-07: on-chain data only).
//
//   node scripts/build-dreams.mjs                # incremental: fetches only new/missing dreams
//   node scripts/build-dreams.mjs --refresh      # re-fetches every dream from chain
//   node scripts/build-dreams.mjs --only 6298    # re-fetches matching slug / tokenId / tx hash(es)
//
// For each commitDreamToCanvas transaction in DREAMS it reads the calldata (the parcel
// and its 32x32 heightmap, decimal, two rows per uint256), the block time, the
// dreamer and their ENS name (reverse record, forward-checked by ENS's ReverseRecords
// contract), and the parcel's traits from its tokenURI. The render is the parcel as it
// looked when the dream went in (2026-12-09: "represented as they would have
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
const TERRAFORMED_TOPIC = '0x45be0e1ab4f13227fa0c4e2419af72c74f30c385b00c34497e68550f3b40dedb';
const ENS_REVERSE_RECORDS = '0x3671ae578e63fdf66ad4f3e12cc0c0d71ac7510c';

const SEL = {
  commitDreamToCanvas: '502f260c', // commitDreamToCanvas(uint256,uint256[16])
  tokenToCanvasData: 'b9173bb6',   // tokenToCanvasData(uint256,uint256)
  tokenHTML: '2907c2c4',           // tokenHTML(uint256,uint256,uint256,uint256,uint256[]) on a renderer
  tokenHTMLOf: 'b79bebaf',         // tokenHTML(uint256) on Terraforms
  tokenURIAddresses: '73e687a8',   // tokenURIAddresses(uint256): the renderers, in the order added
  tokenToPlacement: 'ab2f711e',    // tokenToPlacement(uint256)
  tokenToStatus: '6f705c08',       // tokenToStatus(uint256)
  seed: '7d94792a',                // seed()
  tokenURI: 'c87b56dd',            // tokenURI(uint256)
  getNames: 'cbf8b66c',            // getNames(address[])
};

// The gallery, in no particular order (the page sorts by date). The maintainer's ten reference
// dreams (2026-11-18), the Eye of Horus the mandala site's glyph copies, 113's, and
// #7463's wheel, the mandala that inspired the mandala tool (2026-12-09). A `note` is
// ours too, shown under the title; [text](url) makes a link.
// tokenURIAddresses: v0 at mint; v1 and v2 added 2023-12-24 00:20:23 and 00:21:23 UTC.
const RENDERER_NAMES = ['v0', 'v1', 'v2'];

const DREAMS = [
  { tx: '0x7f21b9224c4d80807dd5bdafe2d1e6fd615633968c9859d612ad7e858045085a', title: 'Eye of Horus', category: 'art' },
  { tx: '0x8711b96d3f31055dead04c94ae8874f4cf1aa36fc0651aff54cb02f5bfca8186', title: '2022', category: 'milestones',
    note: "Someone, somewhere decided to mark the new year on their parcel. There's something intimate and very human about this gesture." },
  { tx: '0x90360e3e6658b650d162181b38ea03ed1577633fa6b7d0cf9f688c7322fea5e0', title: 'Mathcastles logo', category: 'milestones',
    note: 'Dreamt over ten days later; [reinstated](/dreams/1955-logo) on 18 December 2026.' },
  { tx: '0xbd92da93af507204e12f4a4651c977aff864d231039656d0743dcf946d8782c6', title: 'HyperCastle', category: 'milestones' },
  // v2 was registered at 00:21:23 UTC on 2023-12-24 (block 18852041); 113 moved #5120 and
  // #2 onto it at 00:21:47 (the first switch) and #5867 at 01:57:47 in a batch of 118.
  { tx: '0x2b633c27dedcd9e65d9abfc836b75ef455c623065be854db30415969e990f733', title: "113's dream", category: 'milestones', renderer: 'v2',
    note: '113\'s own "hi" dream, committed on 22 December 2023 while the parcel was still on v0 — 28 hours before the v2 renderer went live. On launch night 113 moved the first parcels onto v2 24 seconds after it went live, and moved this one an hour and a half later — shown here in v2.' },
  { tx: '0x1b5294b76fd5a69f0b2bcc915f2de3ed2ae87631b6e329249af6ad9859473927', title: 'Flower', category: 'nature' },
  { tx: '0x97f516f42b5740abea2ace3a4c6ffe498ca57fda053ebfb808f7ce55ccfcec47', title: 'Sunflower', category: 'nature' },
  { tx: '0xf1fa73d670c12f2e3e66782d4f91833e0fcd9a03b5c83dc986eb5f887328284e', title: 'The Great Wave', category: 'art' },
  { tx: '0x4ffb4f73e27f69548debee2e194329fab09ed6bd6a4122987f0aa6c3dada681e', title: 'Pi', category: 'art' },
  { tx: '0xad04941f5d5234576ec09350c6b70adc823d79aa8423ed866f9a291d3cb1cda5', title: 'King of Hearts', category: 'art' },
  { tx: '0xccba54f1105dccf0892197cb3c61d4004758c28013041a55a46f4a8e5b63d08d', title: 'Globe', category: 'nature' },
  { tx: '0x309d597dc77e6d544d8f2b86b3a371f0d7712b1a95c2802770115d63b0a18cd2', title: 'Tigerbob', category: 'nfts',
    note: 'Tigerbob, the tiger head at the centre of Gossamer Rozen\'s "artist-founded, artist-led fine art, fashion, and character brand", dreamt by the artist — the first Tigerbob dream on chain. [More at tigerbob.global](https://tigerbob.global/about).' },
  { tx: '0x15c451ed41ba9d09d68355b41c9910afdaef24287e88174fcd8401110dcdf3a5', title: 'Wheel mandala', category: 'nature',
    note: "The mandala tool's wheel ring style follows this dream." },
  // Added 2026-12-09 from a scan of every dream ("include them along with the
  // explanation"), plus a CryptoPunk on a Mt Zuka parcel and the mandala on an Angel parcel.
  { tx: '0xb54abe86603a8ae3ac4d59fef6892e327d83c46c8d2e80d566f2ce14d58e87c4', title: 'Mandala', category: 'nature',
    note: "The mandala that inspired the [mandala tool](https://terraformmandala.xyz), symmetric eight ways like the tool's classic pattern. Its dreamer also dreamt the Flower on #6454." },
  { tx: '0x78275ff77541edeefaaf7bba95df75a5da133a70d4c9405dc9281c0a639bbf63', title: 'CryptoPunk', category: 'nfts',
    note: 'A CryptoPunk, the messy red hair type.' },
  { tx: '0x7fc77cb496e56369f70e50e1e75e5d78642c968a168ea38c849396b9161e4364', title: 'The first dream', category: 'milestones',
    note: 'The first dream ever committed: the first Terraformed event on chain, on reveal day. The same heightmap was dreamt 14 times, on 13 parcels.' },
  { tx: '0x9328a4b8ebec15ca0f6c75bec83b08308863c6617f826844d6439f57d10bdb8d', title: 'Rickrolled', category: 'pop',
    note: 'The earliest joke among the dreams, two days after the reveal. Its dreamer had put the Mona Lisa on [#6471](/dreams/6471) thirty-two minutes before.' },
  { tx: '0x88450a48341d8d288cbf16c97b2bcaeb84a00879551184759ab73377c12b8784', title: 'Marilyn', category: 'portraits',
    note: "Warhol's Marilyn, dreamt two days after the reveal." },
  { tx: '0x889ed9e8856aaa341928aba27248bebb88ac8bd0e7b22d2ff0317c18f2af3029', title: 'The Scream', category: 'art',
    note: 'The most-copied picture among all the dreams: dreamt onto 17 parcels by 3 wallets.' },
  { tx: '0x045cce789643c8ddc5159dc6e7e9ef23c97987fddef95fd98f171cee7cdfce28', title: 'RIP DEVS', slug: '6298-rip-devs', category: 'nfts',
    note: 'The same wallet\'s fourth dream on this parcel in two months, after a Tesla logo, a bird and "2022" on New Year\'s Eve.' },
  { tx: '0xedf36ec70f253d289f91c064ebbb9b58d6643515d930e27be19831967d94e2fe', title: 'Everything is not fine', category: 'pop',
    note: 'By the wallet that marked the new year on #6298 and later dreamt RIP DEVS there. Read together, its dreams are something like a diary.' },
  { tx: '0xcd1833338eacd7f61fd34716d52f38de7d684b1990b51aaf72a43392e3be8a75', title: 'Terraforms 1st birthday', category: 'milestones',
    note: "Terraforms' first birthday, marked on the day. The collection launched on 17 December 2021." },
  { tx: '0x746f5089ab95f962f433a87006bb129ded11ad7642e3ac79dc65a094f62edcc3', title: 'Two faces', category: 'portraits',
    note: 'A line drawing of two faces, by the wallet that marked the new year on #6298.' },
  { tx: '0x38fe99969a0cd08ed6dd12c0eb56cef3f6c6db7c1611e2fb1dd1aef731a3ad7d', title: 'First dream on v2', category: 'milestones',
    note: "The first dream committed onto a parcel already running the v2 renderer, nearly eight hours after v2 went live. (113's dream on [#5867](/dreams/5867) was committed a day earlier on v0 and migrated onto v2 on launch night.)" },
  { tx: '0xda02d2a95d1039da43c5f5ad5c2396c77d7779e78072cd8ee8d481b98d49fb56', title: 'Portrait', category: 'portraits',
    note: 'One of the most detailed drawings among all the dreams, by the wallet that dreamt the Flower on #6454 and the mandala on #7999.' },
  { tx: '0x4b57fc56eaf6ffc3bc8f7e01b15d9e3d9824f255c7f4185fbf87d921aaa017d9', title: 'Rorschach', category: 'art',
    note: "An inkblot mirrored like a Rorschach card, by the Flower's dreamer." },
  // Added 2026-12-10 from the maintainer's curated gallery list.
  { tx: '0x4b2df0f58294ca47e4a01a8379b8c1a42f7e1032d639bb255928decc0f32854a', title: 'Smiley face', category: 'pop',
    note: 'An early smiley face by el-ranye.eth, less than two days after the reveal.' },
  { tx: '0xfb07106548094b5e790d591e92934bfa21fe0e29ca49c720a99a9b28ec12ef8c', title: 'Ethereum logo', category: 'nfts',
    note: 'The first Ethereum logo heightmap committed on chain.' },
  { tx: '0xcfe86731fcb4fe9b8d1aa3d2c96bdf61940bc34254a6c5082ace664857aa272e', title: 'Mega Man', category: 'games',
    note: 'The first Mega Man dream, committed by el-ranye.eth the day after the smiley face on [#531](/dreams/531).' },
  { tx: '0x4496f0d925b22aaa1bdef8167610529fbd9aa6d31a57218c6a3689acc42872d8', title: 'Cool Cat', category: 'nfts',
    note: 'The first Cool Cat PFP drawing committed as a dream.' },
  { tx: '0xca70e781427d74e49fac8bd0eb6c508e03d71c1f65d1c13bc8b006783e64c264', title: 'Mona Lisa', category: 'art',
    note: 'The first Mona Lisa heightmap on chain, committed thirty-two minutes before the same wallet dreamt the Rickroll onto [#5041](/dreams/5041).' },
  { tx: '0x4c77ddcae7c88416bfe97b6835baa63d6f1ef9e026ba536891a02bded788192a', title: 'Pepe', category: 'pop',
    note: 'The first Pepe dream committed on chain.' },
  { tx: '0xfeaf130008bb3cc1aab962cca220526de684443b1dd1b48a071a2438040e6ec0', title: 'Mickey Mouse', category: 'pop',
    note: 'The first Mickey Mouse dream committed on chain.' },
  { tx: '0xed2cf83538669d8d432db77180f98d44967c3a6b70f0cc6347a7d7a8fb9b1a26', title: 'Yin Yang', category: 'art',
    note: 'By the wallet that marked the new year on [#6298](/dreams/6298).' },
  { tx: '0xb2467504849cbf19aa568c7eeaf8b0623e483c684afed9985579b029724c3be2', title: 'Young girl', slug: '22-girl', category: 'portraits',
    note: 'A pixel portrait on #22, committed five weeks after the same wallet dreamt a rose there on [#22](/dreams/22-rose).' },
  { tx: '0xe343732c395bad41f617705dcce9bd5d099726e266cce7e9203ecf6793a165ee', title: 'Rose', slug: '22-rose', category: 'nature', selfReferential: true,
    note: 'A rose dreamt onto a [Nightrose](/zones/nightrose) parcel — echoing the zone\'s reference, David Rudnick\'s 2021 Valentine\'s Day NFT Stem (a rose captioned "I\'ve had this dream for a long time").' },
  { tx: '0xc7cb367006399cd120849a3aaba48173884a2f2f2fe3e42ac1aaf2265638df5f', title: 'Nouns', category: 'nfts',
    note: 'A tribute to the Nouns NFT project, by the wallet that later dreamt the Mathcastles logo onto [#1955](/dreams/1955).' },
  { tx: '0x44b821151a520f2917e634aaa04c8d9a9baa20c1c8e9e2632f283b1cd6bc7723', title: 'Murakami flower', category: 'art',
    note: "Takashi Murakami's Superflat smiling flower." },
  { tx: '0x69ff742663997d414be1138832c9b7dd383e62685e51ee9f054ac3ccb52b149a', title: 'Bonsai', category: 'nature',
    note: 'A bonsai tree dreamt onto an Origin Dynacrypts parcel, by the wallet behind [#6298](/dreams/6298).' },
  { tx: '0xdd850adc6b41fc2fa232c8c7b97bea1f032846d87761d9a43232791c17e9dc66', title: 'Rem', category: 'pop', selfReferential: true,
    note: 'Rem from Re:Zero − Starting Life in Another World, dreamt directly onto a parcel in [Uwo](/zones/uwo), the zone whose palette references Rem and Ram.' },
  { tx: '0x6a60041bb5ccd4ccb13392f3dcee2235ffbfbf4aa5dacb916140559d2abb473e', title: 'Link getting an item', category: 'games',
    note: 'Link holding up a new item in The Legend of Zelda, by the wallet that dreamt Ness onto [#4661](/dreams/4661) a month earlier.' },
  { tx: '0x6dc79db9e08af03b7224a82941f3f9d6cfbbc04c755310e08985fe7904e8d591', title: 'Ness', category: 'games', selfReferential: true,
    note: 'Ness from EarthBound (Mother 2), dreamt onto a [Palace](/zones/palace) parcel — the zone whose palette references the Japan-exclusive Mother 1+2 GBA box set. Committed a month before the same wallet dreamt Link onto [#3415](/dreams/3415).' },
  { tx: '0x4418acbb800f338162f2e96e95c6137a2c5304a6f0dc5c5a96e293d1deac1886', title: 'BAYC skull', category: 'nfts',
    note: 'The Bored Ape Yacht Club skull logo.' },
  { tx: '0xdfb9b218bdf62b6992c3533b09e343363aa8fe2dd785b32e111c9a1a11e5c667', title: 'Close-up portrait', category: 'portraits',
    note: 'A high-contrast portrait by habwa.eth, who also dreamt [The Scream](/dreams/5010) and the [Guy Fawkes mask](/dreams/6289).' },
  { tx: '0xcac53684dc4e77267335a253ea1c942dd1363c51c6cb2e035b0eb4170af33293', title: 'Pac-Man ghost', category: 'games',
    note: 'A Pac-Man ghost, echoing the arcade series referenced by the [Killscreen](/zones/killscreen) zone (though this parcel is in Dynacrypts).' },
  { tx: '0x9ad37e8ec0948682a374507f83c99022179dd34dd56d191b820337b6cd431a47', title: 'CryptoDickbutt', slug: '6298-cryptodickbutt', category: 'nfts',
    note: 'Committed onto #6298 five days before the same wallet marked the new year with [2022](/dreams/6298) there.' },
  { tx: '0x776d3c00dd92406eb7129572fb9f9862d80984318e9b1d826de3fc8b911a150f', title: 'Space Invaders', category: 'games',
    note: 'A classic Space Invaders arcade screen, complete with alien rows, shields and laser cannon.' },
  { tx: '0x26735b139a585f8b315e118b5294b862d88e12e27edc8f2fa9390a0e4d507412', title: 'Gastly', category: 'games',
    note: 'The Pokémon Gastly.' },
  { tx: '0x18b6bc8bb208ffc01bc2b7d5fb3a65fd3ee3bf32f3e9c48dd1d8759baa1c6af0', title: "Cozomo de' Medici", category: 'portraits',
    note: "Portrait of [Cozomo de' Medici](https://x.com/CozomoMedici)." },
  { tx: '0x12664b7064fbb830c01913289ae913a2b07c6f070a986875b4e264a277b319e9', title: 'Guy Fawkes mask', category: 'pop',
    note: 'The V for Vendetta / Anonymous mask, dreamt by habwa.eth two days after [The Scream](/dreams/5010).' },
  { tx: '0x9cbc2aa0b0f63e6a5861e09899778bc2a440a35a14499fe758e8796cf1312079', title: 'WGMI', slug: '5505-wgmi', category: 'nfts',
    note: 'Committed eighteen minutes after the same wallet dreamt [gm](/dreams/5505-gm) onto this parcel.' },
  { tx: '0x33f5f9576b245da9171a9d5549a7d0fbeaefd93ec795c16f052ef805d92f5b19', title: 'gm', slug: '5505-gm', category: 'nfts',
    note: 'Followed eighteen minutes later by [WGMI](/dreams/5505-wgmi) on the same parcel.' },
  { tx: '0x917bd673e3349604bdd7e50ff0b9b1d7345ce698861fc29016beb88f0380dd27', title: 'CrypToadz', category: 'nfts',
    note: 'A CrypToadz portrait — the collection referenced by the [Wastelands](/zones/wastelands) zone, dreamt here onto a Mecha parcel.' },
  { tx: '0xcb0952eff54255adf445212e98cd644e1f2327b1b759eede6ee07ab4e2125e79', title: "HEEE's chromie squiggle", category: 'nfts',
    note: '"HEEEE" above a Chromie Squiggle, committed through an appointed dreamer contract.' },
  { tx: '0x294ee02eaa6df7f27b0fd0f442fb946847eb5350063dd5ec3885af364ffad69e', title: 'Viewing screen', category: 'art',
    note: 'A screen framed inside the parcel to watch it through, by remnynt.eth, who also dreamt [HyperCastle](/dreams/7341).' },
  { tx: '0x509b4bcb5494483407f721e2c039da33d2c90d665c748489039da0e0deef76b6', title: 'Greek columns', category: 'art' },
  { tx: '0xdee6dcc7ebcfb9b952d8d03fc30d2899df860f09f89eaa8a97cebb30cd92d79f', title: 'Minimalist dream', category: 'art',
    note: 'A stripped-back, super-minimalist composition on a [HYCA] parcel.' },
  { tx: '0x1b40c058c8bf9ab8e45dc2fce464141931a77dcfdd7deee504497740be7ca579', title: 'Skelly wizard', category: 'art',
    note: 'A wizard portrait for community member Skelly.' },
  { tx: '0xb6f2f9bf6ae95994400893450b22c3e6c95d3fa7bd0e31486aea61b93fef4be8', title: 'Raster Eyes', category: 'nfts',
    note: 'Dreamt by [Raster Eyes](https://x.com/RasterEyes_).' },
  { tx: '0x80a22883a618bbf028fb93ff96addff66548c48a648854488a776a6cd97e7a74', title: 'Hand-drawn swirl', category: 'nature' },
  { tx: '0x8d9cb597f01dfc878dd65843a79e025d30b9e6dabc444fe4438dc40ea731b1d5', title: 'San Francisco 49ers', category: 'pop',
    note: 'The San Francisco 49ers logo, committed by a Detroit Lions fan after losing a friendly group chat bet to [@null_lines](https://x.com/null_lines/status/2131417386951876825). The same wallet also dreamt [CryptoPunk](/dreams/2058) and [The Great Wave](/dreams/3349).' },
  { tx: '0xcf9c2758aabf85294574321dec9542da3789c78d0cbecebee21166948489f782', title: 'Celtic cross', category: 'art',
    note: "A Celtic cross referencing Biome 50's cross glyph (🕈), by the wallet behind [#6298](/dreams/6298)." },
  { tx: '0x53f33496fe723869d69ca6735e1fb335dcbb45805110af4bb61d8c01ef32baa8', title: 'Pepe', category: 'pop',
    note: 'A v2 Pepe, by the same wallet that dreamt [Gastly](/dreams/9508) in 2021.' },
  { tx: '0x8ad9ce39c05246f4ed584829ed1887a18ce1bede01e081649f082dc57b0adadb', title: 'Milady eyes', category: 'nfts',
    note: 'The first [Milady Maker](https://wiki.remilia.org/Milady_Maker) eyes dream.' },
  { tx: '0x65bc83454d871a5a64aad5d937c8a41a835ac135eb66cab347c8795de793984a', title: 'Lapras', category: 'games',
    note: 'The Pokémon Lapras, dreamt by [lap.eth](https://x.com/lapdoteth).' },
  { tx: '0x7e6dcce75777d728fafb04f2b39b576d4a6ea7954c8007f2d1736b40ce25c58a', title: 'Milady eyes', category: 'nfts',
    note: 'A second set of [Milady Maker](https://wiki.remilia.org/Milady_Maker) eyes, five months after [#7363](/dreams/7363).' },
  { tx: '0x74852178f90d0eb377e3637567de596a9d3164c5c1f3c740a6ab22cea03efad2', title: 'Nikola Tesla', category: 'portraits' },
  { tx: '0x6d0a83e6517e093ffb405cd5ee00fc0cd170ee3a47a420deb4825c4ee89e448b', title: 'Mandala', category: 'nature',
    note: "A symmetrical mandala-like heightmap, by the wallet that marked Terraforms' first birthday on [#9379](/dreams/9379)." },
  { tx: '0x6bdbb7c899170da60e97c7d7faed1d2909a802a07f3c85d7f267f63426dfd76a', title: 'Toroidal vortex', category: 'art',
    note: 'A toroidal field vortex, by the wallet that dreamt the Flower on [#6454](/dreams/6454) and the Mandala on [#7999](/dreams/7999).' },
  { tx: '0x0c438e178d69136a75d7b489a9921ef38bae5471682fef0184f5ee001f875bf8', title: 'First mandala tool dream', category: 'nature',
    note: 'The first mandala committed using the [Terraform Mandala](https://www.terraformmandala.xyz) site. [Launch post on X](https://x.com/TerraformsOTC/status/2052142093863137766).' },
  { tx: '0xc4e35865ca17911c89550c9b84b9f677a32639a5d3a1921fab306aca7ab38ec0', title: 'First sealed message', category: 'milestones',
    note: 'The first dream carrying a hidden sealed message inside its heightmap, made with [Terraform Mandala Seal](https://www.terraformmandala.xyz/seal). [Launch post on X](https://x.com/TerraformsOTC/status/2125250739417051236).' },
  { tx: '0x3645e4885176102242737ec6ef9f0395d3f64ccdd5c38c9cc49aefd0d5595f6b', title: 'Anime portrait', category: 'portraits',
    note: 'A v2 anime portrait, by the wallet that also dreamt [CryptoPunk](/dreams/2058), [The Great Wave](/dreams/3349) and [San Francisco 49ers](/dreams/9904).' },
  { tx: '0x73a07499472bf85cbc2cdf1ac10e4bb5ac25a5148519e9b4d40f81faff7a9749', title: 'Pepe', category: 'pop',
    note: "A Pepe dreamt onto a [Pepo](/zones/pepo) parcel, by the wallet that marked Terraforms' first birthday on [#9379](/dreams/9379) four days earlier." },
  { tx: '0xaa2776b4645a695d353b59c345aed316b4abf0200e588f22975bca064b123fd8', title: '101 = 5', category: 'milestones',
    note: "Terraforms' fifth birthday, marked on the day: 101, five in binary, on a [Mecha](/zones/mecha) parcel in biome 58, which draws in only 0, 1 and a dot. Dreamt by [artibian](https://x.com/artibian0x), who tells the story behind it in [Terraforms: Creation Within Creation](https://x.com/artibian0x/status/2134015124604334199)." },
  { tx: '0x11ac4a11b414b65a500168a6f830a1757deb87a543c2e29484f76f3e97d8540f', title: '5 years today', slug: '1955-5-years', category: 'milestones',
    note: 'Terraforms\' fifth birthday, marked on the day: a 5 inside a one-cell border, with "5 years today." inscribed in the grain around it, made with [Terraform Mandala Seal](https://www.terraformmandala.xyz/seal). [Read the inscription](https://www.terraformmandala.xyz/seal/decode/1955/26650344). [Post on X](https://x.com/TerraformsOTC/status/2133557402641535196).' },
  { tx: '0x65faa3598cd4cb036d2d7bae7f23a279e5db283b51a0337d1af37b2a079d01b1', title: 'Mathcastles logo, reinstated', slug: '1955-logo', category: 'milestones',
    note: 'The Mathcastles logo, back on the parcel where it was [first dreamt in 2022](/dreams/1955) and dreamt over ten days later. Drawn inside a one-cell border, with "VOCATUS ATQUE NON VOCATUS DEUS ADERIT" ("called or not called, God will be present") inscribed in the grain, made with [Terraform Mandala Seal](https://www.terraformmandala.xyz/seal). [Read the inscription](https://www.terraformmandala.xyz/seal/decode/1955/26658056). The motto is carved over the door of Carl Jung\'s house in Küsnacht, and #1955 is a Godmode parcel. On the Mathcastles Discord, 113 said the logo is a character 113 made in 2015, before Mathcastles: "something that might be simple to draw that could be re-used". 113 "scribbled a quick version of that character" in early versions of an EVM demake of Quill, the VR drawing app, talked about as Mathcastles\' potential first project. Asked whether it is a Minotaur, 113 said "I started to retcon that idea onto it".' },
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

for (const { tx: hash, title, category, note, slug: givenSlug, renderer: forcedRenderer, selfReferential } of DREAMS) {
  if (!category) throw new Error(`${hash}: missing category`);
  const prev = existingByTx.get(hash.toLowerCase());
  const prevSlug = prev ? (givenSlug || String(prev.tokenId)) : null;
  const htmlReady = prevSlug && fs.existsSync(path.join(ROOT, 'public/dreams', `${prevSlug}.html`));
  const rendererChanged = prev
    ? (Boolean(prev.rendererOverride) !== Boolean(forcedRenderer) || (forcedRenderer && prev.renderer !== forcedRenderer))
    : false;
  const matchesOnly = !ONLY || ONLY.has(hash.toLowerCase()) || (prev && (
    ONLY.has(String(prev.tokenId)) || ONLY.has(prev.slug.toLowerCase()) || ONLY.has(prevSlug.toLowerCase())
  ));
  const shouldFetch = REFRESH || !prev || !htmlReady || rendererChanged || (ONLY && matchesOnly);

  if (!shouldFetch) {
    const entry = {
      ...prev,
      slug: prevSlug,
      title,
      category,
    };
    if (note) entry.note = note;
    else delete entry.note;
    if (forcedRenderer) entry.rendererOverride = true;
    else delete entry.rendererOverride;
    if (selfReferential) entry.selfReferential = true;
    else delete entry.selfReferential;
    out.push(entry);
    continue;
  }

  const tx = await rpc('eth_getTransactionByHash', [hash]);
  const rc = await rpc('eth_getTransactionReceipt', [hash]);
  const blk = await rpc('eth_getBlockByNumber', [tx.blockNumber, false]);
  if (rc.status !== '0x1') throw new Error(`${hash}: reverted`);
  const at = tx.blockNumber;
  const callAt = (to, data) => rpc('eth_call', [{ to, data: '0x' + data }, at]);

  let tokenId;
  let canvas;
  const input = tx.input.slice(2);
  if (tx.to?.toLowerCase() === TERRAFORMS && input.slice(0, 8) === SEL.commitDreamToCanvas) {
    tokenId = Number(BigInt('0x' + input.slice(8, 72)));
    canvas = [];
    for (let i = 1; i <= 16; i++) canvas.push(BigInt('0x' + input.slice(8 + i * 64, 8 + (i + 1) * 64)));
  } else {
    // Contract-mediated commit (e.g. an appointed dreamer contract): recover tokenId from
    // Terraforms' Terraformed(uint256,address) log and the 16 canvas words at tx.blockNumber.
    const tfLogs = (rc.logs || []).filter(
      (l) => l.address?.toLowerCase() === TERRAFORMS && l.topics?.[0]?.toLowerCase() === TERRAFORMED_TOPIC
    );
    if (tfLogs.length !== 1) throw new Error(`${hash}: not commitDreamToCanvas and expected 1 Terraformed log, found ${tfLogs.length}`);
    tokenId = Number(BigInt('0x' + tfLogs[0].data.slice(2, 66)));
    canvas = [];
    for (let i = 0; i < 16; i++) {
      canvas.push(BigInt(await callAt(TERRAFORMS, SEL.tokenToCanvasData + word(tokenId) + word(i))));
    }
  }
  const rows = [];
  for (let i = 0; i < 16; i++) {
    const s = canvas[i].toString().padStart(64, '0');
    rows.push(s.slice(0, 32), s.slice(32));
  }

  // Everything below is read at the dream's block: the parcel as it was then.
  const htmlThen = decodeString(await callAt(TERRAFORMS, SEL.tokenHTMLOf + word(tokenId)));
  const placement = await callAt(TERRAFORMS, SEL.tokenToPlacement + word(tokenId));
  const status = Number(BigInt(await callAt(TERRAFORMS, SEL.tokenToStatus + word(tokenId))));
  const origin = status === 3 || status === 4;
  const args = word(status) + placement.slice(2) + (await getSeedHex()).slice(2) + word(0)
    + word(5 * 32) + word(16) + canvas.map(word).join('');
  let rendererThen = null;
  for (let i = 0; rendererThen == null; i++) {
    let addr;
    try { addr = '0x' + (await callAt(TERRAFORMS, SEL.tokenURIAddresses + word(i))).slice(26); } catch { break; }
    if (decodeString(await callAt(addr, SEL.tokenHTML + args)) === htmlThen) rendererThen = RENDERER_NAMES[i] ?? `renderer ${i}`;
  }
  if (!rendererThen) throw new Error(`${hash}: no renderer draws this heightmap as #${tokenId} showed at block ${Number(BigInt(at))}`);

  let html = htmlThen;
  let renderer = rendererThen;
  if (forcedRenderer) {
    const idx = RENDERER_NAMES.indexOf(forcedRenderer);
    if (idx < 0) throw new Error(`${hash}: unknown forced renderer ${forcedRenderer}`);
    const addr = '0x' + (await call(TERRAFORMS, SEL.tokenURIAddresses + word(idx))).slice(26);
    html = decodeString(await call(addr, SEL.tokenHTML + args));
    renderer = forcedRenderer;
  }

  // A second dream on one parcel takes its own slug, which names its files too.
  const slug = givenSlug || String(tokenId);
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`${hash}: invalid slug ${JSON.stringify(slug)} (must match ^[a-z0-9-]+$)`);
  fs.writeFileSync(path.join(ROOT, 'public/dreams', `${slug}.html`), html);

  const traits = parseTokenURI(decodeString(await callAt(TERRAFORMS, SEL.tokenURI + word(tokenId))));
  const dreamer = tx.from.toLowerCase();
  out.push({
    slug,
    title,
    category,
    ...(note ? { note } : {}),
    ...(selfReferential ? { selfReferential: true } : {}),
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
    ...(forcedRenderer ? { rendererOverride: true } : {}),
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
