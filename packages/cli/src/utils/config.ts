import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

export interface LibGuardConfig {
  blockLevel: 'low' | 'medium' | 'high' | 'critical';
  allow: string[];
  strict: boolean;
  apiUrl: string;
  cacheTtlMinutes: number;
}

const DEFAULT_CONFIG: LibGuardConfig = {
  blockLevel: 'high',
  allow: [],
  strict: false,
  apiUrl: 'https://api.libguard.dev/v1',
  cacheTtlMinutes: 15,
};

export function loadConfig(cwd: string = process.cwd()): LibGuardConfig {
  const configPath = resolve(cwd, '.libguardrc');

  if (!existsSync(configPath)) {
    return { ...DEFAULT_CONFIG, ...loadEnvConfig() };
  }

  try {
    const raw = readFileSync(configPath, 'utf-8');
    const fileConfig = JSON.parse(raw);
    return {
      ...DEFAULT_CONFIG,
      ...fileConfig,
      ...loadEnvConfig(),
    };
  } catch {
    return { ...DEFAULT_CONFIG, ...loadEnvConfig() };
  }
}

function loadEnvConfig(): Partial<LibGuardConfig> {
  const env: Partial<LibGuardConfig> = {};

  if (process.env.LIBGUARD_API_URL) {
    env.apiUrl = process.env.LIBGUARD_API_URL;
  }

  if (process.env.LIBGUARD_STRICT === '1') {
    env.strict = true;
  }

  if (process.env.LIBGUARD_BLOCK_LEVEL) {
    env.blockLevel = process.env.LIBGUARD_BLOCK_LEVEL as LibGuardConfig['blockLevel'];
  }

  if (process.env.LIBGUARD_CACHE_TTL) {
    env.cacheTtlMinutes = parseInt(process.env.LIBGUARD_CACHE_TTL, 10);
  }

  return env;
}
