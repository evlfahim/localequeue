#!/usr/bin/env node
import { CORE_VERSION } from '../core/index.js';

const args = process.argv.slice(2);
const cmd = args[0] ?? 'help';

if (cmd === '--version' || cmd === '-v' || cmd === 'version') {
  console.log(CORE_VERSION);
} else if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
  console.log(`localequeue ${CORE_VERSION}
Usage: localequeue <command> [options]
Commands:
  scan    Scan locale files and source code
  queue   Show stale-key queue
  diff    Show locale diffs
  copy    Copy a key value to clipboard
  version Print version
`);
} else {
  console.error(`Unknown command: ${cmd}`);
  process.exit(1);
}
