import { readFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { checkPackages, type BlockedPackage } from '../registry/check.js';
import { printBlocked, printClean, printError, printWarning } from '../utils/output.js';
import { loadConfig } from '../utils/config.js';
import { apiBatchCheck } from '../api/client.js';

interface ScanOptions {
  path?: string;
  strict?: boolean;
  verbose?: boolean;
}

const SEVERITY_ORDER = { low: 0, medium: 1, high: 2, critical: 3 } as const;

export async function scan(options: ScanOptions): Promise<void> {
  const config = loadConfig();
  const targetDir = options.path ? resolve(options.path) : process.cwd();
  const packageJsonPath = join(targetDir, 'package.json');

  if (!existsSync(packageJsonPath)) {
    printError(`No package.json found at ${targetDir}`);
    process.exit(1);
  }

  let packageJson: Record<string, unknown>;
  try {
    const raw = readFileSync(packageJsonPath, 'utf-8');
    packageJson = JSON.parse(raw);
  } catch {
    printError(`Failed to parse package.json at ${packageJsonPath}`);
    process.exit(1);
  }

  const dependencies = (packageJson.dependencies ?? {}) as Record<string, string>;
  const devDependencies = (packageJson.devDependencies ?? {}) as Record<string, string>;

  const allDeps = [
    ...Object.entries(dependencies).map(([name, version]) => ({ name, version: cleanVersion(version), source: 'dependencies' as const })),
    ...Object.entries(devDependencies).map(([name, version]) => ({ name, version: cleanVersion(version), source: 'devDependencies' as const })),
  ];

  if (allDeps.length === 0) {
    console.log('\n  No dependencies found in package.json\n');
    process.exit(0);
  }

  const packages = allDeps.map(({ name, version }) => ({ name, version }));

  if (options.verbose) {
    console.log(`\n  Scanning ${packages.length} packages from ${packageJsonPath}\n`);
  }

  let blocked: BlockedPackage[] = [];

  try {
    const apiResult = await apiBatchCheck(packages, config);

    blocked = apiResult.blocked.map((item) => ({
      name: item.name,
      version: item.version,
      advisory: item.advisories[0],
    }));
  } catch {
    if (options.strict) {
      printError('API unreachable and --strict mode is enabled');
      process.exit(2);
    }

    if (options.verbose) {
      console.log('  [libguard] API unreachable, falling back to local registry');
    }

    const localResult = checkPackages(packages);
    blocked = localResult.blocked;
  }

  if (blocked.length === 0) {
    printClean(packages.length);
    process.exit(0);
  }

  const blockLevel = config.blockLevel;
  const blockThreshold = SEVERITY_ORDER[blockLevel] ?? SEVERITY_ORDER.high;

  const critical = blocked.filter(
    (b) => SEVERITY_ORDER[b.advisory.severity as keyof typeof SEVERITY_ORDER] >= blockThreshold,
  );
  const warnings = blocked.filter(
    (b) => SEVERITY_ORDER[b.advisory.severity as keyof typeof SEVERITY_ORDER] < blockThreshold,
  );

  if (warnings.length > 0) {
    printWarning(warnings);
  }

  if (critical.length > 0) {
    printBlocked(critical);
    process.exit(1);
  }

  printClean(packages.length);
}

function cleanVersion(version: string): string {
  return version.replace(/^[\^~>=<]*/g, '').split(' ')[0];
}
