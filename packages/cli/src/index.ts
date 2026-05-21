import { Command } from 'commander';
import { libguard } from './commands/libguard.js';
import { scan } from './commands/scan.js';

const program = new Command();

program
  .name('libguard')
  .description('Shield your project from npm supply-chain attacks')
  .version('0.1.0');

program
  .command('scan')
  .description('Scan package.json dependencies against the LibGuard registry')
  .option('-p, --path <dir>', 'Path to directory containing package.json (defaults to cwd)')
  .option('--strict', 'Fail if LibGuard API is unreachable')
  .option('--verbose', 'Show detailed output')
  .action(scan);

program
  .argument('<pm>', 'Package manager to use: npm | pnpm | yarn')
  .argument('<command>', 'Command to run (e.g. install, add)')
  .argument('[args...]', 'Arguments to pass through')
  .option('--allow <packages...>', 'Allow specific package@version to bypass checks')
  .option('--strict', 'Fail if LibGuard API is unreachable')
  .option('--no-cache', 'Skip local cache')
  .option('--verbose', 'Show detailed output')
  .action(libguard);

program.parse();
