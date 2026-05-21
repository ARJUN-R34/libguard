# LibGuard

Supply-chain attack protection for the npm ecosystem.

LibGuard provides a curated registry of known-malicious packages and a CLI tool (`libguard`) that blocks them before they reach your machine.

## Quick Start

```bash
npm install -g @libguard/cli
```

```bash
libguard npm install event-stream@3.3.6    # BLOCKED (compromised)
libguard npm install shai-hulud@1.0.0      # BLOCKED (malicious worm)
libguard npm install crossenv@1.0.0        # BLOCKED (typosquat)

# Safe packages pass through normally:
libguard npm install lodash@4.17.21        # installs fine
```

## Local Development

### Prerequisites

- Node.js >= 18
- Docker (for local Postgres)

### Setup

```bash
cd ~/Personal/Code/LibGuard

# Start Postgres + run migrations + seed data
npm run setup --workspace=packages/web

# Start the web app
cd packages/web && npm run dev

# In another terminal, build and link the CLI
cd packages/cli && npm run build && npm link
```

### Test the CLI against local API

```bash
LIBGUARD_API_URL=http://localhost:3000/api/v1 libguard npm install event-stream@3.3.6
```

## Project Structure

```
LibGuard/
├── packages/
│   ├── cli/                       # @libguard/cli
│   │   └── src/
│   │       ├── commands/          # libguard command logic
│   │       ├── registry/          # Static fallback advisories
│   │       ├── api/               # API client + disk cache
│   │       └── utils/             # Config, output, arg parsing
│   └── web/                       # Next.js API + frontend
│       └── src/
│           ├── app/               # App Router (pages + API routes)
│           ├── db/                # Drizzle schema + migrations
│           ├── lib/               # Core logic (checks, extraction)
│           └── components/        # React components
├── docker-compose.yml             # Local Postgres
└── scripts/dev-setup.sh           # One-command local setup
```

## API Endpoints


| Endpoint                   | Method | Description                   |
| -------------------------- | ------ | ----------------------------- |
| `/api/v1/check/batch`      | POST   | Batch check packages          |
| `/api/v1/check`            | GET    | Single package check          |
| `/api/v1/advisories/:name` | GET    | Get advisories for a package  |
| `/api/v1/submit`           | POST   | Submit URL for LLM extraction |


## CLI Usage

```
libguard <pm> <command> [args...] [options]

Options:
  --allow          Bypass checks for specific packages
  --strict         Fail if API is unreachable
  --no-cache       Skip local cache
  --verbose        Detailed output
```

Configuration via `.libguardrc` in project root or environment variables:


| Variable               | Default                       | Description               |
| ---------------------- | ----------------------------- | ------------------------- |
| `LIBGUARD_API_URL`     | `https://api.libguard.dev/v1` | API endpoint              |
| `LIBGUARD_STRICT`      | `0`                           | Fail-closed when API down |
| `LIBGUARD_BLOCK_LEVEL` | `high`                        | Minimum severity to block |


## License

MIT