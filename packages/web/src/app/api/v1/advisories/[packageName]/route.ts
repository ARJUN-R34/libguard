import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { advisories } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ packageName: string }> },
) {
  const { packageName } = await params;
  const ecosystem = request.nextUrl.searchParams.get('ecosystem') ?? 'npm';

  try {
    const rows = await db
      .select({
        id: advisories.id,
        title: advisories.title,
        versions: advisories.versions,
        severity: advisories.severity,
        category: advisories.category,
        summary: advisories.summary,
        sourceUrl: advisories.sourceUrl,
        externalIds: advisories.externalIds,
        createdAt: advisories.createdAt,
        approvedAt: advisories.approvedAt,
      })
      .from(advisories)
      .where(
        and(
          eq(advisories.packageName, packageName),
          eq(advisories.ecosystem, ecosystem),
          eq(advisories.status, 'approved'),
        ),
      );

    return NextResponse.json({
      packageName,
      ecosystem,
      advisories: rows,
    });
  } catch (error) {
    console.error('[/v1/advisories] Error:', error);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch advisories.',
        },
      },
      { status: 500 },
    );
  }
}
