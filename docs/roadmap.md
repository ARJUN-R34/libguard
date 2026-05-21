# LibGuard — Roadmap

## Phase 0: MVP (Week 1)

**Goal:** Prove the CLI UX end-to-end with a static registry.

- [ ] CLI (`libguard`) with basic argument parsing
- [ ] Static JSON registry seeded with ~20 famous attacks:
  - event-stream@3.3.6
  - ua-parser-js@0.7.29, 0.8.0, 1.0.0
  - coa@2.0.3, 2.0.4, 2.1.1, 2.1.3, 3.0.1, 3.1.3
  - rc@1.2.9, 1.3.9, 2.3.9
  - node-ipc@10.1.1, 10.1.2, 10.1.3
  - colors@1.4.1, 1.4.2
  - faker@6.6.6
  - peacenotwar@*
  - flatmap-stream@0.1.1
  - shai-hulud (all versions)
  - crossenv, cross-env.js (typosquats)
  - eslint-scope@3.7.2
- [ ] Direct dep checking (no transitive yet)
- [ ] Basic CLI output (blocked / clean)
- [ ] Publish to npm as scoped package

## Phase 1: API + Transitive Checking (Week 2)

**Goal:** Real API backed by Postgres, transitive dep resolution.

- [ ] Next.js API routes: `/check`, `/check/batch`
- [ ] Postgres schema (Neon)
- [ ] OSV.dev daily sync (MAL- advisories + npm CVEs)
- [ ] OpenSSF malicious-packages sync
- [ ] CLI uses API instead of static JSON
- [ ] Transitive dep checking via `npm install --dry-run --json`
- [ ] Local cache layer (~/.libguard/cache.json)
- [ ] Publish CLI v0.1.0

## Phase 2: Web Frontend + LLM Pipeline (Week 3)

**Goal:** Community submissions via URL → LLM extraction.

- [ ] Next.js frontend: browse/search advisories
- [ ] Submit URL form (authenticated)
- [ ] Scrape + clean pipeline (@mozilla/readability)
- [ ] LLM extraction with Zod schema (AI SDK + generateObject)
- [ ] npm registry verification (package + version exist)
- [ ] Moderation queue UI
- [ ] GitHub OAuth for submitters
- [ ] Rate limiting (Upstash Redis)

## Phase 3: Trust + Quality (Week 4)

**Goal:** Reduce false positives, build trust.

- [ ] Trusted source whitelist + auto-approval
- [ ] Dispute flow (anyone can challenge an advisory)
- [ ] Per-package public advisory page
- [ ] Severity-based blocking tiers (configurable)
- [ ] `.libguardrc` project-level config
- [ ] `--allow` flag for CLI bypass
- [ ] Confidence scoring visible in moderation UI

## Phase 4: Ecosystem Integration (Ongoing)

**Goal:** Make LibGuard a standard part of the security toolchain.

- [ ] Push approved advisories to OpenSSF malicious-packages as PRs
- [ ] GitHub Action: `libguard/check-deps-action`
- [ ] Cursor `beforeShellExecution` hook companion
- [ ] VS Code extension (warning on import)
- [ ] pnpm `readPackage` hook integration
- [ ] Homebrew formula
- [ ] npm provenance signing for CLI releases
- [ ] Verdaccio plugin for registry-level enforcement
- [ ] Support PyPI + Go ecosystems

## Prior Art & Differentiation

| Project | How LibGuard differs |
|---|---|
| `npq` | LibGuard has its own community-driven + LLM-extracted registry |
| Socket CLI | LibGuard is free/open-source, community-driven |
| `npm audit` | Only covers CVEs. LibGuard covers MAL-, behavioral, and community-reported |
| OSV.dev | OSV requires formal advisory filing. LibGuard ingests blog posts same-day |
| OpenSSF malicious-packages | Accepts PRs only (slow). LibGuard has "paste a URL" UX |

## Tech Stack

| Layer | Technology |
|---|---|
| Monorepo | npm workspaces |
| CLI | TypeScript + commander + execa + tsup |
| API | Next.js 16 App Router (Vercel) |
| Database | Neon Postgres (Vercel Marketplace) |
| Queue | Inngest or Vercel Workflow |
| LLM | Vercel AI SDK + generateObject |
| LLM Provider | Claude Sonnet / GPT-4o-mini via AI Gateway |
| HTML cleanup | @mozilla/readability + jsdom |
| Auth | GitHub OAuth (NextAuth) |
| Rate limiting | Upstash Redis |
| CLI distribution | npm + GitHub Releases + npm provenance |
| Frontend | Next.js + Tailwind + shadcn/ui |
