# 🚀 Cross-Platform AI Agent & Skill Sync Engine

A tool-agnostic pipeline that syncs your AI coding personas (`agents`) and utility capabilities (`skills`) into the layout each tool expects (`.opencode/`, `.claude/`, `.agents/`). One master file per agent/skill; the engine transforms per target. No symlinks.

---

## Install

Requires Node.js `>=20`. Two ways to use it:

### Option A — Dev dependency (recommended)

```bash
npm install --save-dev agentic-toolbox        # or @0.6.0
```

Adds the `agentic-toolbox` **binary** to your path, so commands call it directly (no `npx`). Optional convenience scripts:

```json
{
  "scripts": {
    "toolbox": "agentic-toolbox",
    "toolbox:init": "agentic-toolbox init",
    "toolbox:sync": "agentic-toolbox sync"
  }
}
```

> Passing flags to an npm script needs `--`: `npm run toolbox -- sync --dry-run`.

### Option B — `npx` (no install)

```bash
npx agentic-toolbox --help
```

Examples below assume Option A; for Option B prefix with `npx`.

---

## Quick start

```bash
agentic-toolbox init      # create agentic-toolbox.json (interactive; --force to overwrite)
agentic-toolbox sync      # sync to configured targets
```

Running `agentic-toolbox` with **no command** prints help and exits non-zero (it does not implicitly sync).

---

## Commands

| Command                                                                                                                         | Description                                             |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `agentic-toolbox sync`                                                                                                          | Sync agents/skills to target dirs                       |
| `agentic-toolbox init`                                                                                                          | Create default `agentic-toolbox.json` (`--force`)       |
| `agentic-toolbox validate`                                                                                                      | Validate config + definitions                           |
| `agentic-toolbox diff`                                                                                                          | Show what would change                                  |
| `agentic-toolbox doctor`                                                                                                        | Report target-dir contents vs managed files (read-only) |
| `--dry-run` / `--json` / `--config <p>` / `--targets <l>` / `--conflict <m>` / `--verbose` / `--quiet` / `--version` / `--help` | Flags (`--conflict`: `overwrite` \\                     | `warn` \\ | `backup`; `init` also `--agents`/`--skills`) |

---

## Configuration

`agentic-toolbox.json` (project root): `{ "targets": ["opencode", "claude"] }`. All fields optional; `init` generates one. See the full reference below.

---

## Docs

| Guide                                                                                                | What's inside                                                                           |
| ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [Usage & configuration](docs/guide/usage.md)                                                         | config reference, auto-discovery, how it works, platform compatibility, troubleshooting |
| [Creating agents](docs/guide/agents.md)                                                              | agent creation (pipeline + manual)                                                      |
| [Creating skills](docs/guide/skills.md)                                                              | skill creation (pipeline + manual)                                                      |
| [Architecture](docs/ARCHITECTURE.md)                                                                 | system design + audit findings                                                          |
| [Contributing](CONTRIBUTING.md) · [Code standards](docs/CODE-STANDARDS.md) · [Dev guides](docs/dev/) | contributor docs                                                                        |
| [Roadmap](docs/ROADMAP.md) · [Tracker](docs/TRACKER.md) · [Changelog](CHANGELOG.md)                  | planning & history                                                                      |

---

## License

MIT — see [LICENSE](LICENSE).
