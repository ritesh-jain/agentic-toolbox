# Roadmap

> [!IMPORTANT]
> **AI Agents**: If you are an AI, read the **AI Execution Workflow** in [AGENTS.md](../AGENTS.md).
> **Active work is tracked in [TRACKER.md](TRACKER.md)** — this file is the higher-level plan.

---

## 🎯 Current Sprint: v0.7.0 — DX & Release Hardening

*Active work is tracked in [TRACKER.md](TRACKER.md).*

**Must (release-blocking toward 1.0):**
- [ ] Raise test coverage toward 80% + CI coverage gate
- [ ] Remediate `npm audit` dependency vulnerabilities
- [x] Finish docs: `CODE-STANDARDS.md`, sync-engine & transform specs (co-located in `src/`)
- [ ] Config schema `version` field + migration path

**Should (DX):**
- [ ] Shell completions (bash/zsh/fish)
- [ ] Extend `--incremental` to non-transform targets + skills
- [ ] `--check` alias for `doctor`
- [ ] Watch mode (`--watch`)

---

## ✅ Shipped — v0.6.0 (CLI Architecture & Core Hardening)

All items from the v0.6.x sprint are complete (see [TRACKER.md](TRACKER.md) and [CHANGELOG.md](../CHANGELOG.md)):

- Strategy-pattern argument parser; per-command arg types
- Input sanitization (`sanitizePath`/`sanitizeConfigPath`) + path-traversal protection
- Logger stream injection, levels, `raw()`, and `--json` (JSONL) output
- Structured error architecture (`ERROR_CODES`, `CliError`, `MESSAGES`)
- Real `--dry-run` preview, `sync.backup`, `transform.preserveComments`, conflict warnings
- `--incremental` manifest sync and the read-only `doctor` command
- Vitest suite (71 tests) + CI typecheck/fail-on-red
- Full docs: ADRs, module reference, dev guides, migration guide

---

## 🔮 Next: Production Hardening (v1.0.x)

- [ ] Raise test coverage toward 80%+ (thresholds configured; more tests needed)
- [ ] Performance benchmarks
- [ ] Security audit (`npm audit` currently reports dependency vulns)
- [x] Finish remaining docs (`CODE-STANDARDS.md`, sync-engine/transform specs co-located)
- [ ] `v1.0.0` tag + GitHub release

## Post v1.0.x — Major Goals (backlog)

- **Plugin System**: custom transformers, validators, target handlers via plugin API
- **Additional Targets**: Cursor, Windsurf, Zed, VS Code extensions
- **Remote Configuration**: fetch agent/skill definitions from a remote registry
- **Web UI / Dashboard**: optional local dashboard for managing agents/skills

## Technical Debt & Ideas (backlog)

| Item | Priority | Effort | Notes |
|------|----------|--------|-------|
| Shell completions (bash/zsh/fish) | Medium | Medium | Not started |
| Watch mode (`--watch`) | Low | Medium | Auto re-sync on change |
| Schema migration | Low | Low | Handle config version upgrades |
| Extend `--incremental` to non-transform targets/skills | Medium | Medium | Currently covers transform-target agents |
| `--check` alias for `doctor` | Low | Low | Needs parser/type alias support |

---

*Completed work is documented in [CHANGELOG.md](../CHANGELOG.md); per-item status in [TRACKER.md](TRACKER.md).*