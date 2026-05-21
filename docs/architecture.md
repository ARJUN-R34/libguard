# LibGuard — Architecture

## Overview

LibGuard is a supply-chain attack protection system consisting of:

1. **Registry** — A database of known-malicious npm packages and compromised versions
2. **API** — REST endpoints for querying the registry and submitting new reports
3. **Web Frontend** — Browse/search advisories + submit article URLs for LLM extraction
4. **CLI (`libguard`)** — Intercepts `npm install` and blocks compromised packages before they touch the machine

## System Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│  End user's machine                                                 │
│                                                                     │
│   libguard npm install foo@1.2.3                                     │
│       │                                                             │
│       ├─► resolve full dep tree (npm install --dry-run --json)      │
│       ├─► POST /v1/check/batch → LibGuard API                       │
│       ├─► if all clear → spawn real npm install                     │
│       └─► if blocked → print advisories, exit 1                    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│  LibGuard Cloud Service                                             │
│                                                                     │
│   ┌──────────┐    ┌──────────┐    ┌──────────────────────────┐     │
│   │ REST API │◄──►│ Postgres │    │ Background Workers       │     │
│   │ /check   │    │ (Neon)   │    │                          │     │
│   │ /submit  │    └──────────┘    │  • OSV daily sync        │     │
│   │ /browse  │                    │  • OpenSSF sync          │     │
│   └──────────┘                    │  • URL scrape + LLM      │     │
│                                   │  • npm registry verify   │     │
│                                   └──────────────────────────┘     │
│                                                                     │
│   ┌──────────────────┐    ┌──────────────────┐                     │
│   │ Next.js Frontend │    │ Moderation Queue │                     │
│   │ • Browse/search  │    │ • Review pending │                     │
│   │ • Submit URL     │    │ • Approve/reject │                     │
│   │ • Admin panel    │    └──────────────────┘                     │
│   └──────────────────┘                                              │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│  External Data Sources                                              │
│                                                                     │
│   • OSV.dev (CVE + GHSA + MAL- advisories)                         │
│   • OpenSSF malicious-packages (github.com/ossf/malicious-packages)│
│   • npm registry (package existence verification)                   │
│   • Blog articles / security reports (user-submitted URLs)          │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## Key Design Decisions

### Why not just CVEs?

Most supply-chain attacks (typosquats, install-script malware, compromised maintainers) never receive a CVE. They get:
- Unpublished by npm silently
- Added to OpenSSF `malicious-packages` as `MAL-` IDs
- Caught by behavioral scanners (Socket, Phylum)
- Sometimes nothing at all

LibGuard aggregates **all** of these sources plus community-submitted reports.

### Why LLM extraction?

Security blog posts and Twitter/X threads are often the *first* disclosure of a new malicious package — hours or days before any formal advisory is filed. By allowing anyone to paste a URL and having an LLM extract structured package data, LibGuard can react in minutes rather than days.

### Why transitive checking?

95%+ of real supply-chain attacks hit transitive dependencies, not direct ones. The CLI resolves the full planned dependency tree via `npm install --dry-run --json` before checking — this is non-negotiable for real protection.

### Fail-open vs fail-closed

Configurable. Default is fail-open with a warning if the LibGuard API is unreachable. Set `LIBGUARD_STRICT=1` for fail-closed behavior (recommended for CI).
