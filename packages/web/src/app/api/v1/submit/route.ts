import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { submissions, advisories } from '@/db/schema';
import { eq, and, ne } from 'drizzle-orm';
import { processSubmission } from '@/lib/extraction/pipeline';

const SubmitRequestSchema = z.object({
  url: z.string().url('Must be a valid URL'),
  notes: z.string().max(500).optional(),
});

export async function POST(request: NextRequest) {
  const session = await auth();
  const isDev = process.env.NODE_ENV === 'development';

  if (!session?.user?.id && !isDev) {
    return NextResponse.json(
      {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required. Sign in with GitHub.',
        },
      },
      { status: 401 },
    );
  }

  const userId = session?.user?.id ?? 'dev-user';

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

  const parsed = SubmitRequestSchema.safeParse(body);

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
    const existingAdvisories = await db
      .select({
        id: advisories.id,
        packageName: advisories.packageName,
        versions: advisories.versions,
        severity: advisories.severity,
        category: advisories.category,
        title: advisories.title,
        summary: advisories.summary,
        status: advisories.status,
      })
      .from(advisories)
      .where(eq(advisories.sourceUrl, parsed.data.url));

    if (existingAdvisories.length > 0) {
      const [existingSubmission] = await db
        .select({ id: submissions.id, status: submissions.status, llmConfidence: submissions.llmConfidence })
        .from(submissions)
        .where(
          and(
            eq(submissions.url, parsed.data.url),
            ne(submissions.status, 'failed'),
          ),
        )
        .limit(1);

      return NextResponse.json(
        {
          submission_id: existingSubmission?.id ?? null,
          status: existingSubmission?.status ?? 'approved',
          confidence: existingSubmission?.llmConfidence ?? null,
          packages: existingAdvisories,
          already_processed: true,
        },
        { status: 200 },
      );
    }

    const [submission] = await db
      .insert(submissions)
      .values({
        url: parsed.data.url,
        submittedBy: userId,
        status: 'queued',
      })
      .returning({ id: submissions.id });

    await processSubmission(submission.id);

    const [updatedSubmission] = await db
      .select()
      .from(submissions)
      .where(eq(submissions.id, submission.id));

    const extractedAdvisories = await db
      .select({
        id: advisories.id,
        packageName: advisories.packageName,
        versions: advisories.versions,
        severity: advisories.severity,
        category: advisories.category,
        title: advisories.title,
        summary: advisories.summary,
        status: advisories.status,
      })
      .from(advisories)
      .where(eq(advisories.sourceUrl, parsed.data.url));

    return NextResponse.json(
      {
        submission_id: submission.id,
        status: updatedSubmission.status,
        confidence: updatedSubmission.llmConfidence,
        packages: extractedAdvisories,
        already_processed: false,
        error_message: updatedSubmission.errorMessage,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error('[/v1/submit] Error:', error);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to process submission.',
        },
      },
      { status: 500 },
    );
  }
}
