'use server';

import { db } from '@/db';
import { advisories } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

export async function moderateAdvisory(
  advisoryId: string,
  action: 'approve' | 'reject',
): Promise<void> {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  if (action === 'approve') {
    await db
      .update(advisories)
      .set({
        status: 'approved',
        approvedAt: new Date(),
        approvedBy: session.user.id,
      })
      .where(eq(advisories.id, advisoryId));
  } else {
    await db
      .update(advisories)
      .set({ status: 'rejected' })
      .where(eq(advisories.id, advisoryId));
  }

  revalidatePath('/admin/moderation');
}
