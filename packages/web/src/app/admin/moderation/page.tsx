import { db } from '@/db';
import { advisories } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { ModerationList } from '@/components/moderation-list';

export default async function ModerationPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/api/auth/signin');
  }

  const pendingAdvisories = await db
    .select()
    .from(advisories)
    .where(eq(advisories.status, 'pending'))
    .orderBy(advisories.createdAt);

  return (
    <main className="min-h-screen px-4 py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold text-neutral-100">
          Moderation Queue
        </h1>
        <p className="mt-2 text-neutral-400">
          Review pending advisories extracted from submitted URLs.
        </p>

        {pendingAdvisories.length === 0 ? (
          <div className="mt-8 rounded-lg border border-neutral-800 p-8 text-center">
            <p className="text-neutral-400">No pending advisories to review.</p>
          </div>
        ) : (
          <div className="mt-8">
            <p className="mb-4 text-sm text-neutral-500">
              {pendingAdvisories.length} pending review
            </p>
            <ModerationList advisories={pendingAdvisories} />
          </div>
        )}
      </div>
    </main>
  );
}
