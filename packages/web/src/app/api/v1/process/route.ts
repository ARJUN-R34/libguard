import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { submissions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { processSubmission } from '@/lib/extraction/pipeline';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const submissionId = body?.submission_id;

  if (submissionId) {
    await processSubmission(submissionId);
    return NextResponse.json({ status: 'processed', submission_id: submissionId });
  }

  const pending = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.status, 'queued'))
    .limit(10);

  if (pending.length === 0) {
    return NextResponse.json({ status: 'empty', message: 'No queued submissions' });
  }

  const results = [];
  for (const row of pending) {
    try {
      await processSubmission(row.id);
      results.push({ id: row.id, status: 'processed' });
    } catch (error) {
      results.push({ id: row.id, status: 'failed', error: String(error) });
    }
  }

  return NextResponse.json({ status: 'done', results });
}
