import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DreamFrame from '@/components/DreamFrame';
import DreamFacts from '@/components/DreamFacts';
import DreamsGallery from '@/components/DreamsGallery';
import ExportGifButton from '@/components/ExportGifButton';
import { dreams, dreamerName, dreamDate, DREAM_CATEGORIES } from '@/data/dreamsUtil';
import { dreamLive } from '@/lib/dreamLive';
import { renderWithLinks } from '@/components/linkText';

export const metadata = {
  title: 'Notable dreams — Terraform Lore',
  description: 'Heightmaps dreamt onto Terraforms parcels, each drawn from its own transaction.',
  alternates: { canonical: 'https://terraformlore.xyz/dreams' },
};

// A different dream is on display on each visit.
export const dynamic = 'force-dynamic';

export default async function DreamsPage() {
  const shown = dreams[Math.floor(Math.random() * dreams.length)];
  const live = await dreamLive(shown);
  const shownCat = DREAM_CATEGORIES[shown.category];
  const galleryItems = dreams.map((d) => ({
    slug: d.slug,
    tokenId: d.tokenId,
    title: d.title,
    category: d.category,
    date: dreamDate(d.time),
    dreamer: dreamerName(d),
    selfReferential: Boolean(d.selfReferential),
  }));

  return (
    <div className="content-wrapper">
      <Header />
      <main className="flex-1 px-6">
        <h1 className="text-3xl mb-2">notable dreams</h1>
        <p className="text-sm mb-12 dim-70" style={{ lineHeight: '1.6' }}>
          A dream is a heightmap a parcel's owner, or the dreamer they appoint, commits on-chain. Each one here is drawn
          as its parcel showed it when the dream went in, by the renderer the parcel used then, so it shows even if
          the parcel has been dreamt over since.
        </p>

        <section className="mb-16">
          <h2 className="text-sm mb-4 dim-55">on display</h2>
          {/* Three equal blocks on a wide screen: the render, the title and note, the record
              (2026-12-19: the record under the note ran down past the render). Stacked below lg. */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
            <div className="flex flex-col gap-3 w-full max-w-[400px] lg:max-w-none">
              <DreamFrame dream={shown} eager />
              <ExportGifButton
                slug={shown.slug}
                tokenId={shown.tokenId}
                heightmap={shown.rows.join('')}
                isOrigin={Boolean(shown.origin)}
              />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap mb-6">
                <h3 className="text-2xl">
                  <Link href={`/dreams/${shown.slug}`} style={{ color: 'inherit' }}>{shown.title}</Link>
                </h3>
                {shownCat && (
                  <span
                    className="text-xs px-1 shrink-0"
                    style={{ color: shownCat.color, border: `1px solid ${shownCat.color}66` }}
                  >
                    {shownCat.label}
                  </span>
                )}
                {shown.selfReferential && (
                  <span
                    className="text-xs px-1 shrink-0"
                    style={{ color: '#34d399', border: '1px solid rgba(52, 211, 153, 0.45)' }}
                    title="References the zone of the parcel it was dreamt on"
                  >
                    self-referential
                  </span>
                )}
              </div>
              {shown.note && (
                <p className="text-sm dim-80" style={{ lineHeight: '1.7', whiteSpace: 'pre-line' }}>{renderWithLinks(shown.note)}</p>
              )}
            </div>
            <div>
              <DreamFacts dream={shown} live={live} />
              <Link href={`/dreams/${shown.slug}`} className="inline-block text-xs mt-5 dim-55">heightmap and the parcel today →</Link>
            </div>
          </div>
        </section>

        <DreamsGallery items={galleryItems} />
      </main>
      <Footer />
    </div>
  );
}
