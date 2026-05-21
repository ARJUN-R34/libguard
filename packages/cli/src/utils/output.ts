import type { BlockedPackage } from '../registry/check.js';

const RED = '\x1b[31m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';

export function printBlocked(blocked: BlockedPackage[]): void {
  console.log('');
  console.log(`${RED}${BOLD} ✗ BLOCKED${RESET} — ${blocked.length} package(s) flagged as malicious`);
  console.log('');

  for (const pkg of blocked) {
    const border = '─'.repeat(60);
    console.log(`  ${RED}┌${border}┐${RESET}`);
    console.log(`  ${RED}│${RESET} ${BOLD}${pkg.name}@${pkg.version}${RESET}`);
    console.log(`  ${RED}│${RESET} Category: ${pkg.advisory.category} | Severity: ${severityColor(pkg.advisory.severity)}${pkg.advisory.severity}${RESET}`);
    console.log(`  ${RED}│${RESET}`);
    console.log(`  ${RED}│${RESET} ${pkg.advisory.title}`);

    if (pkg.advisory.summary) {
      console.log(`  ${RED}│${RESET} ${DIM}${pkg.advisory.summary}${RESET}`);
    }

    console.log(`  ${RED}│${RESET}`);
    console.log(`  ${RED}│${RESET} Source: ${DIM}${pkg.advisory.sourceUrl}${RESET}`);

    if (pkg.advisory.externalIds.length > 0) {
      console.log(`  ${RED}│${RESET} IDs: ${pkg.advisory.externalIds.join(', ')}`);
    }

    console.log(`  ${RED}└${border}┘${RESET}`);
    console.log('');
  }

  console.log(`  ${DIM}To bypass (at your own risk):${RESET}`);
  const bypassArgs = blocked.map((p) => `${p.name}@${p.version}`).join(' ');
  console.log(`    libguard <pm> install ... --allow ${bypassArgs}`);
  console.log('');
}

export function printWarning(warned: BlockedPackage[]): void {
  console.log('');
  console.log(`${YELLOW}${BOLD} ⚠ WARNING${RESET} — ${warned.length} package(s) have known advisories (below block threshold)`);
  console.log('');

  for (const pkg of warned) {
    console.log(`  ${YELLOW}•${RESET} ${pkg.name}@${pkg.version} — ${pkg.advisory.severity}: ${pkg.advisory.title}`);
  }

  console.log('');
}

export function printClean(count: number): void {
  console.log(`${GREEN} ✓${RESET} Checked ${count} package(s) against LibGuard registry`);
  console.log(`${GREEN} ✓${RESET} No known supply-chain threats detected`);
  console.log('');
}

export function printError(message: string): void {
  console.error(`${RED}${BOLD}[libguard] Error:${RESET} ${message}`);
}

function severityColor(severity: string): string {
  switch (severity) {
    case 'critical':
      return `${RED}${BOLD}`;
    case 'high':
      return RED;
    case 'medium':
      return YELLOW;
    default:
      return DIM;
  }
}
