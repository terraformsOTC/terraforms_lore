'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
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

  const audioRef = useRef(null);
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
  const canSeek = Boolean(t.audio?.m4a || t.audio?.mp3);
  const ytUrl = t.source?.url?.includes('youtube.com/watch') ? t.source.url : null;
  const hasTimestamps = t.turns.some((turn) =>
    turn.paras.some((p) => typeof p === 'object' && p?.ts)
  );

  const seekTo = (sec) => {
    const el = audioRef.current;
    if (!el || sec == null) return;
    const jump = () => {
      el.currentTime = sec;
      el.play?.().catch(() => {});
    };
    if (el.readyState >= 1) {
      jump();
    } else {
      el.addEventListener('loadedmetadata', jump, { once: true });
      el.load();
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="content-wrapper">
      <Header />
      <main className="flex-1 px-6">
        <Link href="/113isms" className="text-xs dim-50">
          [&larr; 113isms]
        </Link>

        <header className="mt-6 mb-10">
          <p className="text-xs mb-2 dim-50" style={{ letterSpacing: '0.04em' }}>
            {t.kind} &middot; {t.date}
          </p>
          <h1 className="text-3xl mb-4">{t.title}</h1>
          {t.blurb && (
            <p className="text-sm dim-70 mb-6" style={{ lineHeight: '1.65' }}>
              {t.blurb}
            </p>
          )}
          <TranscriptAudio audio={t.audio} slug={t.slug} audioRef={audioRef} />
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
            Auto-transcribed and lightly cleaned for readability — stutters and
            filler words removed, wording otherwise unchanged.
            {hasTimestamps && canSeek ? ' Click any timestamp to jump the audio player.' : ''}
            {' '}Errors are the machine&apos;s.
          </p>
        </header>

        <article className="w-full">
          {t.image && (
            <figure
              className="mb-6 md:float-right md:ml-8 md:mb-5 md:w-[420px] lg:w-[480px]"
              style={{
                border: '1px solid rgba(232, 232, 232, 0.14)',
                padding: '10px',
                backgroundColor: 'rgba(232, 232, 232, 0.02)',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={t.image.dataUrl}
                alt={t.image.alt}
                className="block w-full h-auto"
              />
              {t.image.caption && (
                <figcaption className="text-xs dim-45 mt-2" style={{ lineHeight: '1.5' }}>
                  {t.image.caption}
                </figcaption>
              )}
            </figure>
          )}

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
              {turn.paras.map((rawPara, pi) => {
                const text = typeof rawPara === 'string' ? rawPara : rawPara.text;
                const ts = typeof rawPara === 'object' ? rawPara.ts : null;
                const sec = typeof rawPara === 'object' ? rawPara.sec : null;
                const inlineImg = typeof rawPara === 'object' ? rawPara.image : null;
                return (
                  <Fragment key={pi}>
                    {inlineImg && (
                      <figure
                        className="my-5 md:my-1 md:float-right md:clear-right md:ml-8 md:mb-6 md:w-96 lg:w-[432px]"
                        style={{
                          border: '1px solid rgba(232, 232, 232, 0.14)',
                          padding: '10px',
                          backgroundColor: 'rgba(232, 232, 232, 0.02)',
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={inlineImg.dataUrl}
                          alt={inlineImg.alt}
                          loading="lazy"
                          className="block w-full h-auto"
                        />
                        {inlineImg.caption && (
                          <figcaption className="text-xs dim-45 mt-2" style={{ lineHeight: '1.45' }}>
                            {inlineImg.caption}
                          </figcaption>
                        )}
                      </figure>
                    )}
                    <p
                      className="text-sm dim-85 mb-3"
                      style={{ lineHeight: '1.75' }}
                    >
                      {ts && canSeek && sec != null && (
                        <button
                          type="button"
                          onClick={() => seekTo(sec)}
                          title={`Jump audio to ${ts}`}
                          className="btn-text text-xs dim-45 mr-2.5"
                          style={{ letterSpacing: '0.02em' }}
                        >
                          [{ts}]
                        </button>
                      )}
                      {ts && !canSeek && ytUrl && sec != null && (
                        <a
                          href={`${ytUrl}&t=${sec}s`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open video at ${ts}`}
                          className="text-xs dim-45 mr-2.5"
                          style={{ letterSpacing: '0.02em' }}
                        >
                          [{ts}]
                        </a>
                      )}
                      {ts && !canSeek && !ytUrl && (
                        <span
                          className="text-xs dim-45 mr-2.5"
                          style={{ letterSpacing: '0.02em' }}
                        >
                          [{ts}]
                        </span>
                      )}
                      {text}
                    </p>
                  </Fragment>
                );
              })}
            </div>
          ))}
        </article>

        <div className="clear-both mt-12 mb-4">
          <Link href="/113isms" className="text-xs dim-50">
            [&larr; back to 113isms]
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
