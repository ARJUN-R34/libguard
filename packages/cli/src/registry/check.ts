import { ADVISORIES, type Advisory } from './advisories.js';
import semver from 'semver';

export interface BlockedPackage {
  name: string;
  version: string;
  advisory: {
    id: string;
    title: string;
    summary: string;
    severity: string;
    category: string;
    sourceUrl: string;
    externalIds: string[];
  };
}

interface CheckResult {
  checked: number;
  blocked: BlockedPackage[];
}

export function checkPackages(
  packages: Array<{ name: string; version: string }>,
): CheckResult {
  const blocked: BlockedPackage[] = [];

  for (const pkg of packages) {
    const advisory = findAdvisory(pkg.name, pkg.version);
    if (advisory) {
      blocked.push({
        name: pkg.name,
        version: pkg.version,
        advisory: {
          id: advisory.id,
          title: advisory.title,
          summary: advisory.summary,
          severity: advisory.severity,
          category: advisory.category,
          sourceUrl: advisory.sourceUrl,
          externalIds: advisory.externalIds,
        },
      });
    }
  }

  return { checked: packages.length, blocked };
}

function findAdvisory(name: string, version: string): Advisory | undefined {
  return ADVISORIES.find((advisory) => {
    if (advisory.packageName !== name) return false;
    return isVersionAffected(version, advisory.versions);
  });
}

function isVersionAffected(version: string, affectedVersions: string[]): boolean {
  for (const affected of affectedVersions) {
    if (affected === '*') return true;
    if (affected === version) return true;

    try {
      if (semver.valid(version) && semver.satisfies(version, affected)) {
        return true;
      }
    } catch {
      // not a valid semver range, skip
    }
  }

  return false;
}
