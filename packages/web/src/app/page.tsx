import Link from 'next/link';
import { SearchBar } from '@/components/search-bar';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="max-w-3xl text-center">
        <div className="animate-float mb-6 inline-block">
          <div className="glass glow-amber inline-flex h-16 w-16 items-center justify-center rounded-2xl">
            <svg className="h-8 w-8 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
          </div>
        </div>

        <h1 className="glow-text text-6xl font-bold tracking-tight text-amber-400">
          LibGuard
        </h1>
        <p className="mt-4 text-lg text-neutral-400">
          Supply-chain attack protection for the npm ecosystem
        </p>

        <div className="mt-10 flex justify-center">
          <SearchBar />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <div className="glass rounded-xl px-4 py-2.5">
            <code className="text-sm text-neutral-300">
              npm install -g @libguard/cli
            </code>
          </div>
          <Link
            href="/submit"
            className="glass rounded-xl px-4 py-2.5 text-sm font-medium text-amber-400 transition hover:border-amber-500/30 hover:bg-amber-500/10"
          >
            Submit a Report &rarr;
          </Link>
        </div>

        <div className="mt-16 grid gap-4 text-left sm:grid-cols-3">
          <div className="glass group rounded-2xl p-5 transition hover:border-amber-500/20 hover:bg-white/[0.04]">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
              <svg className="h-5 w-5 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
              </svg>
            </div>
            <h3 className="font-semibold text-neutral-200">Registry</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">
              Curated database of known-malicious packages, typosquats, and compromised versions.
            </p>
          </div>

          <div className="glass group rounded-2xl p-5 transition hover:border-amber-500/20 hover:bg-white/[0.04]">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
              <svg className="h-5 w-5 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 7.5l3 2.25-3 2.25m4.5 0h3m-9 8.25h13.5A2.25 2.25 0 0021 18V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v12a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>
            <h3 className="font-semibold text-neutral-200">CLI Protection</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">
              Block malicious packages before they reach your machine. Checks full dependency tree.
            </p>
          </div>

          <div className="glass group rounded-2xl p-5 transition hover:border-amber-500/20 hover:bg-white/[0.04]">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
              <svg className="h-5 w-5 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
              </svg>
            </div>
            <h3 className="font-semibold text-neutral-200">AI-Powered</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">
              Submit article URLs — LLM extracts advisory data automatically for rapid response.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
