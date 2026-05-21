import { auth } from '@/lib/auth';
import { SubmitForm } from '@/components/submit-form';
import { SignInButton } from '@/components/sign-in-button';
import Link from 'next/link';

export default async function SubmitPage() {
  const session = await auth();
  const isDev = process.env.NODE_ENV === 'development';
  const hasAccess = !!session?.user || isDev;

  return (
    <main className="min-h-screen px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-neutral-500 transition hover:text-amber-400"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back to home
        </Link>

        <div className="mt-8">
          <h1 className="glow-text text-3xl font-bold text-amber-400">
            Submit a Report
          </h1>
          <p className="mt-3 text-neutral-400">
            Paste a URL to a security report, blog post, or advisory. Our LLM will
            extract the affected packages and show them to you instantly.
          </p>
        </div>

        {hasAccess ? (
          <div className="mt-8">
            {session?.user && (
              <div className="glass mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-neutral-400">
                <div className="h-2 w-2 rounded-full bg-green-400" />
                Signed in as <span className="text-neutral-200">{session.user.name ?? session.user.email}</span>
              </div>
            )}
            <SubmitForm />
          </div>
        ) : (
          <div className="glass mt-8 rounded-2xl p-8 text-center">
            <p className="text-neutral-400">
              Sign in with GitHub to submit reports
            </p>
            <div className="mt-4">
              <SignInButton />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
