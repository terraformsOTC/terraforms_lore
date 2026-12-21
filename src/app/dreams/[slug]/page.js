import { notFound } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DreamFrame from '@/components/DreamFrame';
import HeightmapGrid from '@/components/HeightmapGrid';
import DreamFacts from '@/components/DreamFacts';
import ExportGifButton from '@/components/ExportGifButton';
import { dreams, dreamerName, dreamDate } from '@/data/dreamsUtil';
import { dreamLive } from '@/lib/dreamLive';
import { renderWithLinks } from '@/components/linkText';

// "On the parcel now" is read from chain; refresh it every ten minutes.
export const revalidate = 600;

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

export default async function DreamPage({ params }) {
  const { slug } = await params;
  const i = dreams.findIndex((d) => d.slug === slug);
  if (i < 0) notFound();
  const d = dreams[i];
  const prev = dreams[i - 1];
  const next = dreams[i + 1];
  const live = await dreamLive(d);

  return (
    <div className="content-wrapper">
      <Header />
      <main className="flex-1 px-6">
        <Link href="/dreams" className="text-xs dim-55">← notable dreams</Link>
        {/* Three equal blocks on a wide screen, as the gallery's dream on display (2026-12-21): the render,
            the title and note, the record. Stacked below lg, title and note first as before. */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start mt-4 mb-12">
          <div className="flex flex-col gap-3 w-full max-w-[400px] lg:max-w-none">
            <DreamFrame dream={d} eager />
            <ExportGifButton
              slug={d.slug}
              tokenId={d.tokenId}
              heightmap={d.rows.join('')}
              isOrigin={Boolean(d.origin)}
            />
          </div>
          <div className="order-first lg:order-none">
            <div className="flex items-center gap-3 flex-wrap mb-2">
              <h1 className="text-3xl">{d.title}</h1>
              {d.selfReferential && (
                <span
                  className="text-xs px-1 shrink-0"
                  style={{ color: '#34d399', border: '1px solid rgba(52, 211, 153, 0.45)' }}
                  title="References the zone of the parcel it was dreamt on"
                >
                  self-referential
                </span>
              )}
            </div>
            <p className={`text-sm dim-55 ${d.note ? 'mb-6' : ''}`}>dreamt on #{d.tokenId} · {dreamDate(d.time)}</p>
            {d.note && (
              <p className="text-sm dim-80" style={{ lineHeight: '1.7', whiteSpace: 'pre-line' }}>{renderWithLinks(d.note)}</p>
            )}
          </div>
          <div>
            <DreamFacts dream={d} live={live} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mb-16 items-start">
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
