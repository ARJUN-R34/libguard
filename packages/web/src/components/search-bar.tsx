'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function SearchBar() {
  const [query, setQuery] = useState('');
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/advisories/${encodeURIComponent(trimmed)}`);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg">
      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search package name (e.g. event-stream)"
          className="glass-input flex-1 rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-500 outline-none transition"
        />
        <button
          type="submit"
          className="rounded-xl bg-amber-500 px-6 py-3 font-medium text-neutral-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 hover:shadow-amber-500/30"
        >
          Search
        </button>
      </div>
    </form>
  );
}
