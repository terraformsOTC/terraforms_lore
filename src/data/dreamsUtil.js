import dreams from './dreams.json';
import { zones } from './zones';
import { biomePages } from './biomes';

// Built from chain by scripts/build-dreams.mjs, oldest first.
export { dreams };
export { DREAM_CATEGORIES, DREAM_CATEGORY_ORDER } from './dreamCategories';

export const shortAddress = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const dreamerName = (d) => d.ens || shortAddress(d.dreamer);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function dreamDate(iso, withTime = false) {
  const d = new Date(iso);
  const date = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  if (!withTime) return date;
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${date}, ${hh}:${mm} UTC`;
}

// Two on-chain zone names differ in spelling/casing from zones.js.
const ZONE_ALIASES = { kippsun: 'kippsunn' };

export const zoneHref = (name) => {
  if (!name) return null;
  const key = ZONE_ALIASES[name.toLowerCase()] || name.toLowerCase();
  const z = zones.find((z) => z.name.toLowerCase() === key);
  return z ? `/zones/${z.id}` : null;
};

export const biomeHref = (n) => {
  const b = biomePages.find((b) => b.id === `biome-${n}`);
  return b ? `/biomes/${b.id}` : null;
};
