import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DreamFrame from '@/components/DreamFrame';
import { dreams, dreamerName, dreamDate } from '@/data/dreamsUtil';

export const metadata = {
  title: 'Notable dreams — Terraform Lore',
  description: 'Heightmaps dreamt onto Terraforms parcels, each drawn from its own transaction.',
  alternates: { canonical: 'https://terraformlore.xyz/dreams' },
};

export default function DreamsPage() {
  return (
    <div className="content-wrapper">
      <Header />
      <main className="flex-1 px-6">
        <h1 className="text-3xl mb-2">notable dreams</h1>
        <p className="text-sm mb-10 dim-55" style={{ lineHeight: '1.6', maxWidth: '70ch' }}>
          A dream is a heightmap a parcel's owner, or the dreamer they appoint, commits on-chain. Each one here is drawn
          from its own transaction, on the parcel it was dreamt on, so it shows even if that parcel has
          been dreamt over since.
        </p>

        <div className="grid-border mb-20" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
          {dreams.map((d) => (
            <Link key={d.slug} href={`/dreams/${d.slug}`} className="card-border p-4 block" style={{ color: 'inherit' }}>
              <DreamFrame dream={d} interactive={false} />
              <p className="text-sm mt-3">{d.title}</p>
              <p className="text-xs mt-1 dim-55">#{d.tokenId} · {dreamDate(d.time)}</p>
              <p className="text-xs mt-1 dim-40">{dreamerName(d)}</p>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
