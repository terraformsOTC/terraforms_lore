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

  const { transcriptIndex, otherMaterials } = data;
  const recordingsByYear = [];
  for (const t of transcriptIndex) {
    const year = String(t.dateSort || t.date || '').slice(0, 4) || 'Other';
    const last = recordingsByYear[recordingsByYear.length - 1];
    if (last && last.year === year) {
      last.items.push(t);
    } else {
      recordingsByYear.push({ year, items: [t] });
    }
  }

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
            {recordingsByYear.map(({ year, items }) => (
              <div key={year} className="mb-12">
                <div
                  className="flex items-center gap-4 mb-6"
                  aria-label={`Recordings from ${year}`}
                >
                  <h3
                    className="text-lg dim-65 shrink-0"
                    style={{ letterSpacing: '0.08em' }}
                  >
                    {year}
                  </h3>
                  <div
                    className="flex-1"
                    style={{ borderTop: '1px solid rgba(232, 232, 232, 0.12)' }}
                  />
                </div>
                <ul className="flex flex-col">
                  {items.map((t) => {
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
                          <h4 className="text-lg mb-2">
                            <Link
                              href={href}
                              style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                            >
                              {t.title} &rarr;
                            </Link>
                          </h4>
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
              </div>
            ))}
          </section>

          {/* 2 — other materials -------------------------------------------- */}
          <section className="mb-16">
            <SectionHeading
              label="other materials"
              blurb="Talks from others 113 has cited as influences on their thinking."
            />
            <ul className="flex flex-col">
              {otherMaterials.map((m) => (
                <li key={m.url} className="mb-10 flex items-start gap-5">
                  {m.thumb && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={m.thumb}
                      alt={m.thumbAlt || m.title}
                      className="block w-20 h-20 sm:w-24 sm:h-24 object-cover shrink-0"
                      style={{ border: '1px solid rgba(232, 232, 232, 0.14)' }}
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs mb-1 dim-50" style={{ letterSpacing: '0.04em' }}>
                      {m.author} &middot; {m.kind} &middot; {m.year}
                    </p>
                    <h4 className="text-lg mb-2">
                      <a
                        href={m.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                      >
                        {m.title} &#8599;
                      </a>
                    </h4>
                    {m.note && (
                      <p className="text-sm dim-70" style={{ lineHeight: '1.65' }}>
                        {m.note}
                      </p>
                    )}
                  </div>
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
