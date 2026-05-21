import type { LibGuardConfig } from '../utils/config.js';

export interface ApiAdvisory {
  id: string;
  title: string;
  severity: string;
  category: string;
  summary: string;
  sourceUrl: string;
  externalIds: string[];
}

export interface CheckResponse {
  status: 'clean' | 'blocked';
  advisories: ApiAdvisory[];
}

export interface BatchResponse {
  clean: Array<{ name: string; version: string }>;
  blocked: Array<{
    name: string;
    version: string;
    status: 'blocked';
    advisories: ApiAdvisory[];
  }>;
}

const REQUEST_TIMEOUT_MS = 5000;

export async function apiBatchCheck(
  packages: Array<{ name: string; version: string }>,
  config: LibGuardConfig,
): Promise<BatchResponse> {
  const url = `${config.apiUrl}/check/batch`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packages, ecosystem: 'npm' }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    return await response.json() as BatchResponse;
  } finally {
    clearTimeout(timeout);
  }
}

export async function apiSingleCheck(
  name: string,
  version: string,
  config: LibGuardConfig,
): Promise<CheckResponse> {
  const url = `${config.apiUrl}/check?name=${encodeURIComponent(name)}&version=${encodeURIComponent(version)}&ecosystem=npm`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    return await response.json() as CheckResponse;
  } finally {
    clearTimeout(timeout);
  }
}
