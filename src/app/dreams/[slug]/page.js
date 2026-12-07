import { notFound } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DreamFrame from '@/components/DreamFrame';
import HeightmapGrid from '@/components/HeightmapGrid';
import { dreams, dreamerName, dreamDate, shortAddress, zoneHref, biomeHref } from '@/data/dreamsUtil';

export function generateStaticParams() {
  return dreams.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const d = dreams.find((d) => d.slug === slug);
  if (!d) return {};
  return {
    title: `${d.title} (#${d.tokenId}) — notable dreams — Terraform Lore`,
    description: `Dreamt on Terraforms parcel #${d.tokenId} by ${dreamerName(d)}, ${dreamDate(d.time)}.`,
    alternates: { canonical: `https://terraformlore.xyz/dreams/${d.slug}` },
  };
}

const ext = { target: '_blank', rel: 'noopener noreferrer' };

function Row({ label, children }) {
  return (
    <div className="flex justify-between items-center gap-4 py-3 border-bottom">
      <span className="text-xs dim-55">{label}</span>
      <span className="text-xs dim-80 text-right">{children}</span>
    </div>
  );
}

export default async function DreamPage({ params }) {
  const { slug } = await params;
  const i = dreams.findIndex((d) => d.slug === slug);
  if (i < 0) notFound();
  const d = dreams[i];
  const prev = dreams[i - 1];
  const next = dreams[i + 1];
  const zone = zoneHref(d.zone);
  const biome = biomeHref(d.biome);

  return (
    <div className="content-wrapper">
      <Header />
      <main className="flex-1 px-6">
        <Link href="/dreams" className="text-xs dim-55">← notable dreams</Link>
        <h1 className="text-3xl mt-4 mb-2">{d.title}</h1>
        <p className="text-sm mb-10 dim-55">dreamt on #{d.tokenId} · {dreamDate(d.time)}</p>

        <div className="grid gap-10 mb-12" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(277px, 1fr))', maxWidth: 960 }}>
          <div style={{ maxWidth: 360 }}>
            <DreamFrame dream={d} eager />
          </div>
          <div>
            <div className="border-top">
              <Row label="parcel">
                <a href={`https://www.terraformestimator.xyz/?token=${d.tokenId}`} {...ext}>#{d.tokenId} ↗</a>
              </Row>
              <Row label="zone">{zone ? <Link href={zone}>{d.zone}</Link> : d.zone}</Row>
              <Row label="biome">{biome ? <Link href={biome}>{d.biome}</Link> : d.biome}</Row>
              <Row label="level">{d.level}</Row>
              <Row label="chroma">{d.chroma}</Row>
              {d.origin && <Row label="origin">yes</Row>}
              <Row label="dreamer">
                <a href={`https://terraformexplorer.xyz/dreamers/${d.dreamer}`} {...ext} title={d.dreamer}>{dreamerName(d)} ↗</a>
              </Row>
              <Row label="dreamt">{dreamDate(d.time, true)}</Row>
              <Row label="block">
                <a href={`https://etherscan.io/block/${d.block}`} {...ext}>{d.block.toLocaleString('en-US')} ↗</a>
              </Row>
              <Row label="transaction">
                <a href={`https://etherscan.io/tx/${d.tx}`} {...ext}>{shortAddress(d.tx)} ↗</a>
              </Row>
            </div>
          </div>
        </div>

        <div className="grid gap-10 mb-16" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(277px, 1fr))', maxWidth: 960 }}>
          <div>
            <h2 className="text-sm mb-3">heightmap</h2>
            <HeightmapGrid rows={d.rows} />
          </div>
          <div style={{ maxWidth: 360 }}>
            <h2 className="text-sm mb-3">#{d.tokenId} now</h2>
            <div className="bg-placeholder" style={{ position: 'relative', width: '100%', aspectRatio: '277 / 400' }}>
              <iframe
                src={`https://tokens.mathcastles.xyz/terraforms/token-html/${d.tokenId}`}
                title={`Parcel #${d.tokenId} as it is now`}
                loading="lazy"
                scrolling="no"
                sandbox="allow-scripts"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none', display: 'block' }}
              />
            </div>
            <p className="text-xs mt-2 dim-40">The parcel as it is today, which may be a later dream.</p>
          </div>
        </div>

        <div className="flex justify-between gap-6 mb-20 text-xs">
          {prev ? <Link href={`/dreams/${prev.slug}`} className="dim-55">← {prev.title}</Link> : <span />}
          {next ? <Link href={`/dreams/${next.slug}`} className="dim-55">{next.title} →</Link> : <span />}
        </div>
      </main>
      <Footer />
    </div>
  );
}
