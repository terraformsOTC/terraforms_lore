import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DreamFrame from '@/components/DreamFrame';
import DreamFacts from '@/components/DreamFacts';
import DreamCard from '@/components/DreamCard';
import { dreams, dreamerName, dreamDate } from '@/data/dreamsUtil';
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
  const others = dreams.filter((d) => d !== shown);

  return (
    <div className="content-wrapper">
      <Header />
      <main className="flex-1 px-6">
        <h1 className="text-3xl mb-2">notable dreams</h1>
        <p className="text-sm mb-12 dim-55" style={{ lineHeight: '1.6', maxWidth: '70ch' }}>
          A dream is a heightmap a parcel's owner, or the dreamer they appoint, commits on-chain. Each one here is drawn
          as its parcel showed it when the dream went in, by the renderer the parcel used then, so it shows even if
          the parcel has been dreamt over since.
        </p>

        <section className="mb-16">
          <h2 className="text-sm mb-4 dim-55">on display</h2>
          <div className="grid gap-10" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(277px, 1fr))', maxWidth: 960 }}>
            <div style={{ maxWidth: 400 }}>
              <DreamFrame dream={shown} eager />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap mb-6">
                <h3 className="text-2xl">
                  <Link href={`/dreams/${shown.slug}`} style={{ color: 'inherit' }}>{shown.title}</Link>
                </h3>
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
                <p className="text-sm mb-6 dim-80" style={{ lineHeight: '1.7', whiteSpace: 'pre-line', maxWidth: '60ch' }}>{renderWithLinks(shown.note)}</p>
              )}
              <DreamFacts dream={shown} live={live} />
              <Link href={`/dreams/${shown.slug}`} className="inline-block text-xs mt-5 dim-55">heightmap and the parcel today →</Link>
            </div>
          </div>
        </section>

        <section className="mb-20">
          <h2 className="text-sm mb-4 dim-55">other notable dreams</h2>
          <div className="grid-border" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
            {others.map((d) => (
              <DreamCard key={d.slug} slug={d.slug} tokenId={d.tokenId} title={d.title} date={dreamDate(d.time)} dreamer={dreamerName(d)} selfReferential={d.selfReferential} />
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
