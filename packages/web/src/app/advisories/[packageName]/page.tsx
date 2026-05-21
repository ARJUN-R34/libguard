import { db } from '@/db';
import { advisories } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { AdvisoryCard } from '@/components/advisory-card';
import { SearchBar } from '@/components/search-bar';
import Link from 'next/link';

interface PageProps {
  params: Promise<{ packageName: string }>;
}

export default async function PackageAdvisoriesPage({ params }: PageProps) {
  const { packageName } = await params;
  const decodedName = decodeURIComponent(packageName);

  const rows = await db
    .select()
    .from(advisories)
    .where(
      and(
        eq(advisories.packageName, decodedName),
        eq(advisories.status, 'approved'),
      ),
    );

  return (
    <main className="min-h-screen px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-neutral-500 transition hover:text-amber-400"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back to search
        </Link>

        <h1 className="glow-text mt-6 text-3xl font-bold text-amber-400">
          {decodedName}
        </h1>

        <div className="mt-6">
          <SearchBar />
        </div>

        {rows.length === 0 ? (
          <div className="glass mt-12 rounded-2xl p-8 text-center">
            <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
              <svg className="h-6 w-6 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-lg text-neutral-300">
              No advisories found for <code className="font-mono text-amber-400">{decodedName}</code>
            </p>
            <p className="mt-2 text-sm text-neutral-500">
              This package has no known supply-chain issues in our registry.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            <div className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-neutral-400">
              <div className="h-2 w-2 rounded-full bg-red-400" />
              {rows.length} advisory{rows.length !== 1 ? 'ies' : ''} found
            </div>
            {rows.map((row) => (
              <AdvisoryCard
                key={row.id}
                title={row.title}
                packageName={decodedName}
                versions={row.versions}
                severity={row.severity}
                category={row.category}
                summary={row.summary}
                sourceUrl={row.sourceUrl}
                externalIds={row.externalIds}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
