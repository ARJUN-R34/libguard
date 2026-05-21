# LibGuard — CLI Design

## Installation

```bash
npm install -g @libguard/cli
```

## Usage

```bash
libguard <package-manager> <command> [args...]
```

### Examples

```bash
# Install a single package with protection
libguard npm install lodash

# Install from package.json with full tree check
libguard npm install

# Works with pnpm and yarn too
libguard pnpm add axios
libguard yarn add react

# Bypass a specific package (escape hatch)
libguard npm install some-pkg --allow some-pkg@1.2.3

# Strict mode (fail if API unreachable)
LIBGUARD_STRICT=1 libguard npm install
```

## How It Works

```
libguard npm install foo@1.2.3
    │
    ├─1─► Parse command: detect package manager + args
    │
    ├─2─► Resolve full dependency tree:
    │     npm install --dry-run --json
    │     (gets ALL transitive deps that would be installed)
    │
    ├─3─► Query LibGuard API:
    │     POST /v1/check/batch { packages: [...all deps...] }
    │
    ├─4─► Decision:
    │     ├── ALL CLEAN → spawn real `npm install foo@1.2.3`
    │     └── BLOCKED  → print advisory table, exit 1
    │
    └─5─► (optional) Cache result in ~/.libguard/cache.json
```

## Output Format

### Clean install:
```
 ✓ Checked 47 packages against LibGuard registry
 ✓ No known supply-chain threats detected

Running: npm install foo@1.2.3
...npm output...
```

### Blocked install:
```
 ✗ BLOCKED — 1 package flagged as malicious

 ┌──────────────────────────────────────────────────────────┐
 │ event-stream@3.3.6                                       │
 │ Category: compromised | Severity: critical               │
 │                                                          │
 │ Flatmap-stream dependency injects cryptocurrency         │
 │ wallet stealer targeting Copay users.                    │
 │                                                          │
 │ Source: https://blog.npmjs.org/post/180565383195/...     │
 │ Advisory: CVE-2018-1000620                               │
 └──────────────────────────────────────────────────────────┘

 To bypass (at your own risk):
   libguard npm install foo --allow event-stream@3.3.6

 To report a false positive:
   https://libguard.dev/dispute/advisory-uuid
```

## Configuration

### `.libguardrc` (project-level)

```json
{
  "block_level": "high",
  "allow": [
    "some-pkg@1.2.3"
  ],
  "strict": false,
  "api_url": "https://api.libguard.dev/v1",
  "cache_ttl_minutes": 15
}
```

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `LIBGUARD_API_URL` | `https://api.libguard.dev/v1` | API base URL |
| `LIBGUARD_STRICT` | `0` | If `1`, fail when API is unreachable |
| `LIBGUARD_BLOCK_LEVEL` | `high` | Minimum severity to block (`low`, `medium`, `high`, `critical`) |
| `LIBGUARD_CACHE_TTL` | `15` | Cache TTL in minutes |
| `LIBGUARD_NO_CACHE` | `0` | If `1`, skip local cache |

## Exit Codes

| Code | Meaning |
|---|---|
| `0` | Clean — install proceeded successfully |
| `1` | Blocked — malicious package detected |
| `2` | API error + strict mode (install not attempted) |
| `3` | Invalid usage / parse error |

## Package Manager Detection

If the first argument is omitted, detect from lockfile presence:
1. `pnpm-lock.yaml` → pnpm
2. `yarn.lock` → yarn
3. `package-lock.json` → npm
4. fallback → npm

## Offline / Cache Behavior

- CLI caches API responses in `~/.libguard/cache.json`
- Cache is keyed by `package@version`
- Default TTL: 15 minutes
- `--no-cache` flag forces fresh lookup
- If API unreachable AND cache miss: fail-open (warn) or fail-closed (based on `strict` setting)
