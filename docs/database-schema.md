# LibGuard — Database Schema

## Core Table: `advisories`

```sql
CREATE TABLE advisories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_name    TEXT NOT NULL,
  ecosystem       TEXT NOT NULL DEFAULT 'npm',
  versions        TEXT[] NOT NULL,
  severity        TEXT CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  category        TEXT CHECK (category IN ('malicious', 'compromised', 'typosquat', 'protestware', 'cve')),
  title           TEXT NOT NULL,
  summary         TEXT,
  source_url      TEXT NOT NULL,
  external_ids    TEXT[],
  evidence        JSONB,
  status          TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'disputed')),
  reported_by     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_at     TIMESTAMPTZ,
  approved_by     TEXT
);

CREATE INDEX idx_advisories_package_lookup
  ON advisories (package_name, ecosystem)
  WHERE status = 'approved';

CREATE INDEX idx_advisories_external_ids
  ON advisories USING GIN (external_ids);

CREATE INDEX idx_advisories_status
  ON advisories (status)
  WHERE status = 'pending';
```

## Table: `submissions`

Tracks user-submitted URLs through the extraction pipeline.

```sql
CREATE TABLE submissions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url             TEXT NOT NULL,
  submitted_by    TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('queued', 'scraping', 'extracted', 'approved', 'rejected', 'failed')),
  raw_content     TEXT,
  extracted_data  JSONB,
  llm_confidence  REAL,
  error_message   TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at    TIMESTAMPTZ
);

CREATE INDEX idx_submissions_status ON submissions (status);
CREATE INDEX idx_submissions_url ON submissions (url);
```

## Table: `sync_cursors`

Tracks sync progress for external data sources.

```sql
CREATE TABLE sync_cursors (
  source          TEXT PRIMARY KEY,
  last_synced_at  TIMESTAMPTZ NOT NULL,
  cursor_value    TEXT,
  metadata        JSONB
);
```

## Categories Explained

| Category | Description | Example |
|---|---|---|
| `malicious` | Package created with malicious intent from day one | Typosquats, cryptominers |
| `compromised` | Legitimate package with a hijacked release | `event-stream@3.3.6`, `ua-parser-js@0.7.29` |
| `typosquat` | Name similar to popular package, malicious payload | `electorn`, `crossenv` |
| `protestware` | Maintainer intentionally sabotages their own package | `node-ipc@10.1.1`, `colors@1.4.1` |
| `cve` | Traditional vulnerability with a CVE ID | `lodash` prototype pollution |

## Severity Behavior in CLI

| Severity | Default CLI behavior |
|---|---|
| `critical` | Block install, exit 1 |
| `high` | Block install, exit 1 |
| `medium` | Print warning, continue install |
| `low` | Silent (show in verbose mode only) |

Configurable via `.libguardrc` or `LIBGUARD_BLOCK_LEVEL` env var.
