"""Still posters for the /dreams cards: public/dreams/<tokenId>.webp.

The cards show a still and animate only while hovered, since a page of
animating renders runs slowly. A still is one real moment of the live
animation, and some moments are blank or washed out (a Pulse parcel between
colour cycles), so the frame is picked by eye:

  python3 scripts/dream-posters.py frames [tokenId ...]
      Plays each render (public/dreams/<id>.html, from build-dreams.mjs) and
      saves 16 frames half a second apart to .dream-frames/<id>/01-16.png.

  python3 scripts/dream-posters.py pick 6454:4 3349:10 ...
      Writes frame N of each as public/dreams/<id>.webp (776x1120).

Needs Python Playwright and a Chrome; set CHROME to its binary (the default is
the patched Chrome for Testing on the Mac mini).
"""

import base64
import glob
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
RENDERS = ROOT / 'public' / 'dreams'
FRAMES = ROOT / '.dream-frames'
WIDTH, HEIGHT, SCALE = 388, 560, 2  # the renderer's viewBox, at 2x
WEBP_QUALITY = 0.9


def chrome():
    if os.environ.get('CHROME'):
        return os.environ['CHROME']
    found = glob.glob(os.path.expanduser(
        '~/.cache/puppeteer/chrome/mac_arm-*/*/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'))
    if not found:
        sys.exit('Set CHROME to a Chrome binary.')
    return sorted(found)[-1]


def browser(p):
    return p.chromium.launch(executable_path=chrome(), chromium_sandbox=True)


def frames(ids):
    with sync_playwright() as p:
        b = browser(p)
        page = b.new_page(viewport={'width': WIDTH, 'height': HEIGHT}, device_scale_factor=SCALE)
        for tid in ids:
            out = FRAMES / str(tid)
            out.mkdir(parents=True, exist_ok=True)
            page.goto((RENDERS / f'{tid}.html').as_uri())
            page.evaluate('() => document.fonts.ready')
            for k in range(1, 17):
                page.wait_for_timeout(500)
                page.screenshot(path=str(out / f'{k:02d}.png'))
            print(f'#{tid}: {out}')
        b.close()


def pick(choices):
    with sync_playwright() as p:
        b = browser(p)
        page = b.new_page()
        for choice in choices:
            tid, k = choice.split(':')
            png = (FRAMES / tid / f'{int(k):02d}.png').read_bytes()
            url = page.evaluate(
                """async ([src, q]) => {
                    const img = new Image();
                    img.src = src;
                    await img.decode();
                    const c = document.createElement('canvas');
                    c.width = img.naturalWidth;
                    c.height = img.naturalHeight;
                    c.getContext('2d').drawImage(img, 0, 0);
                    return c.toDataURL('image/webp', q);
                }""",
                ['data:image/png;base64,' + base64.b64encode(png).decode(), WEBP_QUALITY],
            )
            assert url.startswith('data:image/webp;base64,'), 'Chrome did not encode WebP'
            dest = RENDERS / f'{tid}.webp'
            dest.write_bytes(base64.b64decode(url.split(',', 1)[1]))
            print(f'#{tid}: frame {k} -> {dest.relative_to(ROOT)} ({dest.stat().st_size // 1024} KB)')
        b.close()


if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in ('frames', 'pick'):
        sys.exit(__doc__)
    if sys.argv[1] == 'frames':
        ids = sys.argv[2:] or [d['tokenId'] for d in json.loads((ROOT / 'src' / 'data' / 'dreams.json').read_text())]
        frames(ids)
    else:
        pick(sys.argv[2:])
