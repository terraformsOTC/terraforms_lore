'use client';

import { useState, useMemo } from 'react';
import DreamCard from '@/components/DreamCard';
import { DREAM_CATEGORIES, DREAM_CATEGORY_ORDER } from '@/data/dreamCategories';

export default function DreamsGallery({ items }) {
  const [categoryFilter, setCategoryFilter] = useState('all');

  const groups = useMemo(() => {
    const byCat = new Map(DREAM_CATEGORY_ORDER.map((k) => [k, []]));
    for (const item of items) {
      const bucket = byCat.get(item.category);
      if (bucket) bucket.push(item);
    }
    return DREAM_CATEGORY_ORDER
      .map((key) => ({ key, ...DREAM_CATEGORIES[key], items: byCat.get(key) || [] }))
      .filter((g) => g.items.length > 0);
  }, [items]);

  const visibleGroups = categoryFilter === 'all'
    ? groups
    : groups.filter((g) => g.key === categoryFilter);

  return (
    <section className="mb-20">
      <div className="flex flex-wrap gap-2 mb-8">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className="text-xs btn-text"
          style={{
            padding: '3px 7px',
            border: `1px solid ${categoryFilter === 'all' ? 'rgba(232,232,232,0.55)' : 'rgba(232,232,232,0.2)'}`,
            color: categoryFilter === 'all' ? 'rgba(232,232,232,0.9)' : 'rgba(232,232,232,0.5)',
            opacity: categoryFilter === 'all' ? 1 : 0.65,
            transition: 'opacity 0.15s',
          }}
        >
          all categories ({items.length})
        </button>
        {groups.map((g) => {
          const isActive = categoryFilter === g.key;
          return (
            <button
              type="button"
              key={g.key}
              onClick={() => setCategoryFilter(g.key)}
              className="text-xs btn-text"
              style={{
                padding: '3px 7px',
                border: `1px solid ${isActive ? g.color : 'rgba(232,232,232,0.2)'}`,
                color: isActive ? g.color : 'rgba(232,232,232,0.5)',
                opacity: isActive ? 1 : 0.65,
                transition: 'opacity 0.15s',
              }}
            >
              {g.label} ({g.items.length})
            </button>
          );
        })}
      </div>

      {visibleGroups.map((g) => (
        <div key={g.key} id={`cat-${g.key}`} className="mb-14">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <h2 className="text-sm" style={{ color: g.color }}>
              {g.label}
              <span className="dim-40 ml-2 text-xs">{g.items.length}</span>
            </h2>
          </div>
          <div className="grid-border" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
            {g.items.map((d) => (
              <DreamCard
                key={d.slug}
                slug={d.slug}
                tokenId={d.tokenId}
                title={d.title}
                date={d.date}
                dreamer={d.dreamer}
                selfReferential={d.selfReferential}
              />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
