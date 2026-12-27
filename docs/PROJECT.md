# Project Definition: Agentic Toolbox

**Document Status**: Active
**Role**: Product Requirements Document (PRD) / Vision Statement
**Perspective**: Project Lead → Developer / Contributor

---

## 1. Product Vision

Agentic Toolbox is a **cross-platform AI agent and skill synchronization engine**. It solves the fragmentation problem where different AI coding tools (OpenCode, Claude Code, GitHub Copilot, standard `.agents/`) expect configuration in different locations with different field schemas.

The vision: **Define once, sync everywhere.** Maintain a single source of truth for your AI agents and skills, and let the toolkit handle platform-specific transformations and distribution.

Unlike tool-specific configuration managers, Agentic Toolbox:

- Is **tool-agnostic** — works with any AI coding assistant via an OOP target abstraction
- Uses a **superset format** — master files contain all fields; each target declares a whitelist of fields it supports
- Supports **project-level customization** — override package templates locally
- Is **technology-neutral** — pure Node.js CLI, no cloud dependency
- Guarantees **preview ≡ write** — `diff` and `sync` share the exact same target transform

---

## 2. Target Audience

Agentic Toolbox is designed for:

- **AI-Assisted Developers** — Engineers who use AI coding assistants daily and want consistent agent/skill configurations across tools
- **Tool Developers** — Creators of AI coding assistants who want a standard format for agent/skill definitions
- **Team Leads** — Organizations wanting standardized AI assistant configurations across team members
- **Agent/Skill Authors** — People creating reusable agents and skills who want maximum platform compatibility

---

## 3. Core Use Cases

### 3.1. Single Source of Truth

The user defines agents and skills once in the toolkit (or their project), runs `agentic-toolbox`, and gets properly formatted configurations for OpenCode, Claude Code, and standard `.agents/` directories.

### 3.2. Cross-Platform Agent/Skill Development

Authors write agents/skills using a superset of all platform fields. Each target subclass declares an `includeFields` **whitelist** — fields not on the whitelist are dropped, so unknown or platform-specific fields never leak through:

- **OpenCode (`OpenCodeTarget`, `.opencode/`)**: keeps 14 fields (`name`, `description`, `mode`, `model`, `color`, `temperature`, `steps`, `disable`, `prompt`, `hidden`, `top_p`, `permission`, `reasoningEffort`, `textVerbosity`)
- **Claude (`ClaudeTarget`, `.claude/`)**: keeps 16 fields (`name`, `description`, `model`, `color`, `tools`, `disallowedTools`, `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `effort`, `isolation`, `initialPrompt`)
- **Standard (`AgentsTarget`, `.agents/`)**: empty whitelist = passthrough (keeps all fields)

The transform uses a single `yaml` Document path in `BaseTarget`: parse → whitelist filter → optional comment stripping → reassemble. `transform.preserveComments` (default `false`) controls whether YAML comments and blank lines survive; when false, comments are stripped surgically without canonicalizing scalar styles, key order or indentation.

### 3.3. Project-Level Customization

Consuming projects can maintain their own `./agents/` and `./skills/` directories. On sync, these **override** package templates, allowing project-specific customizations without forking the toolkit. `sync.conflict` (`warn` | `overwrite` | `backup`, default `warn`) governs existing destination files; `warn` preserves them (no destructive wipe).

### 3.4. Bootstrapping / Self-Hosting

The toolkit is designed for **bootstrapping** — a recent published copy of itself (`agentic-toolbox@^0.9.0` as devDependency) is used to develop the toolkit itself. This creates a **recursive improvement cycle**:

- Published sync engine manages the toolkit's own agents and skills
- Published creation skills (`agent-creator`, `skill-creator`, `agentic-resource-gatherer`) build new agents and skills for the toolkit
- Project-planning suite (`project-planner` + 4 planning skills) drives roadmap and execution work
- **Recursive improvement loop**: toolkit → better agents/skills → better toolkit

This approach, known as **bootstrapping** in software engineering, ensures the toolkit validates itself in real-world usage and continuously improves through self-application.

### 3.5. Toolkit Development (Traditional)

Developers can work on the toolkit directly with full TypeScript support, `npm run dev` (build + sync with `--verbose`), and `npm run build` (Vite dual ESM/CJS output).

---

## 4. Domain Concepts (The Agentic Toolbox Ontology)

| Concept           | Definition                                                                                                       | Relationship                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **Agent**         | An AI persona definition with frontmatter (capabilities, triggers, permissions) and a system prompt              | Consumed by AI tools; synced to target directories            |
| **Skill**         | A reusable automation capability with frontmatter (triggers, instructions, I/O format) and Markdown instructions | Invoked by agents or users; synced to target directories      |
| **Target**        | First-class OOP platform (`BaseTarget` subclass): directory, whitelist, layout, discovery markers                | Owns all platform-specific behavior; registered in `@targets` |
| **Transform**     | Single Document-path frontmatter filter (`BaseTarget.transform`) with `preserveComments` policy                  | Shared by `sync` and `diff` (preview ≡ write)                 |
| **Project Merge** | Merging project-level `./agents/`, `./skills/` with package templates                                            | Project files override package files on sync                  |
| **Config**        | `agentic-toolbox.json` defining targets, selection, conflict/backup, transform and paths                         | Controls sync behavior                                        |

---

## 5. Success Criteria (The "Definition of Done")

From a product perspective, Agentic Toolbox is successful when:

1. **Reliability**: A user can define an agent once, run `agentic-toolbox`, and get working configurations in `.opencode/`, `.claude/`, and `.agents/` without manual edits.
2. **Fidelity**: No data loss during transform — all whitelisted fields preserved (including comments when requested), unsupported fields cleanly dropped.
3. **Extensibility**: Adding a new target (e.g. Copilot) requires one new `src/targets/<name>/` directory plus one `TARGET_NAMES` entry and registry line — no edits to `config`, `sync`, or `cli`.
4. **Project Customization**: Project-level customizations work seamlessly and override package templates.
5. **Developer Experience**: `npm run build && npx agentic-toolbox` works out of the box; clear structured errors; helpful `--help`.
6. **Safety**: Zero data corruption — `sync.conflict=warn` never wipes user data; `--dry-run` performs a real read-only preview; `diff` reports the exact line changes that `sync` would write.
7. **Adoption**: Toolkit is consumable as an npm dependency from the npm registry.
8. **Bootstrapping**: Toolkit uses its own published npm package to build itself (recursive improvement via bootstrapping).
