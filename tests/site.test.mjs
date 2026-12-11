import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

const dreams = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/dreams.json'), 'utf8'));
const { DREAM_CATEGORIES } = await import(path.join(ROOT, 'src/data/dreamCategories.js'));
const { zones } = await import(path.join(ROOT, 'src/data/zones.js'));
const { biomes, biomePages } = await import(path.join(ROOT, 'src/data/biomes.js'));
const { parseDreamState } = await import(path.join(ROOT, 'src/lib/canvasRenderer.js'));
const nextConfig = require(path.join(ROOT, 'next.config.js'));

test('every dream has matching HTML render, WebP poster, and matches next.config dreamRenderHeaders', async () => {
  const rules = await nextConfig.headers();
  const dreamRule = rules.find((r) => r.source.startsWith('/dreams/'));
  assert.ok(dreamRule, 'next.config.js must define a /dreams/ header rule');

  // Extract the :file(...) regex from Next.js route syntax '/dreams/:file(<pattern>)'
  const m = dreamRule.source.match(/^\/dreams\/:file\((.+)\)$/);
  assert.ok(m, `unexpected /dreams/ header source pattern: ${dreamRule.source}`);
  const fileRe = new RegExp(`^${m[1]}$`);

  const xfo = dreamRule.headers.find((h) => h.key === 'X-Frame-Options')?.value;
  assert.equal(xfo, 'SAMEORIGIN', 'dream renders must allow SAMEORIGIN framing');

  const slugs = new Set();
  const txs = new Set();
  for (let i = 0; i < dreams.length; i++) {
    const d = dreams[i];
    assert.ok(!slugs.has(d.slug), `duplicate dream slug: ${d.slug}`);
    slugs.add(d.slug);
    assert.ok(!txs.has(d.tx.toLowerCase()), `duplicate dream tx: ${d.tx}`);
    txs.add(d.tx.toLowerCase());

    assert.match(`${d.slug}.html`, fileRe, `${d.slug}.html must match next.config.js dreamRenderHeaders rule (${dreamRule.source})`);
    assert.ok(fs.existsSync(path.join(ROOT, 'public/dreams', `${d.slug}.html`)), `missing public/dreams/${d.slug}.html`);
    assert.ok(fs.existsSync(path.join(ROOT, 'public/dreams', `${d.slug}.webp`)), `missing public/dreams/${d.slug}.webp`);

    assert.equal(d.rows.length, 32, `${d.slug}: expected 32 heightmap rows`);
    for (const row of d.rows) {
      assert.match(row, /^[0-9]{32}$/, `${d.slug}: invalid heightmap row`);
    }
    if (i > 0) {
      assert.ok(dreams[i - 1].time <= d.time, `dreams.json must stay sorted chronologically (${dreams[i - 1].slug} vs ${d.slug})`);
    }
    assert.ok(d.category && DREAM_CATEGORIES[d.category], `${d.slug}: invalid or missing category ${JSON.stringify(d.category)}`);
  }
  assert.ok(!slugs.has('616') && !slugs.has('295'), 'removed dreams #616 and #295 must stay absent');
});

test('zoneHref resolves every dream zone and known on-chain spelling variants', () => {
  const aliases = { kippsun: 'kippsunn' };
  const resolveZone = (name) => {
    const key = aliases[name.toLowerCase()] || name.toLowerCase();
    return zones.find((z) => z.name.toLowerCase() === key)?.id ?? null;
  };

  for (const d of dreams) {
    if (d.zone) assert.ok(resolveZone(d.zone), `dream ${d.slug} zone ${d.zone} not found in zones.js`);
    if (d.biome != null) {
      assert.ok(biomes.some((b) => b.id === `biome-${d.biome}`), `dream ${d.slug} biome ${d.biome} not found in biomes.js`);
    }
  }
  assert.ok(resolveZone('Kippsun'), 'Kippsun (on-chain spelling) must resolve');
  assert.ok(resolveZone('pfpfpfpbbx80'), 'pfpfpfpbbx80 (on-chain casing) must resolve');
});

test('zones and biomes have unique IDs', () => {
  assert.equal(new Set(zones.map((z) => z.id)).size, zones.length, 'duplicate zone IDs');
  assert.equal(new Set(biomes.map((b) => b.id)).size, biomes.length, 'duplicate biome IDs');
  assert.equal(new Set(biomePages.map((b) => b.id)).size, biomePages.length, 'duplicate biomePage IDs');
});

test('internal note links resolve and public/dreams has no orphan assets', () => {
  const dreamSlugs = new Set(dreams.map((d) => d.slug));
  const zoneIds = new Set(zones.map((z) => z.id));
  const biomePageIds = new Set(biomePages.map((b) => b.id));
  const linkRe = /\[([^\]]+)\]\(([^)]+)\)/g;

  for (const d of dreams) {
    if (!d.note) continue;
    for (const m of d.note.matchAll(linkRe)) {
      const href = m[2];
      if (!href.startsWith('/')) continue;
      if (href.startsWith('/dreams/')) {
        assert.ok(dreamSlugs.has(href.slice(8)), `${d.slug}: broken dream link ${href}`);
      } else if (href.startsWith('/zones/')) {
        assert.ok(zoneIds.has(href.slice(7)), `${d.slug}: broken zone link ${href}`);
      } else if (href.startsWith('/biomes/')) {
        assert.ok(biomePageIds.has(href.slice(8)), `${d.slug}: broken biome link ${href}`);
      }
    }
  }

  const diskFiles = fs.readdirSync(path.join(ROOT, 'public/dreams'));
  for (const f of diskFiles) {
    const m = f.match(/^([a-z0-9-]+)\.(html|webp)$/);
    assert.ok(m && dreamSlugs.has(m[1]), `orphan or unexpected file in public/dreams: ${f}`);
  }

  const selfRef = dreams.filter((d) => d.selfReferential);
  assert.ok(selfRef.length >= 3, 'expected at least 3 self-referential dreams');
  for (const d of selfRef) {
    const z = zones.find((z) => z.name.toLowerCase() === d.zone.toLowerCase());
    assert.ok(z && z.status === 'confirmed', `${d.slug}: self-referential dream must match a confirmed zone in zones.js`);
  }
});

test('GIF exporter parser handles every dream HTML and CSP allows data: fonts', async () => {
  const rules = await nextConfig.headers();
  const siteRule = rules.find((r) => r.source === '/(.*)');
  const csp = siteRule?.headers.find((h) => h.key === 'Content-Security-Policy')?.value || '';
  assert.match(csp, /font-src[^;]*\bdata:/, 'site CSP must allow font-src data: for Mathcastles canvas GIF rendering');

  for (const d of dreams) {
    const html = fs.readFileSync(path.join(ROOT, 'public/dreams', `${d.slug}.html`), 'utf8');
    const state = parseDreamState(html, { isOrigin: Boolean(d.origin), heightmap: d.rows.join('') });
    assert.ok(state.fontFaces.length >= 1, `${d.slug}: expected embedded @font-face`);
    assert.equal(state.constants.version, d.renderer, `${d.slug}: renderer version mismatch`);
    assert.ok(Number.isFinite(state.constants.SEED), `${d.slug}: missing SEED`);
    assert.ok(state.keyframes.length >= 2, `${d.slug}: expected @keyframes x stops`);
    assert.ok(Object.keys(state.animClasses).length >= 1, `${d.slug}: expected animated CSS classes (including Hyper/Pulse steps(1))`);
    assert.ok(state.charSet.length >= 1, `${d.slug}: empty charSet`);
    assert.ok(state.mainSet.length >= 1, `${d.slug}: empty mainSet`);
  }
});
