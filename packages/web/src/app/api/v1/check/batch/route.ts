import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkBatchPackages } from '@/lib/check-package';

const BatchRequestSchema = z.object({
  packages: z
    .array(
      z.object({
        name: z.string().min(1),
        version: z.string().min(1),
      }),
    )
    .min(1)
    .max(500),
  ecosystem: z.string().default('npm'),
});

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_JSON',
          message: 'Request body must be valid JSON.',
        },
      },
      { status: 400 },
    );
  }

  const parsed = BatchRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_PARAMS',
          message: 'Invalid request body.',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  try {
    const { packages, ecosystem } = parsed.data;
    const result = await checkBatchPackages(packages, ecosystem);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (error) {
    console.error('[/v1/check/batch] Error:', error);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to check packages. Try again later.',
        },
      },
      { status: 500 },
    );
  }
}
