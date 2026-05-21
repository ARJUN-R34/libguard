import { db } from '@/db';
import { advisories, syncCursors } from '@/db/schema';
import { eq } from 'drizzle-orm';

const OSV_API_URL = 'https://api.osv.dev/v1';

interface OsvVulnerability {
  id: string;
  summary?: string;
  details?: string;
  aliases?: string[];
  severity?: Array<{ type: string; score: string }>;
  affected?: Array<{
    package?: { name: string; ecosystem: string };
    versions?: string[];
    ranges?: Array<{
      type: string;
      events: Array<{ introduced?: string; fixed?: string }>;
    }>;
  }>;
  references?: Array<{ type: string; url: string }>;
}

export async function syncOsvAdvisories(): Promise<{ added: number; skipped: number }> {
  let added = 0;
  let skipped = 0;

  const maliciousPackages = await fetchOsvMalicious();

  for (const vuln of maliciousPackages) {
    const result = await processOsvVulnerability(vuln);
    if (result === 'added') added++;
    else skipped++;
  }

  await db
    .insert(syncCursors)
    .values({
      source: 'osv',
      lastSyncedAt: new Date(),
      metadata: { count: maliciousPackages.length },
    })
    .onConflictDoUpdate({
      target: syncCursors.source,
      set: { lastSyncedAt: new Date(), metadata: { count: maliciousPackages.length } },
    });

  return { added, skipped };
}

async function fetchOsvMalicious(): Promise<OsvVulnerability[]> {
  const response = await fetch(`${OSV_API_URL}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      package: { ecosystem: 'npm' },
    }),
  });

  if (!response.ok) {
    throw new Error(`OSV API returned ${response.status}`);
  }

  const data = await response.json();
  return data.vulns ?? [];
}

export async function queryOsvPackage(
  name: string,
  version?: string,
): Promise<OsvVulnerability[]> {
  const body: Record<string, unknown> = {
    package: { name, ecosystem: 'npm' },
  };

  if (version) {
    body.version = version;
  }

  const response = await fetch(`${OSV_API_URL}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`OSV query failed: ${response.status}`);
  }

  const data = await response.json();
  return data.vulns ?? [];
}

async function processOsvVulnerability(
  vuln: OsvVulnerability,
): Promise<'added' | 'skipped'> {
  if (!vuln.affected?.length) return 'skipped';

  for (const affected of vuln.affected) {
    if (!affected.package || affected.package.ecosystem !== 'npm') continue;

    const packageName = affected.package.name;
    const versions = affected.versions ?? [];

    if (versions.length === 0) continue;

    const existing = await db
      .select({ id: advisories.id })
      .from(advisories)
      .where(eq(advisories.packageName, packageName))
      .limit(1);

    if (existing.length > 0) return 'skipped';

    const category = vuln.id.startsWith('MAL-') ? 'malicious' : 'cve';
    const severity = inferSeverity(vuln);
    const sourceUrl =
      vuln.references?.find((r) => r.type === 'WEB')?.url ??
      `https://osv.dev/vulnerability/${vuln.id}`;

    await db.insert(advisories).values({
      packageName,
      ecosystem: 'npm',
      versions,
      severity,
      category,
      title: vuln.summary ?? `Security advisory for ${packageName}`,
      summary: vuln.details?.slice(0, 500),
      sourceUrl,
      externalIds: vuln.aliases ?? [vuln.id],
      status: 'approved',
      reportedBy: 'osv-sync',
      approvedAt: new Date(),
      approvedBy: 'osv-sync',
    });

    return 'added';
  }

  return 'skipped';
}

function inferSeverity(vuln: OsvVulnerability): 'low' | 'medium' | 'high' | 'critical' {
  if (vuln.id.startsWith('MAL-')) return 'critical';

  const cvss = vuln.severity?.find((s) => s.type === 'CVSS_V3');
  if (!cvss) return 'high';

  const score = parseFloat(cvss.score);
  if (score >= 9.0) return 'critical';
  if (score >= 7.0) return 'high';
  if (score >= 4.0) return 'medium';
  return 'low';
}
