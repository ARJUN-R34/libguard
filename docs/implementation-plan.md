# LibGuard — Implementation Plan

Follow each step in sequence. Mark "Done" with a two-line summary after completion.

---

## Step 1: Project scaffolding — Done

Initialized npm workspace monorepo at ~/Personal/Code/LibGuard with packages/cli, packages/api, packages/web.
Added tsconfig.json, .gitignore, .npmrc, .nvmrc, and full docs/ directory with architecture specs.

---

## Step 2: CLI package — basic structure — Done

Created packages/cli with bin field, tsup ESM build (single file + shebang), commander-based entry point.
Parses `libguard <pm> <command> [args...]` with validation for npm/pnpm/yarn and install/i/add/ci commands.

---

## Step 3: Static advisory registry — Done

Created advisories.ts with 20 seeded entries (event-stream, ua-parser-js, coa, rc, node-ipc, colors, faker, eslint-scope, shai-hulud, crossenv, lottie-player, etc.).
Implemented checkPackages() with exact version match + semver range + wildcard (*) support.

---

## Step 4: CLI — single package check flow — Done

Integrated arg parsing → registry lookup → decision flow. Clean packages spawn real pm command; blocked packages print advisory box and exit 1.
Tested end-to-end: `libguard npm install event-stream@3.3.6` blocks, `libguard npm install lodash@4.17.21` passes through.

---

## Step 5: CLI — dry-run transitive resolution — Done

When no explicit packages in args (bare `libguard npm install`), runs `npm install --dry-run --json` to resolve full tree.
Parses all added packages from JSON output and checks entire tree. Reports all blocked packages, not just first hit.

---

## Step 6: CLI — UX polish — Done

ANSI colored output with severity-based coloring, boxed advisory display, `--allow` bypass flag, `--verbose`, `--strict` flags.
Added .libguardrc config file support + env var overrides (LIBGUARD_STRICT, LIBGUARD_BLOCK_LEVEL, etc.), severity-based filtering (block vs warn).

---

## Step 7: API — Next.js setup — Done

Created packages/web as Next.js 15 app (App Router) with API routes: GET /v1/check, POST /v1/check/batch, GET /v1/advisories/[packageName].
Connected to Neon Postgres via Drizzle ORM with proper Zod validation on batch endpoint, caching headers, and error handling.

---

## Step 8: Database — schema + seed — Done

Created Drizzle schema (advisories, submissions, sync_cursors tables) with proper indexes.
Built seed script with 17 known-malicious entries + OSV sync utility (fetches MAL- advisories, infers severity, deduplicates).

---

## Step 9: CLI — wire to API — Done

Added API client (batch + single check, 5s timeout), disk cache (~/.libguard/cache.json with TTL), and graceful fallback to static registry.
Strict mode exits 2 if API unreachable. Verbose mode logs fallback. Cache splits packages into cached/uncached for minimal API calls.

---

## Step 10: Web frontend — browse + search — Done

Created advisory browse page at /advisories/[packageName] with server-side DB query, AdvisoryCard component with severity badges.
Added SearchBar client component with router navigation, Tailwind dark theme styling, and responsive layout.

---

## Step 11: Web frontend — submit URL — Done

Created /submit page with GitHub OAuth via NextAuth v5, SubmitForm client component, and POST /api/v1/submit endpoint.
Auth-gated submissions, Zod validation, stores to submissions table with 'queued' status for background processing.

---

## Step 12: LLM extraction pipeline — Done

Built full pipeline: scraper (fetch+Readability+JSDOM), LLM extraction (AI SDK generateObject with strict Zod schema), npm registry verification.
Trusted source auto-approval, confidence threshold (0.7), package existence check, and moderation routing all implemented.

---

## Step 13: Moderation queue — Done

Created /admin/moderation page with auth guard, server-side pending advisory query, and ModerationList client component.
Server action `moderateAdvisory` handles approve/reject with DB update + path revalidation. Shows evidence quote + confidence from LLM.

---

## Step 14: Publish + distribute

- Publish CLI to npm with provenance
- Deploy API + web to Vercel
- Write README.md
- GitHub Action for CI
- Set up domain (libguard.dev)
