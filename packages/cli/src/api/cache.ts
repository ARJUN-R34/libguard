import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

interface CacheEntry {
  status: 'clean' | 'blocked';
  advisories: Array<{
    id: string;
    title: string;
    severity: string;
    category: string;
    summary: string;
    sourceUrl: string;
    externalIds: string[];
  }>;
  cachedAt: number;
}

interface CacheStore {
  [key: string]: CacheEntry;
}

const CACHE_DIR = join(homedir(), '.libguard');
const CACHE_FILE = join(CACHE_DIR, 'cache.json');

export function getCachedResult(
  name: string,
  version: string,
  ttlMinutes: number,
): CacheEntry | null {
  const store = readCache();
  const key = `${name}@${version}`;
  const entry = store[key];

  if (!entry) return null;

  const ageMs = Date.now() - entry.cachedAt;
  const ttlMs = ttlMinutes * 60 * 1000;

  if (ageMs > ttlMs) return null;

  return entry;
}

export function setCachedResult(
  name: string,
  version: string,
  entry: Omit<CacheEntry, 'cachedAt'>,
): void {
  const store = readCache();
  const key = `${name}@${version}`;

  store[key] = {
    ...entry,
    cachedAt: Date.now(),
  };

  writeCache(store);
}

export function setCachedBatch(
  results: Array<{ name: string; version: string; status: 'clean' | 'blocked'; advisories?: any[] }>,
): void {
  const store = readCache();

  for (const result of results) {
    const key = `${result.name}@${result.version}`;
    store[key] = {
      status: result.status,
      advisories: result.advisories ?? [],
      cachedAt: Date.now(),
    };
  }

  writeCache(store);
}

function readCache(): CacheStore {
  try {
    if (!existsSync(CACHE_FILE)) return {};
    const raw = readFileSync(CACHE_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeCache(store: CacheStore): void {
  try {
    if (!existsSync(CACHE_DIR)) {
      mkdirSync(CACHE_DIR, { recursive: true });
    }
    writeFileSync(CACHE_FILE, JSON.stringify(store), 'utf-8');
  } catch {
    // cache write failures are non-fatal
  }
}
