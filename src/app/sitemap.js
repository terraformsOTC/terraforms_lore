import { zones } from '@/data/zones';
import { biomePages } from '@/data/biomes';
import dreams from '@/data/dreams.json';

const BASE = 'https://terraformlore.xyz';

export default function sitemap() {
  const zoneUrls = zones
    .map((z) => ({
      url: `${BASE}/zones/${z.id}`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    }));

  const biomeUrls = biomePages
    .map((b) => ({
      url: `${BASE}/biomes/${b.id}`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    }));

  return [
    {
      url: BASE,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${BASE}/biomes`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE}/dreams`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    ...zoneUrls,
    ...biomeUrls,
    ...dreams.map((d) => ({
      url: `${BASE}/dreams/${d.slug}`,
      changeFrequency: 'yearly',
      priority: 0.5,
    })),
  ];
}
