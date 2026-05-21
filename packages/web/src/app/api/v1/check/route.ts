import { NextRequest, NextResponse } from 'next/server';
import { checkSinglePackage } from '@/lib/check-package';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const name = searchParams.get('name');
  const version = searchParams.get('version');
  const ecosystem = searchParams.get('ecosystem') ?? 'npm';

  if (!name || !version) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_PARAMS',
          message: 'Both "name" and "version" query parameters are required.',
        },
      },
      { status: 400 },
    );
  }

  try {
    const result = await checkSinglePackage(name, version, ecosystem);

    return NextResponse.json(
      {
        status: result.status,
        advisories: result.advisories,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      },
    );
  } catch (error) {
    console.error('[/v1/check] Error:', error);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to check package. Try again later.',
        },
      },
      { status: 500 },
    );
  }
}
