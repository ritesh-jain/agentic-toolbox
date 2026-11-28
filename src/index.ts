#!/usr/bin/env node
// Binary entry point
import { runCli } from './cli/run-cli.js';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const result = await runCli(args);
  process.exit(result.exitCode);
}

void main();