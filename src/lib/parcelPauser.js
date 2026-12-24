// A parcel that plays while pointed at and holds still, exactly where it was, when
// the pointer leaves: the way terraforms.art's catalogue cards behave (2026-12-24).
//
// The render's HTML goes into a sandboxed srcdoc frame with a small script at the
// top of its <head>. Until the page posts "play" into the frame, that script holds
// the render's clock: setInterval callbacks are skipped, requestAnimationFrame
// callbacks wait (the first few run, so a renderer that draws in one shows a
// picture), and every CSS animation is paused. "still" holds it again. Nothing is
// reset, so the next "play" carries on from the same frame.
//
// Keep in step with the copies on the Estimator and Mandalas sites.

export const PAUSER =
  '<script>(function () {' +
  'var still = true, held = [], boot = 3, si = window.setInterval, raf = window.requestAnimationFrame.bind(window);' +
  'var st = document.createElement("style");' +
  'st.textContent = "*,*::before,*::after{animation-play-state:paused!important}";' +
  '(document.head || document.documentElement).appendChild(st);' +
  'window.setInterval = function (fn, ms) { var args = [].slice.call(arguments, 2); return si(function () { if (!still) fn.apply(null, args); }, ms); };' +
  'window.requestAnimationFrame = function (fn) { if (still && boot <= 0) { held.push(fn); return 0; } if (still) boot--; return raf(fn); };' +
  'addEventListener("message", function (e) {' +
  '  if (e.data !== "play" && e.data !== "still") return;' +
  '  still = e.data === "still"; st.disabled = !still;' +
  '  if (!still) { var q = held; held = []; q.forEach(raf); }' +
  '});' +
  '})();</script>';

/** The render's HTML with the pauser first in its <head>. */
export function withPauser(html) {
  const head = /<head[^>]*>/i.exec(html);
  if (head) return html.slice(0, head.index + head[0].length) + PAUSER + html.slice(head.index + head[0].length);
  return PAUSER + html;
}

const cache = new Map();

/** A render's HTML, fetched once per page per URL. */
export function loadHtml(url) {
  if (!cache.has(url)) {
    const p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.text();
      })
      .catch((err) => {
        cache.delete(url); // a later hover asks again
        throw err;
      });
    cache.set(url, p);
  }
  return cache.get(url);
}
