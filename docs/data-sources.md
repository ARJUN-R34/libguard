# LibGuard — Data Sources

## Primary Sources (Auto-synced)

### 1. OSV.dev

**What:** Google's open-source vulnerability aggregator. Covers CVE, GHSA, and MAL- advisories.

**API:**
```bash
# Query a specific package + version
curl -s -X POST https://api.osv.dev/v1/query \
  -d '{"package":{"name":"event-stream","ecosystem":"npm"},"version":"3.3.6"}'

# Query all vulns for a package (any version)
curl -s -X POST https://api.osv.dev/v1/query \
  -d '{"package":{"name":"event-stream","ecosystem":"npm"}}'

# Bulk query (batch)
curl -s -X POST https://api.osv.dev/v1/querybatch \
  -d '{"queries":[{"package":{"name":"lodash","ecosystem":"npm"},"version":"4.17.20"}]}'
```

**Sync strategy:** Daily full sync via OSV's GCS export (`gs://osv-vulnerabilities/npm/`) or paginated API calls.

**Coverage:** CVEs + GHSA + MAL- IDs. Good for formally-reported issues. Misses zero-advisory malicious packages.

---

### 2. OpenSSF Malicious Packages

**What:** Community-maintained dataset of confirmed-malicious packages. Hosted at `github.com/ossf/malicious-packages`.

**Format:** YAML files per advisory, ingested into OSV with `MAL-` prefix.

**Sync strategy:**
- Clone/pull the repo daily
- Parse YAML files from `malicious/npm/` directory
- Each file contains package name, versions, and evidence

**Coverage:** Confirmed-malicious (not just vulnerable). Biased toward npm and PyPI. Accepts community PRs.

---

### 3. npm Registry (Verification only)

**What:** Used to verify that extracted package names and versions actually exist.

**API:**
```bash
# Check if package exists + get all versions
curl -s https://registry.npmjs.org/<package-name>

# Check specific version
curl -s https://registry.npmjs.org/<package-name>/<version>
```

**Purpose:** Anti-hallucination guard. If the LLM extracts a package name that doesn't exist on npm, auto-reject.

---

## Secondary Sources (Community-submitted URLs)

These are scraped and processed by the LLM extraction pipeline when users submit URLs.

### Trusted Sources (auto-approve when confidence > 0.8)

| Source | URL Pattern | Signal Quality |
|---|---|---|
| Socket.dev Blog | `socket.dev/blog/*` | Excellent — primary malicious package reporter |
| Snyk Blog | `snyk.io/blog/*` | Excellent — deep technical analysis |
| npm Blog | `blog.npmjs.org/*` | Authoritative — first-party |
| GitHub Advisories | `github.com/advisories/*` | Authoritative — GHSA source |
| JFrog Research | `jfrog.com/blog/*` | Very good — active malware research |
| Phylum Blog | `phylum.io/blog/*` | Very good — behavioral analysis |
| Checkpoint Research | `research.checkpoint.com/*` | Good — large research team |
| BleepingComputer | `bleepingcomputer.com/*` | Good — fast on news, sometimes shallow |

### Untrusted Sources (always moderated)

Everything else — personal blogs, Twitter/X threads, Reddit posts, Medium articles. These go through the full moderation queue regardless of LLM confidence.

---

## Source Priority (conflict resolution)

If multiple sources report conflicting info about the same package:

1. **npm official** (unpublished, deprecated flags) — highest trust
2. **OSV/GHSA** (formal advisory with CVE)
3. **OpenSSF malicious-packages** (community-verified)
4. **Trusted blog sources** (auto-approved with high confidence)
5. **Community submissions** (moderated)

If sources disagree on affected versions, use the *union* of all reported versions and flag for review.

---

## What We Intentionally Don't Sync

- **NVD (NIST)** — too slow, too noisy, npm-specific coverage is poor. OSV already aggregates the useful parts.
- **Snyk commercial DB** — requires paid API access. Use their blog posts via URL submission instead.
- **Socket commercial API** — same rationale. Their blog posts are fair game.
- **Retired.js** — focused on client-side JS library vulns (XSS in jQuery, etc.), not supply-chain attacks.
