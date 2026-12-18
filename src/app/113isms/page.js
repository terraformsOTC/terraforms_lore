'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import UnlockForm from './UnlockForm';
import { getCachedSession, restoreSession } from './vault';

function SectionHeading({ label, blurb }) {
  return (
    <div className="mb-8" style={{ borderTop: '1px solid rgba(232, 232, 232, 0.14)', paddingTop: '18px' }}>
      <h2 className="text-2xl" style={{ letterSpacing: '0.03em' }}>{label}</h2>
      {blurb && <p className="text-sm mt-2 dim-45" style={{ lineHeight: '1.6' }}>{blurb}</p>}
    </div>
  );
}

export default function OneThirteenismsPage() {
  const [data, setData] = useState(() => getCachedSession());
  const [checked, setChecked] = useState(() => Boolean(getCachedSession()));

  useEffect(() => {
    if (data) return undefined;
    let active = true;
    restoreSession().then((restored) => {
      if (!active) return;
      if (restored) setData(restored);
      setChecked(true);
    });
    return () => {
      active = false;
    };
  }, [data]);

  if (!data) {
    return (
      <div className="content-wrapper">
        <Header />
        <main className="flex-1 px-6">
          {checked && <UnlockForm onOpen={setData} />}
        </main>
        <Footer />
      </div>
    );
  }

  const { transcriptIndex, quoteGroups, otherMaterials } = data;

  return (
    <div className="content-wrapper">
      <Header />
      <main className="flex-1 px-6">
        <h1 className="text-4xl mb-3">113isms</h1>
        <p className="text-sm mb-14 dim-70" style={{ lineHeight: '1.6' }}>
          Recordings, quotes, and influences from the Mathcastles co-founder.
          Scavenged from various sources, thank you to those who have shared stuff with me.
        </p>

        <div>
          {/* 1 — audio recordings & transcripts ------------------------------ */}
          <section className="mb-16">
            <SectionHeading
              label="audio recordings & transcripts"
              blurb="Full conversations — open any title to listen and read the transcript."
            />
            <ul className="flex flex-col">
              {transcriptIndex.map((t) => {
                const href = `/113isms/transcripts/${t.slug}`;
                const audioTag = t.audio
                  ? t.audio.external
                    ? 'external audio'
                    : '▶ audio'
                  : 'transcript only';
                return (
                  <li key={t.slug} className="mb-10 flex items-start gap-5">
                    {t.thumb && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={t.thumb}
                        alt={t.thumbAlt || t.title}
                        className="block w-20 h-20 sm:w-24 sm:h-24 object-cover shrink-0"
                        style={{ border: '1px solid rgba(232, 232, 232, 0.14)' }}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs mb-1 dim-50" style={{ letterSpacing: '0.04em' }}>
                        {t.kind} &middot; {t.date} &middot; {audioTag}
                      </p>
                      <h3 className="text-lg mb-2">
                        <Link
                          href={href}
                          style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                        >
                          {t.title} &rarr;
                        </Link>
                      </h3>
                      {t.blurb && (
                        <p className="text-sm dim-70" style={{ lineHeight: '1.65' }}>
                          {t.blurb}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* 2 — quotes ------------------------------------------------------ */}
          <section className="mb-16">
            <SectionHeading
              label="quotes"
              blurb="Pithier pulls, grouped by source. Where the full talk lives here, the source links through to it."
            />
            {quoteGroups.map((group) => (
              <div key={group.source} className="mb-11">
                {group.transcript ? (
                  <Link
                    href={`/113isms/transcripts/${group.transcript}`}
                    className="inline-block text-xs mb-4 dim-65"
                    style={{ letterSpacing: '0.04em', textDecoration: 'underline', textUnderlineOffset: '2px' }}
                  >
                    {group.source} &rarr;
                  </Link>
                ) : (
                  <p className="text-xs mb-4 dim-50" style={{ letterSpacing: '0.04em' }}>
                    {group.source}
                  </p>
                )}
                <ul className="flex flex-col">
                  {group.items.map((item, i) =>
                    item.type === 'quote' ? (
                      <li
                        key={i}
                        className="mb-5"
                        style={{ borderLeft: '1px solid rgba(232, 232, 232, 0.18)', paddingLeft: '14px' }}
                      >
                        <p className="text-sm dim-85" style={{ lineHeight: '1.6' }}>
                          &ldquo;{item.text}&rdquo;
                        </p>
                        {item.note && <p className="text-xs mt-1 dim-35">{item.note}</p>}
                      </li>
                    ) : (
                      <li key={i} className="mb-5" style={{ paddingLeft: '14px' }}>
                        <p className="text-sm dim-45" style={{ lineHeight: '1.6' }}>
                          <span className="dim-40">&rsaquo;&nbsp;</span>
                          {item.text}
                        </p>
                      </li>
                    )
                  )}
                </ul>
              </div>
            ))}
          </section>

          {/* 3 — other materials -------------------------------------------- */}
          <section className="mb-16">
            <SectionHeading
              label="other materials"
              blurb="Talks from others 113 has cited as influences on their thinking."
            />
            <ul className="flex flex-col">
              {otherMaterials.map((m) => (
                <li key={m.url} className="mb-8">
                  <p className="text-xs mb-1 dim-50" style={{ letterSpacing: '0.04em' }}>
                    {m.author} &middot; {m.kind} &middot; {m.year}
                  </p>
                  <h3 className="text-base mb-2">
                    <a
                      href={m.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                    >
                      {m.title} &#8599;
                    </a>
                  </h3>
                  {m.note && (
                    <p className="text-sm dim-45" style={{ lineHeight: '1.6' }}>
                      {m.note}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
