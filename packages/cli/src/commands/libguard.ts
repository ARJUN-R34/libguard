import { execa } from 'execa';
import { parseInstallArgs } from '../utils/parse-args.js';
import { checkPackages, type BlockedPackage } from '../registry/check.js';
import { printBlocked, printClean, printError, printWarning } from '../utils/output.js';
import { loadConfig, type LibGuardConfig } from '../utils/config.js';
import { apiBatchCheck } from '../api/client.js';
import { getCachedResult, setCachedBatch } from '../api/cache.js';

interface ProtectOptions {
  allow?: string[];
  strict?: boolean;
  cache?: boolean;
  verbose?: boolean;
}

const SUPPORTED_PACKAGE_MANAGERS = ['npm', 'pnpm', 'yarn'] as const;
const INSTALL_COMMANDS = ['install', 'i', 'add', 'ci'] as const;
const SEVERITY_ORDER = { low: 0, medium: 1, high: 2, critical: 3 } as const;

export async function libguard(
  pm: string,
  command: string,
  args: string[],
  options: ProtectOptions,
): Promise<void> {
  if (!SUPPORTED_PACKAGE_MANAGERS.includes(pm as any)) {
    printError(`Unsupported package manager: ${pm}. Use npm, pnpm, or yarn.`);
    process.exit(3);
  }

  const isInstallCommand = INSTALL_COMMANDS.includes(command as any);

  if (!isInstallCommand) {
    await passthrough(pm, [command, ...args]);
    return;
  }

  const config = loadConfig();
  const mergedOptions = mergeOptions(options, config);
  const packages = parseInstallArgs(args);
  const allowSet = buildAllowSet(mergedOptions.allow, config.allow);

  if (packages.length === 0) {
    await resolveAndCheckTree(pm, [command, ...args], allowSet, config, mergedOptions);
    return;
  }

  const packagesToCheck = packages
    .filter((pkg) => !allowSet.has(`${pkg.name}@${pkg.version}`))
    .map((pkg) => ({ name: pkg.name, version: pkg.version ?? 'latest' }));

  if (packagesToCheck.length === 0) {
    await passthrough(pm, [command, ...args]);
    return;
  }

  const results = await checkWithFallback(packagesToCheck, config, mergedOptions);
  const { blockers, warnings } = filterBySeverity(results.blocked, config.blockLevel);

  if (warnings.length > 0) {
    printWarning(warnings);
  }

  if (blockers.length > 0) {
    printBlocked(blockers);
    process.exit(1);
  }

  printClean(results.checked);
  await passthrough(pm, [command, ...args]);
}

interface CheckResults {
  checked: number;
  blocked: BlockedPackage[];
}

async function checkWithFallback(
  packages: Array<{ name: string; version: string }>,
  config: LibGuardConfig,
  options: ProtectOptions,
): Promise<CheckResults> {
  const useCache = options.cache !== false;

  if (useCache) {
    const { cached, uncached } = splitByCache(packages, config.cacheTtlMinutes);

    if (uncached.length === 0) {
      const blocked = cached.filter((c) => c.status === 'blocked').map(toBlockedPackage);
      return { checked: packages.length, blocked };
    }

    const freshResults = await fetchFromApiOrFallback(uncached, config, options);

    const allBlocked = [
      ...cached.filter((c) => c.status === 'blocked').map(toBlockedPackage),
      ...freshResults.blocked,
    ];

    return { checked: packages.length, blocked: allBlocked };
  }

  return fetchFromApiOrFallback(packages, config, options);
}

async function fetchFromApiOrFallback(
  packages: Array<{ name: string; version: string }>,
  config: LibGuardConfig,
  options: ProtectOptions,
): Promise<CheckResults> {
  try {
    const apiResult = await apiBatchCheck(packages, config);

    const cacheEntries = [
      ...apiResult.clean.map((p) => ({ ...p, status: 'clean' as const })),
      ...apiResult.blocked.map((p) => ({
        name: p.name,
        version: p.version,
        status: 'blocked' as const,
        advisories: p.advisories,
      })),
    ];
    setCachedBatch(cacheEntries);

    const blocked: BlockedPackage[] = apiResult.blocked.map((p) => ({
      name: p.name,
      version: p.version,
      advisory: {
        id: p.advisories[0]?.id ?? 'unknown',
        title: p.advisories[0]?.title ?? 'Malicious package detected',
        summary: p.advisories[0]?.summary ?? '',
        severity: p.advisories[0]?.severity ?? 'critical',
        category: p.advisories[0]?.category ?? 'malicious',
        sourceUrl: p.advisories[0]?.sourceUrl ?? '',
        externalIds: p.advisories[0]?.externalIds ?? [],
      },
    }));

    return { checked: packages.length, blocked };
  } catch (error) {
    if (options.strict) {
      printError('API unreachable and strict mode is enabled. Aborting.');
      process.exit(2);
    }

    if (options.verbose) {
      console.log('[libguard] API unreachable, falling back to local registry');
    }

    return checkPackages(packages);
  }
}

