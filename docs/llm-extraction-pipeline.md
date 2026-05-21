# LibGuard — LLM Extraction Pipeline

## Purpose

Allow anyone to submit a URL (blog post, security report, tweet thread) and have an LLM extract structured advisory data from it automatically.

## Pipeline Flow

```
User submits URL
    │
    ├─1─► Validate URL (allowlist check, dedup, rate limit)
    │
    ├─2─► Fetch page content
    │     • HTTP GET with timeout (10s)
    │     • Extract with @mozilla/readability (strip nav, ads, scripts)
    │     • Fallback: raw text extraction
    │     • Max content: 50,000 chars (truncate with notice)
    │
    ├─3─► LLM Structured Extraction
    │     • Model: Claude Sonnet or GPT-4o-mini via AI SDK
    │     • Method: generateObject() with strict Zod schema
    │     • System prompt: security researcher persona
    │     • Temperature: 0 (deterministic)
    │
    ├─4─► Post-extraction Validation
    │     • For each extracted package:
    │       - Verify exists on npm registry (GET registry.npmjs.org/<name>)
    │       - Verify version exists
    │       - Check if already in our DB (dedup)
    │       - Cross-reference with OSV (auto-approve if match)
    │     • Reject if confidence < 0.7
    │     • Reject if package doesn't exist on npm
    │
    ├─5─► Routing Decision
    │     ├── Source in trusted whitelist + high confidence → auto-approve
    │     ├── Already in OSV → auto-approve with cross-reference
    │     └── Otherwise → send to moderation queue
    │
    └─6─► Moderation Queue
          • Human reviewer sees: original URL, extracted text, LLM output, confidence
          • Actions: approve, reject, edit-and-approve, dispute
          • On approve → advisory goes live in /check endpoint
```

## Extraction Schema (Zod)

```typescript
import { z } from 'zod';

export const ExtractionSchema = z.object({
  packages: z.array(z.object({
    name: z.string().describe('Exact npm package name'),
    affectedVersions: z.array(z.string()).describe('Exact versions or semver ranges affected'),
    category: z.enum(['malicious', 'compromised', 'typosquat', 'protestware', 'cve']),
    severity: z.enum(['low', 'medium', 'high', 'critical']),
    title: z.string().max(200).describe('Short advisory title'),
    summary: z.string().max(500).describe('What the attack does'),
    evidenceQuote: z.string().describe('Verbatim quote from article proving this extraction'),
  })),
  confidence: z.number().min(0).max(1).describe('How confident the extraction is correct'),
  articleType: z.enum([
    'security_advisory',
    'blog_post',
    'incident_report',
    'news_article',
    'social_media',
    'other'
  ]),
});
```

## System Prompt

```
You are a security researcher analyzing articles about npm supply-chain attacks.

Given the text content of an article, extract ALL mentioned malicious or compromised npm packages.

Rules:
1. Only extract packages explicitly named in the article
2. Only include versions explicitly mentioned or clearly implied
3. If the article mentions a package family (e.g., "all versions of X"), use ["*"] for versions
4. The evidenceQuote MUST be a verbatim quote from the article text
5. If the article is not about npm supply-chain attacks, return an empty packages array
6. Set confidence based on how explicit the article is:
   - 1.0: Article explicitly names package + version as malicious
   - 0.8: Article names package, version implied from context
   - 0.6: Package mentioned but context is ambiguous
   - <0.5: Speculative or unclear — do not extract

Do NOT hallucinate package names. If unsure, omit rather than guess.
```

## Trusted Source Whitelist (auto-approve)

```typescript
const TRUSTED_SOURCES = [
  'socket.dev/blog',
  'snyk.io/blog',
  'snyk.io/vuln',
  'github.com/advisories',
  'blog.npmjs.org',
  'jfrog.com/blog',
  'phylum.io/blog',
  'research.checkpoint.com',
  'unit42.paloaltonetworks.com',
  'theregister.com',
  'bleepingcomputer.com',
];
```

## Anti-Hallucination Safeguards

1. **npm Registry Verification** — every extracted package name is checked against `registry.npmjs.org`. If it doesn't exist, the extraction is auto-rejected.
2. **Version Verification** — check that extracted versions actually exist for that package.
3. **Evidence Quote** — moderator can grep the original article for the verbatim quote. If it's fabricated, reject.
4. **Confidence Threshold** — extractions below 0.7 confidence are auto-rejected.
5. **Deduplication** — if the package+version is already in our DB, skip (prevents resubmission spam).
6. **Rate Limiting** — 10 submissions/hour per user prevents flooding.
