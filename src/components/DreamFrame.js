// A dream drawn on its own parcel by the renderer it used when dreamt, from the
// HTML that scripts/build-dreams.mjs read from chain. Sandboxed: scripts run,
// but the frame has no access to this site.
export default function DreamFrame({ dream, interactive = true, eager = false }) {
  return (
    <div className="bg-placeholder" style={{ position: 'relative', width: '100%', aspectRatio: '277 / 400' }}>
      <iframe
        src={`/dreams/${dream.slug}.html`}
        title={`${dream.title}, dreamt on parcel #${dream.tokenId}`}
        loading={eager ? 'eager' : 'lazy'}
        scrolling="no"
        sandbox="allow-scripts"
        tabIndex={interactive ? undefined : -1}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none', display: 'block', pointerEvents: interactive ? 'auto' : 'none' }}
      />
    </div>
  );
}
