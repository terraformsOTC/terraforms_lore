import Link from 'next/link';
import { dreamerName, dreamDate, shortAddress, zoneHref, biomeHref, DREAM_CATEGORIES } from '@/data/dreamsUtil';

const ext = { target: '_blank', rel: 'noopener noreferrer' };

const LIVE = {
  live: 'yes',
  over: 'no, dreamt over since',
  daydream: 'no, daydreaming again',
};

function Row({ label, children }) {
  return (
    <div className="flex justify-between items-center gap-4 py-3 border-bottom">
      <span className="text-xs dim-55">{label}</span>
      <span className="text-xs dim-80 text-right">{children}</span>
    </div>
  );
}

// The on-chain record of a dream. `live` comes from dreamLive(); unknown leaves the row out.
export default function DreamFacts({ dream: d, live }) {
  const zone = zoneHref(d.zone);
  const biome = biomeHref(d.biome);
  const cat = DREAM_CATEGORIES[d.category];
  return (
    <div className="border-top">
      {cat && (
        <Row label="category">
          <span style={{ color: cat.color }}>{cat.label}</span>
        </Row>
      )}
      <Row label="dreamer">
        <a href={`https://terraformexplorer.xyz/dreamers/${d.dreamer}`} {...ext} title={d.dreamer}>{dreamerName(d)} ↗</a>
      </Row>
      <Row label="dreamt">{dreamDate(d.time, true)}</Row>
      <Row label="parcel">
        <a href={`https://www.terraformestimator.xyz/?token=${d.tokenId}`} {...ext}>#{d.tokenId} ↗</a>
      </Row>
      <Row label="zone">{zone ? <Link href={zone}>{d.zone}</Link> : d.zone}</Row>
      {d.selfReferential && (
        <Row label="self-referential">
          yes{zone ? <> · <Link href={zone} style={{ textDecoration: 'underline', textUnderlineOffset: '2px' }}>matches {d.zone} lore</Link></> : ''}
        </Row>
      )}
      <Row label="biome">{biome ? <Link href={biome}>{d.biome}</Link> : d.biome}</Row>
      <Row label="level">{d.level}</Row>
      <Row label="chroma">{d.chroma}</Row>
      {d.origin && <Row label="origin">yes</Row>}
      {d.renderer && <Row label={d.rendererOverride ? 'renderer shown' : 'renderer then'}>{d.renderer}</Row>}
      {live && <Row label="on the parcel now">{LIVE[live]}</Row>}
      <Row label="block">
        <a href={`https://etherscan.io/block/${d.block}`} {...ext}>{d.block.toLocaleString('en-US')} ↗</a>
      </Row>
      <Row label="transaction">
        <a href={`https://etherscan.io/tx/${d.tx}`} {...ext}>{shortAddress(d.tx)} ↗</a>
      </Row>
    </div>
  );
}
