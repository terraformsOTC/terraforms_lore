import { unstable_cache } from 'next/cache';

// Whether a notable dream is still the one showing on its parcel. A parcel shows
// its canvas only while Terraformed (status 2, or 4 for an origin parcel); after
// the owner's enterDream it daydreams again (1 or 3) and the canvas is hidden,
// and a later commit overwrites it. Read from the Terraforms contract, cached
// for ten minutes.

const TERRAFORMS = '0x4e1f41613c9084fdb9e34e11fae9412427480e56';
const RPCS = (process.env.ETH_RPC_URLS || 'https://ethereum-rpc.publicnode.com,https://eth.drpc.org').split(',');
const STATUS = '0x6f705c08'; // tokenToStatus(uint256)
const CANVAS = '0xb9173bb6'; // tokenToCanvasData(uint256,uint256)
const word = (n) => BigInt(n).toString(16).padStart(64, '0');

async function readParcel(tokenId) {
  const calls = [STATUS + word(tokenId), ...Array.from({ length: 16 }, (_, i) => CANVAS + word(tokenId) + word(i))];
  const body = JSON.stringify(calls.map((data, id) => ({
    jsonrpc: '2.0', id, method: 'eth_call', params: [{ to: TERRAFORMS, data }, 'latest'],
  })));
  for (const url of RPCS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      });
      const out = await res.json();
      if (!Array.isArray(out)) continue;
      const results = calls.map((_, id) => out.find((r) => r.id === id)?.result);
      if (results.some((r) => typeof r !== 'string' || !/^0x[0-9a-f]{64}$/i.test(r))) continue;
      return {
        status: Number(BigInt(results[0])),
        canvas: results.slice(1).map((r) => BigInt(r).toString()),
      };
    } catch {
      // try the next RPC
    }
  }
  return null;
}

const cachedParcel = unstable_cache(readParcel, ['dream-parcel'], { revalidate: 600 });

/** 'live' | 'over' (dreamt over since) | 'daydream' (daydreaming again) | null (unknown). */
export async function dreamLive(dream) {
  const parcel = await cachedParcel(dream.tokenId);
  if (!parcel) return null;
  if (parcel.status !== 2 && parcel.status !== 4) return 'daydream';
  const same = parcel.canvas.every((w, i) => w === BigInt(dream.rows[2 * i] + dream.rows[2 * i + 1]).toString());
  return same ? 'live' : 'over';
}
