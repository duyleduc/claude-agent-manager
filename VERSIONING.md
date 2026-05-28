# Versioning

This project follows **[Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html)**: `MAJOR.MINOR.PATCH`.

- **MAJOR** — backward-incompatible changes. Users may need to take action to upgrade (manual data migration, config update, command rename).
- **MINOR** — backward-compatible new functionality. Existing workflows keep working.
- **PATCH** — backward-compatible bug fixes. No behavior change beyond fixing the documented bug.

The current version is in [`package.json`](./package.json). Releases are listed in [CHANGELOG.md](./CHANGELOG.md).

## What counts as MAJOR vs. MINOR vs. PATCH here

The public surface of this project is broader than just a library API. Treat any of these as **MAJOR**:

- A change to the SQLite schema that requires existing DB rows to be migrated, dropped, or re-shaped.
- Removal of, or breaking rename of, an HTTP endpoint under `/api/*`.
- Removal or breaking rename of a WebSocket message `type` (`output`, `input`, `attach`, `resize`, `initial`, lifecycle types).
- Removal or signature change of an `electron/preload.js` `contextBridge` method (`window.electron.*`).
- Changing the location of the SQLite DB file on disk such that prior installs can't find their data.
- Bumping the minimum required Node, Electron, or `claude` CLI major version.
- Changing the Electron `appId` (Linux desktop integration breaks; users effectively get a different app).
- Removal of a packaging target users were relying on (e.g. dropping the AppImage).

**MINOR** examples: adding a new API route, a new WS message type, a new IPC method, a new packaging target (`.rpm`, `.dmg`), a new optional column on an existing table, a new UI feature that doesn't change existing flows.

**PATCH** examples: native-module rebuild, dependency bumps with no behavior change, fixing a bug in PTY resize, fixing a regex, copy edits, documentation fixes.

## Conventional Commits

Releases are produced automatically by [release-please](https://github.com/googleapis/release-please) from commit messages on `main`. Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>[optional scope]: <subject>

[optional body]

[optional footer(s)]
```

| Type        | Triggers     | Use for                                                   |
| ----------- | ------------ | --------------------------------------------------------- |
| `feat:`     | MINOR bump   | A new user-visible feature                                |
| `fix:`      | PATCH bump   | A bug fix                                                 |
| `perf:`     | PATCH bump   | Performance improvement, no behavior change               |
| `refactor:` | (no bump)    | Code restructure with no external effect                  |
| `docs:`     | (no bump)    | README / CLAUDE.md / VERSIONING.md edits                  |
| `build:`    | (no bump)    | electron-builder config, packaging, build scripts         |
| `ci:`       | (no bump)    | GitHub Actions / CI changes                               |
| `chore:`    | (no bump)    | Dep bumps, tooling, anything housekeeping                 |
| `style:`    | (no bump)    | Formatting, whitespace                                    |
| `test:`     | (no bump)    | Tests only                                                |

**Breaking changes → MAJOR bump.** Two equivalent ways to mark one:

```bash
# Style 1: bang after the type/scope
git commit -m "feat!: rename /api/sessions to /api/agents"

# Style 2: BREAKING CHANGE footer (anywhere in the body)
git commit -m "$(cat <<'MSG'
feat: rename /api/sessions to /api/agents

BREAKING CHANGE: clients calling /api/sessions must update to /api/agents.
MSG
)"
```

## Release flow

1. Land commits on `main` using Conventional Commit format.
2. The `release-please` workflow keeps an open PR titled something like `chore(main): release 3.1.0`. It updates as you commit.
3. Merge the release PR → release-please bumps `package.json`, finalises `CHANGELOG.md`, and creates a `v*` tag.
4. The `v*` tag triggers `release-linux.yml`, which builds `.deb` + AppImage on Ubuntu x64 + arm64 and attaches them to the GitHub Release.

You do **not** run `npm version` or push tags by hand. If you ever need to override the next version, see [release-please manifest releases](https://github.com/googleapis/release-please/blob/main/docs/manifest-releaser.md).

## Pre-1.0 (`0.x`) policy

This project is currently at **`0.x`**. Per [semver §4](https://semver.org/spec/v2.0.0.html#spec-item-4), anything MAY change in a `0.x` release. We narrow that to the following rule so users still get useful change signals:

- Breaking changes (anything classified MAJOR in [the table above](#what-counts-as-major-vs-minor-vs-patch-here)) bump the **MINOR**: `0.1.0` → `0.2.0`. They do NOT jump to `1.0.0`.
- New features bump the **MINOR** as well: `0.1.0` → `0.2.0`.
- Bug fixes bump the **PATCH**: `0.1.0` → `0.1.1`.

Implementation: `release-please-config.json` sets `bump-minor-pre-major: true` so that `feat!:` / `BREAKING CHANGE:` footers stay inside `0.x` instead of graduating the project. `1.0.0` is reserved for an explicit "we commit to this API now" release. Until then, expect minor versions to break things — pin in production.

Once we ship `1.0.0`, this section will be replaced with the standard rule: MAJOR = breaking, MINOR = additive, PATCH = fixes, no exceptions.
