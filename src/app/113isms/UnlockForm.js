'use client';

import { useState } from 'react';
import { unlockWithPassword } from './vault';

export default function UnlockForm({ onOpen }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setWrong(false);
    try {
      const data = await unlockWithPassword(password);
      onOpen(data);
    } catch {
      setWrong(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 w-full max-w-xs mt-16">
      <input
        type="password"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          setWrong(false);
        }}
        placeholder="password"
        autoComplete="current-password"
        autoFocus
        aria-label="Password"
        className="px-3 py-2 text-base"
      />
      <button type="submit" className="btn-primary px-3 py-2 text-sm" disabled={busy}>
        {busy ? '[opening…]' : '[open]'}
      </button>
      {wrong && (
        <p className="text-sm m-0" style={{ color: '#f87171' }}>
          Wrong password.
        </p>
      )}
    </form>
  );
}
