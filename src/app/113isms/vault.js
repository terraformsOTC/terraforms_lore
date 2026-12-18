'use client';

import sealed from './sealed.json';

// Client-side AES-256-GCM unsealing (PBKDF2-SHA-256 key derivation).
// Only ciphertext ships in the repo; the exported raw key (not the password)
// is kept in sessionStorage so navigation within the same tab stays open.

const KEY_STORE = '113isms:key';

const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const toB64 = (u8) => {
  let out = '';
  for (let i = 0; i < u8.length; i++) out += String.fromCharCode(u8[i]);
  return btoa(out);
};

async function keyFromPassword(password) {
  const base = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: fromB64(sealed.salt),
      iterations: sealed.iterations,
    },
    base,
    { name: 'AES-GCM', length: 256 },
    true,
    ['decrypt']
  );
}

async function unsealIndexWithKey(key) {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromB64(sealed.iv) },
    key,
    fromB64(sealed.ct)
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

export async function unlockWithPassword(password) {
  const key = await keyFromPassword(password.trim());
  const data = await unsealIndexWithKey(key);
  try {
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key));
    sessionStorage.setItem(KEY_STORE, toB64(raw));
  } catch {
    // Private browsing mode may disallow sessionStorage; fall back silently.
  }
  return data;
}

export async function restoreSession() {
  try {
    const saved = sessionStorage.getItem(KEY_STORE);
    if (!saved) return null;
    const key = await crypto.subtle.importKey(
      'raw',
      fromB64(saved),
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    return await unsealIndexWithKey(key);
  } catch {
    try {
      sessionStorage.removeItem(KEY_STORE);
    } catch {
      // ignore
    }
    return null;
  }
}

export async function loadTranscript(indexData, slug) {
  const entry = indexData?.transcriptBlobs?.[slug];
  if (!entry) return null;
  const res = await fetch(entry.file);
  if (!res.ok) throw new Error(`Failed to fetch transcript (${res.status})`);
  const ct = await res.arrayBuffer();
  const key = await crypto.subtle.importKey(
    'raw',
    fromB64(indexData.contentKey),
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromB64(entry.iv) },
    key,
    ct
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
