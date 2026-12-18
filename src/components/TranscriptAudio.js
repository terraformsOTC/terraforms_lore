// Presentational audio player for a transcript/recording, pinned at the top of
// its (podcast-style) page.
//
// Supported `audio` shapes:
//   { mp3, sizeLabel?, durationLabel? }  → native player + download mp3 link
//   { m4a, sizeLabel?, durationLabel? }  → native player + download m4a link
//   { external: { label, url } }          → "listen out" link
//   null / undefined                      → renders nothing

function meta(audio) {
  return [audio.durationLabel, audio.sizeLabel].filter(Boolean).join(' · ');
}

export default function TranscriptAudio({ audio, slug, audioRef }) {
  if (!audio) return null;

  // --- external host (e.g. the original podcast) ----------------------------
  if (audio.external) {
    return (
      <div className="audio-shell mb-8">
        <a
          href={audio.external.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm dim-85"
          style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
        >
          &#9654; listen on {audio.external.label} &#8599;
        </a>
        <p className="text-xs mt-2 dim-35">
          hosted by the original publisher &mdash; opens in a new tab
        </p>
      </div>
    );
  }

  // --- self-hosted audio (mp3 or m4a) ---------------------------------------
  const src = audio.m4a || audio.mp3;
  const ext = audio.m4a ? 'm4a' : 'mp3';
  if (src) {
    const filename = slug ? `${slug}.${ext}` : undefined;
    return (
      <div className="audio-shell mb-8">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio ref={audioRef} className="audio-native" controls preload="none" src={src} />
        <div className="flex items-center justify-between mt-3 text-xs">
          <a
            href={src}
            download={filename}
            className="dim-65"
            style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
          >
            download {ext} &darr;
          </a>
          {meta(audio) && <span className="dim-35">{meta(audio)}</span>}
        </div>
      </div>
    );
  }

  return null;
}
