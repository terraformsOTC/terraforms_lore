'use client';

import sealed from './sealed.json';

// Client-side AES-256-GCM unsealing (PBKDF2-SHA-256 key derivation).
// Only ciphertext ships in the repo; the exported raw key (not the password)
// is kept in memory + localStorage (with sessionStorage fallback) so clicking
// into talks, opening new tabs, or revisiting stays unlocked.

const KEY_STORE = '113isms:key';
let cachedIndex = null;

function readSavedKey() {
  for (const store of ['localStorage', 'sessionStorage']) {
    try {
      const val = globalThis[store]?.getItem(KEY_STORE);
      if (val) return val;
    } catch {
      // Storage unavailable (e.g. strict privacy mode).
    }
  }
  return null;
}

function writeSavedKey(b64Key) {
  for (const store of ['localStorage', 'sessionStorage']) {
    try {
      globalThis[store]?.setItem(KEY_STORE, b64Key);
    } catch {
      // Storage unavailable; in-memory cache still keeps SPA navigation open.
    }
  }
}

function clearSavedKey() {
  for (const store of ['localStorage', 'sessionStorage']) {
    try {
      globalThis[store]?.removeItem(KEY_STORE);
    } catch {
      // ignore
    }
  }
}

export function getCachedSession() {
  return cachedIndex;
}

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
  cachedIndex = data;
  try {
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key));
    writeSavedKey(toB64(raw));
  } catch {
    // Private browsing mode may disallow storage; in-memory cache remains active.
  }
  return data;
}

export async function restoreSession() {
  if (cachedIndex) return cachedIndex;
  try {
    const saved = readSavedKey();
    if (!saved) return null;
    const key = await crypto.subtle.importKey(
      'raw',
      fromB64(saved),
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    const data = await unsealIndexWithKey(key);
    cachedIndex = data;
    writeSavedKey(saved);
    return data;
  } catch {
    cachedIndex = null;
    clearSavedKey();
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
