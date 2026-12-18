'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import TranscriptAudio from '@/components/TranscriptAudio';
import UnlockForm from '../../UnlockForm';
import { getCachedSession, loadTranscript, restoreSession } from '../../vault';

export default function TranscriptPage() {
  const params = useParams();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;

  const [indexData, setIndexData] = useState(() => getCachedSession());
  const [checked, setChecked] = useState(() => Boolean(getCachedSession()));
  const [transcript, setTranscript] = useState(null);
  const [missing, setMissing] = useState(false);
  const [err, setErr] = useState(false);

  useEffect(() => {
    if (indexData) return undefined;
    let active = true;
    restoreSession().then((restored) => {
      if (!active) return;
      if (restored) setIndexData(restored);
      setChecked(true);
    });
    return () => {
      active = false;
    };
  }, [indexData]);

  useEffect(() => {
    if (!indexData || !slug) return undefined;
    let active = true;
    setTranscript(null);
    setMissing(false);
    setErr(false);
    loadTranscript(indexData, slug)
      .then((t) => {
        if (!active) return;
        if (!t) {
          setMissing(true);
        } else {
          setTranscript(t);
          document.title = `${t.title} · 113isms · Terraform Lore`;
        }
      })
      .catch(() => {
        if (active) setErr(true);
      });
    return () => {
      active = false;
    };
  }, [indexData, slug]);

  if (!indexData) {
    return (
      <div className="content-wrapper">
        <Header />
        <main className="flex-1 px-6">
          {checked && <UnlockForm onOpen={setIndexData} />}
        </main>
        <Footer />
      </div>
    );
  }

  if (missing || err) {
    return (
      <div className="content-wrapper">
        <Header />
        <main className="flex-1 px-6">
          <Link href="/113isms" className="text-xs dim-50">
            [&larr; 113isms]
          </Link>
          <p className="text-sm mt-8 dim-70">
            {missing ? 'Transcript not found.' : 'Could not load transcript.'}
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!transcript) {
    return (
      <div className="content-wrapper">
        <Header />
        <main className="flex-1 px-6">
          <Link href="/113isms" className="text-xs dim-50">
            [&larr; 113isms]
          </Link>
          <p className="text-xs mt-8 dim-45">loading…</p>
        </main>
        <Footer />
      </div>
    );
  }

  const t = transcript;

  return (
    <div className="content-wrapper">
      <Header />
      <main className="flex-1 px-6">
        <Link href="/113isms" className="text-xs dim-50">
          [&larr; 113isms]
        </Link>

        <header className="mt-6 mb-10" style={{ maxWidth: '680px' }}>
          <p className="text-xs mb-2 dim-50" style={{ letterSpacing: '0.04em' }}>
            {t.kind} &middot; {t.date}
          </p>
          <h1 className="text-3xl mb-4">{t.title}</h1>
          {t.blurb && (
            <p className="text-sm dim-70 mb-6" style={{ lineHeight: '1.6' }}>
              {t.blurb}
            </p>
          )}
          <TranscriptAudio audio={t.audio} slug={t.slug} />
          {t.source && (
            <p className="text-xs mt-4 dim-50">
              source:{' '}
              <a
                href={t.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="dim-100"
                style={{ textDecoration: 'underline', textUnderlineOffset: '2px' }}
              >
                {t.source.label}
              </a>
            </p>
          )}
          <p className="text-xs mt-4 dim-35" style={{ lineHeight: '1.6' }}>
            Auto-transcribed and lightly cleaned for readability — timestamps,
            stutters and filler words removed, wording otherwise unchanged.
            Errors are the machine&apos;s.
          </p>
        </header>

        <article style={{ maxWidth: '680px' }}>
          {t.turns.map((turn, ti) => (
            <div key={ti} id={`t${ti}`} className="mb-7" style={{ scrollMarginTop: '80px' }}>
              {turn.speaker && (
                <p
                  className={`text-xs mb-2 ${
                    turn.speaker === '113' ? 'dim-70' : 'dim-45'
                  }`}
                  style={{ letterSpacing: '0.06em', textTransform: 'lowercase' }}
                >
                  {turn.speaker}
                </p>
              )}
              {turn.paras.map((p, pi) => (
                <p
                  key={pi}
                  className="text-sm dim-85 mb-3"
                  style={{ lineHeight: '1.75' }}
                >
                  {p}
                </p>
              ))}
            </div>
          ))}
        </article>

        <div className="mt-12 mb-4">
          <Link href="/113isms" className="text-xs dim-50">
            [&larr; back to 113isms]
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
