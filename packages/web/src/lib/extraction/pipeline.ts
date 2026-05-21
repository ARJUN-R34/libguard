import { db } from '@/db';
import { submissions, advisories } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { scrapeUrl } from './scraper';
import { extractAdvisories } from './extract';
import { verifyPackageOnNpm } from './verify';

const CONFIDENCE_THRESHOLD = 0.7;
const AUTO_APPROVE_THRESHOLD = 0.85;

export async function processSubmission(submissionId: string): Promise<void> {
  await db
    .update(submissions)
    .set({ status: 'scraping' })
    .where(eq(submissions.id, submissionId));

  const [submission] = await db
    .select()
    .from(submissions)
    .where(eq(submissions.id, submissionId));

  if (!submission) {
    throw new Error(`Submission ${submissionId} not found`);
  }

  try {
    const scraped = await scrapeUrl(submission.url);

    await db
      .update(submissions)
      .set({ rawContent: scraped.textContent })
      .where(eq(submissions.id, submissionId));

    const extraction = await extractAdvisories(scraped.textContent, scraped.title);

    await db
      .update(submissions)
      .set({
        status: 'extracted',
        extractedData: extraction,
        llmConfidence: extraction.confidence,
        processedAt: new Date(),
      })
      .where(eq(submissions.id, submissionId));

    if (extraction.confidence < CONFIDENCE_THRESHOLD) {
      await db
        .update(submissions)
        .set({ status: 'rejected', errorMessage: `Low confidence: ${extraction.confidence}` })
        .where(eq(submissions.id, submissionId));
      return;
    }

    if (extraction.packages.length === 0) {
      await db
        .update(submissions)
        .set({ status: 'rejected', errorMessage: 'No packages extracted from article' })
        .where(eq(submissions.id, submissionId));
      return;
    }

    const autoApprove = extraction.confidence >= AUTO_APPROVE_THRESHOLD;

    for (const pkg of extraction.packages) {
      const verification = await verifyPackageOnNpm(pkg.name, pkg.affectedVersions);

      if (!verification.exists) {
        continue;
      }

      const versionsToInsert =
        verification.validVersions.length > 0
          ? verification.validVersions
          : pkg.affectedVersions;

      const [existing] = await db
        .select({ id: advisories.id, versions: advisories.versions })
        .from(advisories)
        .where(
          and(
            eq(advisories.packageName, pkg.name),
            eq(advisories.ecosystem, 'npm'),
          ),
        )
        .limit(1);

      if (existing) {
        const mergedVersions = [
          ...new Set([...existing.versions, ...versionsToInsert]),
        ];
        await db
          .update(advisories)
          .set({ versions: mergedVersions })
          .where(eq(advisories.id, existing.id));
      } else {
        await db.insert(advisories).values({
          packageName: pkg.name,
          ecosystem: 'npm',
          versions: versionsToInsert,
          severity: pkg.severity,
          category: pkg.category,
          title: pkg.title,
          summary: pkg.summary,
          sourceUrl: submission.url,
          externalIds: [],
          evidence: {
            evidenceQuote: pkg.evidenceQuote,
            llmConfidence: extraction.confidence,
            articleType: extraction.articleType,
            submissionId,
          },
          status: autoApprove ? 'approved' : 'pending',
          reportedBy: submission.submittedBy,
          approvedAt: autoApprove ? new Date() : null,
          approvedBy: autoApprove ? 'auto-high-confidence' : null,
        });
      }
    }

    await db
      .update(submissions)
      .set({ status: autoApprove ? 'approved' : 'extracted' })
      .where(eq(submissions.id, submissionId));
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    await db
      .update(submissions)
      .set({ status: 'failed', errorMessage })
      .where(eq(submissions.id, submissionId));
  }
}
