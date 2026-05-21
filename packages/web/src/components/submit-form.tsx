'use client';

import { useState } from 'react';

type SubmissionStatus = 'idle' | 'submitting' | 'success' | 'error';

interface ExtractedPackage {
  id: string;
  packageName: string;
  versions: string[];
  severity: string;
  category: string;
  title: string;
  summary: string;
  status: string;
}

interface SubmissionResult {
  submission_id: string | null;
  status: string;
  confidence: number | null;
  packages: ExtractedPackage[];
  error_message?: string | null;
  already_processed?: boolean;
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: 'bg-red-500/15 text-red-400 border-red-500/25',
  high: 'bg-orange-500/15 text-orange-400 border-orange-500/25',
  medium: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/25',
  low: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
};

const CATEGORY_LABELS: Record<string, string> = {
  malicious: 'Malicious',
  compromised: 'Compromised',
  typosquat: 'Typosquat',
  protestware: 'Protestware',
  cve: 'CVE',
};

export function SubmitForm() {
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<SubmissionStatus>('idle');
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    setErrorMessage(null);
    setResult(null);

    try {
      const response = await fetch('/api/v1/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, notes: notes || undefined }),
      });

      const data = await response.json();

      if (!response.ok) {
        setStatus('error');
        setErrorMessage(data.error?.message ?? 'Submission failed');
        return;
      }

      setStatus('success');
      setResult(data);
    } catch {
      setStatus('error');
      setErrorMessage('Network error. Please try again.');
    }
  }

  function handleReset() {
    setStatus('idle');
    setResult(null);
    setUrl('');
    setNotes('');
    setErrorMessage(null);
  }

  return (
    <div className="space-y-6">
      {status === 'success' && result ? (
        <ExtractionResults result={result} onReset={handleReset} />
      ) : (
        <div className="glass-strong rounded-2xl p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="url" className="block text-sm font-medium text-neutral-300">
                Article URL
              </label>
              <input
                id="url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://socket.dev/blog/malicious-package-..."
                required
                disabled={status === 'submitting'}
                className="glass-input mt-2 w-full rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-500 outline-none transition disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-neutral-300">
                Notes <span className="text-neutral-600">(optional)</span>
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional context about the attack..."
                rows={3}
                maxLength={500}
                disabled={status === 'submitting'}
                className="glass-input mt-2 w-full rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-500 outline-none transition disabled:opacity-50"
              />
            </div>

            {status === 'error' && errorMessage && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3">
                <p className="text-sm text-red-400">{errorMessage}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={status === 'submitting'}
              className="w-full rounded-xl bg-amber-500 px-6 py-3.5 font-medium text-neutral-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 hover:shadow-amber-500/30 disabled:opacity-50 disabled:shadow-none"
            >
              {status === 'submitting' ? (
                <span className="flex items-center justify-center gap-2">
                  <LoadingSpinner />
                  Scraping & Extracting...
                </span>
              ) : (
                'Submit & Extract'
              )}
            </button>

            {status === 'submitting' && (
              <p className="text-center text-sm text-neutral-500">
                This may take 10-30 seconds. Scraping the article and running LLM extraction...
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

function ExtractionResults({
  result,
  onReset,
}: {
  result: SubmissionResult;
  onReset: () => void;
}) {
  const hasPackages = result.packages.length > 0;
  const isFailed = result.status === 'failed' || result.status === 'rejected';

  return (
    <div className="space-y-4">
      {result.already_processed && (
        <div className="glass rounded-xl border-blue-500/20 bg-blue-500/5 p-4">
          <p className="text-sm text-blue-400">
            This URL was already processed. Showing existing results.
          </p>
        </div>
      )}

      <div
        className={`glass rounded-xl p-4 ${
          isFailed
            ? 'border-red-500/20 bg-red-500/5'
            : hasPackages
              ? 'border-green-500/20 bg-green-500/5'
              : 'border-yellow-500/20 bg-yellow-500/5'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isFailed ? (
              <div className="h-2 w-2 rounded-full bg-red-400" />
            ) : hasPackages ? (
              <div className="h-2 w-2 rounded-full bg-green-400" />
            ) : (
              <div className="h-2 w-2 rounded-full bg-yellow-400" />
            )}
            <p
              className={`font-medium ${
                isFailed
                  ? 'text-red-400'
                  : hasPackages
                    ? 'text-green-400'
                    : 'text-yellow-400'
              }`}
            >
              {isFailed
                ? 'Extraction Failed'
                : hasPackages
                  ? `${result.packages.length} package${result.packages.length > 1 ? 's' : ''} found`
                  : 'No packages found'}
            </p>
          </div>
          {result.confidence !== null && (
            <span className="glass rounded-full px-3 py-1 text-xs text-neutral-400">
              {Math.round(result.confidence * 100)}% confidence
            </span>
          )}
        </div>

        {result.error_message && (
          <p className="mt-2 text-sm text-red-400/80">{result.error_message}</p>
        )}
      </div>

      {hasPackages && (
        <div className="space-y-3">
          {result.packages.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} />
          ))}
        </div>
      )}

      <button
        onClick={onReset}
        className="text-sm text-amber-400 transition hover:text-amber-300"
      >
        Submit another URL &rarr;
      </button>
    </div>
  );
}

function PackageCard({ pkg }: { pkg: ExtractedPackage }) {
  const severityClass = SEVERITY_COLORS[pkg.severity] ?? SEVERITY_COLORS.low;

  return (
    <div className="glass rounded-xl p-4 transition hover:bg-white/[0.04]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-mono text-sm font-semibold text-neutral-100">
              {pkg.packageName}
            </h3>
            <span
              className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium ${severityClass}`}
            >
              {pkg.severity}
            </span>
          </div>
          <p className="mt-1.5 text-sm font-medium text-neutral-300">{pkg.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-neutral-500">{pkg.summary}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-white/5 px-2 py-0.5 text-xs text-neutral-400">
          {CATEGORY_LABELS[pkg.category] ?? pkg.category}
        </span>
        {pkg.versions.map((version) => (
          <span
            key={version}
            className="rounded-lg bg-white/5 px-2 py-0.5 font-mono text-xs text-neutral-300"
          >
            {version}
          </span>
        ))}
        <span
          className={`ml-auto rounded-lg px-2 py-0.5 text-xs ${
            pkg.status === 'approved'
              ? 'bg-green-500/10 text-green-400'
              : 'bg-yellow-500/10 text-yellow-400'
          }`}
        >
          {pkg.status === 'approved' ? 'Auto-approved' : 'Pending review'}
        </span>
      </div>
    </div>
  );
}

function LoadingSpinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}
