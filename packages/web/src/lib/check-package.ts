import { db } from '@/db';
import { advisories } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import semver from 'semver';

export interface AdvisoryResult {
  id: string;
  title: string;
  severity: string | null;
  category: string | null;
  summary: string | null;
  sourceUrl: string;
  externalIds: string[] | null;
}

export interface CheckResult {
  name: string;
  version: string;
  status: 'clean' | 'blocked';
  advisories: AdvisoryResult[];
}

export async function checkSinglePackage(
  name: string,
  version: string,
  ecosystem: string = 'npm',
): Promise<CheckResult> {
  const rows = await db
    .select()
    .from(advisories)
    .where(
      and(
        eq(advisories.packageName, name),
        eq(advisories.ecosystem, ecosystem),
        eq(advisories.status, 'approved'),
      ),
    );

  const matched: AdvisoryResult[] = [];

  for (const row of rows) {
    if (isVersionAffected(version, row.versions)) {
      matched.push({
        id: row.id,
        title: row.title,
        severity: row.severity,
        category: row.category,
        summary: row.summary,
        sourceUrl: row.sourceUrl,
        externalIds: row.externalIds,
      });
    }
  }

  return {
    name,
    version,
    status: matched.length > 0 ? 'blocked' : 'clean',
    advisories: matched,
  };
}

export async function checkBatchPackages(
  packages: Array<{ name: string; version: string }>,
  ecosystem: string = 'npm',
): Promise<{ clean: Array<{ name: string; version: string }>; blocked: Array<CheckResult> }> {
  const clean: Array<{ name: string; version: string }> = [];
  const blocked: Array<CheckResult> = [];

  for (const pkg of packages) {
    const result = await checkSinglePackage(pkg.name, pkg.version, ecosystem);
    if (result.status === 'blocked') {
      blocked.push(result);
    } else {
      clean.push({ name: pkg.name, version: pkg.version });
    }
  }

  return { clean, blocked };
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