function splitByCache(
  packages: Array<{ name: string; version: string }>,
  ttlMinutes: number,
): {
  cached: Array<{ name: string; version: string; status: 'clean' | 'blocked'; advisories?: any[] }>;
  uncached: Array<{ name: string; version: string }>;
} {
  const cached: Array<{ name: string; version: string; status: 'clean' | 'blocked'; advisories?: any[] }> = [];
  const uncached: Array<{ name: string; version: string }> = [];

  for (const pkg of packages) {
    const hit = getCachedResult(pkg.name, pkg.version, ttlMinutes);
    if (hit) {
      cached.push({ name: pkg.name, version: pkg.version, status: hit.status, advisories: hit.advisories });
    } else {
      uncached.push(pkg);
    }
  }

  return { cached, uncached };
}

function toBlockedPackage(entry: { name: string; version: string; advisories?: any[] }): BlockedPackage {
  const adv = entry.advisories?.[0];
  return {
    name: entry.name,
    version: entry.version,
    advisory: {
      id: adv?.id ?? 'cached',
      title: adv?.title ?? 'Malicious package (cached)',
      summary: adv?.summary ?? '',
      severity: adv?.severity ?? 'critical',
      category: adv?.category ?? 'malicious',
      sourceUrl: adv?.sourceUrl ?? '',
      externalIds: adv?.externalIds ?? [],
    },
  };
}

async function resolveAndCheckTree(
  pm: string,
  fullArgs: string[],
  allowSet: Set<string>,
  config: LibGuardConfig,
  options: ProtectOptions,
): Promise<void> {
  try {
    const dryRunArgs = buildDryRunArgs(pm, fullArgs);
    const dryRunResult = await execa(pm, dryRunArgs, { reject: false });

    if (dryRunResult.stdout) {
      const tree = parseDryRunOutput(dryRunResult.stdout);
      const packagesToCheck = tree.filter(
        (pkg) => !allowSet.has(`${pkg.name}@${pkg.version}`),
      );

      if (packagesToCheck.length > 0) {
        const results = await checkWithFallback(packagesToCheck, config, options);
        const { blockers, warnings } = filterBySeverity(results.blocked, config.blockLevel);

        if (warnings.length > 0) {
          printWarning(warnings);
        }

        if (blockers.length > 0) {
          printBlocked(blockers);
          process.exit(1);
        }

        printClean(results.checked);
      }
    }
  } catch {
    if (options.verbose) {
      console.log('[libguard] Could not resolve dependency tree via dry-run, checking direct deps only');
    }
  }

  await passthrough(pm, fullArgs);
}

function buildDryRunArgs(pm: string, fullArgs: string[]): string[] {
  switch (pm) {
    case 'npm':
      return [...fullArgs, '--dry-run', '--json'];
    case 'pnpm':
      return [...fullArgs, '--dry-run'];
    case 'yarn':
      return [...fullArgs, '--dry-run'];
    default:
      return [...fullArgs, '--dry-run', '--json'];
  }
}

function parseDryRunOutput(stdout: string): Array<{ name: string; version: string }> {
  try {
    const data = JSON.parse(stdout);
    const packages: Array<{ name: string; version: string }> = [];

    if (data.added) {
      for (const entry of data.added) {
        const name = entry.name ?? entry.package;
        const version = entry.version;
        if (name && version) {
          packages.push({ name, version });
        }
      }
    }

    return packages;
  } catch {
    return [];
  }
}

function filterBySeverity(
  blocked: BlockedPackage[],
  blockLevel: string,
): { blockers: BlockedPackage[]; warnings: BlockedPackage[] } {
  const threshold = SEVERITY_ORDER[blockLevel as keyof typeof SEVERITY_ORDER] ?? 2;
  const blockers: BlockedPackage[] = [];
  const warnings: BlockedPackage[] = [];

  for (const pkg of blocked) {
    const pkgSeverity = SEVERITY_ORDER[pkg.advisory.severity as keyof typeof SEVERITY_ORDER] ?? 0;
    if (pkgSeverity >= threshold) {
      blockers.push(pkg);
    } else {
      warnings.push(pkg);
    }
  }

  return { blockers, warnings };
}

function buildAllowSet(cliAllow?: string[], configAllow?: string[]): Set<string> {
  const set = new Set<string>();
  if (cliAllow) cliAllow.forEach((a) => set.add(a));
  if (configAllow) configAllow.forEach((a) => set.add(a));
  return set;
}

function mergeOptions(cliOptions: ProtectOptions, config: LibGuardConfig): ProtectOptions {
  return {
    ...cliOptions,
    strict: cliOptions.strict ?? config.strict,
    allow: [...(cliOptions.allow ?? []), ...config.allow],
  };
}

async function passthrough(pm: string, args: string[]): Promise<void> {
  const result = await execa(pm, args, {
    stdio: 'inherit',
    reject: false,
  });
  process.exit(result.exitCode ?? 0);
}
