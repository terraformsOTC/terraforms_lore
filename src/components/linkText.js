import Link from 'next/link';

// Minimal inline renderer for markdown-style [text](url) links in descriptions and notes.
export function renderWithLinks(text) {
  if (!text) return text;
  const regex = /\[([^\]]+)\]\(([^)]+)\)/g;
  const out = [];
  let last = 0;
  let m;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const href = m[2];
    const style = { textDecoration: 'underline', textUnderlineOffset: '2px' };
    out.push(
      href.startsWith('/') ? (
        <Link key={m.index} href={href} style={style}>
          {m[1]}
        </Link>
      ) : (
        <a key={m.index} href={href} target="_blank" rel="noopener noreferrer" style={style}>
          {m[1]}
        </a>
      )
    );
    last = regex.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
