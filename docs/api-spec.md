# LibGuard — API Specification

Base URL: `https://api.libguard.dev/v1` (production)

## Endpoints

### `GET /v1/check`

Fast lookup for a single package. This is the CLI's hot path — must be <100ms p95.

**Query params:**
| Param | Type | Required | Description |
|---|---|---|---|
| `name` | string | yes | Package name (e.g. `lodash`) |
| `version` | string | yes | Exact version (e.g. `4.17.20`) |
| `ecosystem` | string | no | Default: `npm` |

**Response (200):**
```json
{
  "status": "clean",
  "advisories": []
}
```

**Response (200, blocked):**
```json
{
  "status": "blocked",
  "advisories": [
    {
      "id": "uuid",
      "title": "Malicious code in event-stream@3.3.6",
      "severity": "critical",
      "category": "compromised",
      "summary": "Flatmap-stream dependency injects cryptocurrency wallet stealer",
      "source_url": "https://blog.npmjs.org/post/180565383195/...",
      "external_ids": ["CVE-2018-1000620"]
    }
  ]
}
```

### `POST /v1/check/batch`

Batch check for full dependency trees. Used by CLI after `--dry-run` resolution.

**Request body:**
```json
{
  "packages": [
    { "name": "lodash", "version": "4.17.21" },
    { "name": "event-stream", "version": "3.3.6" }
  ],
  "ecosystem": "npm"
}
```

**Response (200):**
```json
{
  "clean": [
    { "name": "lodash", "version": "4.17.21" }
  ],
  "blocked": [
    {
      "name": "event-stream",
      "version": "3.3.6",
      "advisories": [...]
    }
  ]
}
```

### `POST /v1/submit`

Submit a URL for LLM extraction. Requires authentication.

**Request body:**
```json
{
  "url": "https://socket.dev/blog/...",
  "notes": "Optional context about the attack"
}
```

**Response (202):**
```json
{
  "submission_id": "uuid",
  "status": "queued"
}
```

### `GET /v1/submissions/:id`

Check status of a submission.

**Response (200):**
```json
{
  "id": "uuid",
  "url": "https://...",
  "status": "extracted",
  "extracted_data": {
    "packages": [
      {
        "name": "shai-hulud",
        "affectedVersions": ["1.0.0", "1.0.1"],
        "category": "malicious",
        "severity": "critical"
      }
    ]
  },
  "llm_confidence": 0.92,
  "created_at": "2026-05-20T12:00:00Z",
  "processed_at": "2026-05-20T12:00:15Z"
}
```

### `GET /v1/advisories/:packageName`

Public browse endpoint. Returns all approved advisories for a package.

**Response (200):**
```json
{
  "package_name": "event-stream",
  "ecosystem": "npm",
  "advisories": [
    {
      "id": "uuid",
      "title": "...",
      "versions": ["3.3.6"],
      "severity": "critical",
      "category": "compromised",
      "summary": "...",
      "source_url": "...",
      "external_ids": ["CVE-2018-1000620"],
      "created_at": "...",
      "approved_at": "..."
    }
  ]
}
```

## Authentication

- `/check` and `/check/batch` — no auth required (public, rate-limited by IP)
- `/submit` — requires Bearer token (GitHub OAuth)
- Admin endpoints — requires admin role

## Rate Limits

| Endpoint | Limit |
|---|---|
| `/check` | 100 req/min per IP |
| `/check/batch` | 30 req/min per IP |
| `/submit` | 10 req/hour per user |

## Error Responses

All errors follow this shape:
```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Too many requests. Try again in 45 seconds.",
    "retry_after": 45
  }
}
```
