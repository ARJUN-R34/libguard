'use client';

import { useState } from 'react';
import { moderateAdvisory } from '@/app/admin/moderation/actions';

interface Advisory {
  id: string;
  packageName: string;
  versions: string[];
  severity: string | null;
  category: string | null;
  title: string;
  summary: string | null;
  sourceUrl: string;
  evidence: unknown;
  reportedBy: string | null;
  createdAt: Date;
}

interface ModerationListProps {
  advisories: Advisory[];
}

export function ModerationList({ advisories: initialAdvisories }: ModerationListProps) {
  const [advisories, setAdvisories] = useState(initialAdvisories);
  const [processing, setProcessing] = useState<Set<string>>(new Set());

  async function handleAction(id: string, action: 'approve' | 'reject') {
    setProcessing((prev) => new Set(prev).add(id));

    try {
      await moderateAdvisory(id, action);
      setAdvisories((prev) => prev.filter((a) => a.id !== id));
    } catch (error) {
      console.error('Moderation action failed:', error);
    } finally {
      setProcessing((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  if (advisories.length === 0) {
    return (
      <div className="rounded-lg border border-neutral-800 p-8 text-center">
        <p className="text-neutral-400">All clear — queue is empty.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {advisories.map((advisory) => {
        const evidence = advisory.evidence as Record<string, unknown> | null;
        const isProcessing = processing.has(advisory.id);

        return (
          <div
            key={advisory.id}
            className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-semibold text-neutral-100">{advisory.title}</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  <code className="rounded bg-neutral-800 px-2 py-0.5 text-xs text-amber-300">
                    {advisory.packageName}
                  </code>
                  {advisory.severity && (
                    <span className="rounded bg-red-950 px-2 py-0.5 text-xs text-red-300">
                      {advisory.severity}
                    </span>
                  )}
                  {advisory.category && (
                    <span className="rounded bg-neutral-800 px-2 py-0.5 text-xs text-neutral-300">
                      {advisory.category}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {advisory.versions.map((v) => (
                <code key={v} className="rounded bg-neutral-800 px-1.5 py-0.5 text-xs text-neutral-400">
                  @{v}
                </code>
              ))}
            </div>

            {advisory.summary && (
              <p className="mt-3 text-sm text-neutral-400">{advisory.summary}</p>
            )}

            {evidence?.evidenceQuote ? (
              <blockquote className="mt-3 border-l-2 border-neutral-700 pl-3 text-sm italic text-neutral-500">
                &ldquo;{String(evidence.evidenceQuote)}&rdquo;
              </blockquote>
            ) : null}

            <div className="mt-3 flex items-center gap-4 text-xs text-neutral-500">
              <a
                href={advisory.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-amber-400"
              >
                View source &rarr;
              </a>
              <span>Reported by: {advisory.reportedBy ?? 'unknown'}</span>
              {evidence?.llmConfidence ? (
                <span>Confidence: {Math.round(Number(evidence.llmConfidence) * 100)}%</span>
              ) : null}
            </div>

            <div className="mt-4 flex gap-3">
              <button
                onClick={() => handleAction(advisory.id, 'approve')}
                disabled={isProcessing}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-500 disabled:opacity-50"
              >
                {isProcessing ? '...' : 'Approve'}
              </button>
              <button
                onClick={() => handleAction(advisory.id, 'reject')}
                disabled={isProcessing}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500 disabled:opacity-50"
              >
                {isProcessing ? '...' : 'Reject'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
