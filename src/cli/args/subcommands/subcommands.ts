// Subcommand definitions
import { SubcommandDefinition } from '@types';
import { syncCommand } from '../../commands/sync/sync';
import { validateCommand } from '../../commands/validate/validate';
import { diffCommand } from '../../commands/diff/diff';
import { initCommand } from '../../commands/init/init';
import { doctorCommand } from '../../commands/doctor/doctor';

export const subcommands: SubcommandDefinition[] = [
  {
    name: 'sync',
    description: 'Sync agents and skills to target directories',
    flags: [
      {
        name: 'dryRun',
        alias: 'd',
        description: 'Preview changes without applying',
        type: 'boolean',
      },
      { name: 'verbose', alias: 'v', description: 'Enable verbose output', type: 'boolean' },
      { name: 'targets', alias: 't', description: 'Comma-separated targets', type: 'string[]' },
      { name: 'config', alias: 'c', description: 'Custom config file', type: 'string' },
    ],
    handler: syncCommand,
  },
  {
    name: 'validate',
    description: 'Validate config file and agent/skill definitions',
    flags: [
      { name: 'config', alias: 'c', description: 'Custom config file', type: 'string' },
      { name: 'verbose', alias: 'v', description: 'Enable verbose output', type: 'boolean' },
    ],
    handler: validateCommand,
  },
  {
    name: 'diff',
    description: 'Show unified diff of what would change',
    flags: [
      { name: 'config', alias: 'c', description: 'Custom config file', type: 'string' },
      { name: 'targets', alias: 't', description: 'Comma-separated targets', type: 'string[]' },
    ],
    handler: diffCommand,
  },
  {
    name: 'init',
    description: 'Create a new agentic-toolbox.json config file',
    flags: [
      { name: 'force', alias: 'f', description: 'Overwrite existing config', type: 'boolean' },
      {
        name: 'agents',
        description: 'Comma-separated agent names to sync (non-interactive)',
        type: 'string[]',
      },
      {
        name: 'skills',
        description: 'Comma-separated skill names to sync (non-interactive)',
        type: 'string[]',
      },
    ],
    handler: initCommand,
  },
  {
    name: 'doctor',
    alias: 'check',
    description: 'Report target directory contents vs tool-managed files (read-only)',
    flags: [
      { name: 'config', alias: 'c', description: 'Custom config file', type: 'string' },
      { name: 'verbose', alias: 'v', description: 'Enable verbose output', type: 'boolean' },
    ],
    handler: doctorCommand,
  },
];
