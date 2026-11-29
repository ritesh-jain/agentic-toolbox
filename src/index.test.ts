import { describe, it, expect, vi, afterEach } from 'vitest';

const originalArgv = process.argv;

afterEach(() => {
  process.argv = originalArgv;
  vi.restoreAllMocks();
});

describe('index entry point', () => {
  it('imports the module and runs main for --version without exiting the process', async () => {
    process.argv = ['node', 'agentic-toolbox', '--version'];

    // Prevent the fire-and-forget main() from terminating the test worker.
    const exitSpy = vi
      .spyOn(process, 'exit')
      .mockImplementation(
        (() => undefined) as unknown as (code?: string | number | null  ) => never,
      );

    const mod = await import('./index');
    expect(mod).toBeDefined();

    // Allow the queued main() microtask to run to completion.
    await new Promise<void>((resolve) => {
      setImmediate(() => resolve());
    });

    expect(exitSpy).toHaveBeenCalled();
  });
});
