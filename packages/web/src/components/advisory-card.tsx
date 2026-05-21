interface AdvisoryCardProps {
  title: string;
  packageName: string;
  versions: string[];
  severity: string | null;
  category: string | null;
  summary: string | null;
  sourceUrl: string;
  externalIds: string[] | null;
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

export function AdvisoryCard({
  title,
  packageName,
  versions,
  severity,
  category,
  summary,
  sourceUrl,
  externalIds,
}: AdvisoryCardProps) {
  const severityClass = SEVERITY_COLORS[severity ?? 'low'] ?? SEVERITY_COLORS.low;

  return (
    <div className="glass rounded-2xl p-5 transition hover:bg-white/[0.04]">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-neutral-100">{title}</h3>
        <div className="flex shrink-0 gap-2">
          {severity && (
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${severityClass}`}>
              {severity}
            </span>
          )}
          {category && (
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-neutral-300">
              {CATEGORY_LABELS[category] ?? category}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {versions.slice(0, 8).map((v) => (
          <code
            key={v}
            className="rounded-lg bg-amber-500/10 px-2 py-0.5 text-xs text-amber-300"
          >
            {packageName}@{v}
          </code>
        ))}
        {versions.length > 8 && (
          <span className="self-center text-xs text-neutral-500">+{versions.length - 8} more</span>
        )}
      </div>

      {summary && (
        <p className="mt-3 text-sm leading-relaxed text-neutral-400">{summary}</p>
      )}

      <div className="mt-4 flex items-center gap-4 text-xs text-neutral-500">
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 transition hover:text-amber-400"
        >
          Source
          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
          </svg>
        </a>
        {externalIds && externalIds.length > 0 && (
          <span>{externalIds.join(', ')}</span>
        )}
      </div>
    </div>
  );
}
