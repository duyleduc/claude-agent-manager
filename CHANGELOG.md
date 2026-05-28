# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
See [VERSIONING.md](./VERSIONING.md) for what counts as MAJOR / MINOR / PATCH in this project.

> **Pre-1.0 (`0.x`) status.** The public API and data layout may change in any
> `0.MINOR` bump. We pin breaking changes to `0.MINOR` rather than jumping to
> `1.0.0` until the project is considered stable. See [VERSIONING.md](./VERSIONING.md).

## [0.1.1](https://github.com/duyleduc/claude-agent-manager/compare/v0.1.0...v0.1.1) (2026-05-28)


### Documentation

* versionning ([cd76a3d](https://github.com/duyleduc/claude-agent-manager/commit/cd76a3d98f539ab13015d743a711ac8e78c5a6de))


### CI

* ci cd ([ac724e8](https://github.com/duyleduc/claude-agent-manager/commit/ac724e8058e2d5e8e4541320f9a2022943455a52))

## [Unreleased]

<!--
  release-please maintains this file automatically from Conventional Commit
  messages on the main branch. Don't hand-edit released entries; add new
  changes via commit messages (feat:, fix:, refactor!:, etc.).
-->

## [0.1.0] - 2026-05-28

### Added

First public release. Initial capability set:

- **Electron desktop app** — single window, native folder picker for the New Agent dialog, app-quit handler that cleanly stops every PTY and closes the SQLite DB.
- **Multiple parallel `claude` sessions**, each running in its own project folder under a real pseudo-terminal (`node-pty`) so the interactive TUI actually renders.
- **Live in-app terminal** powered by xterm.js + the fit addon. Keystrokes stream to the active session's PTY; output streams back over a bidirectional WebSocket.
- **Local SQLite persistence** (`better-sqlite3`, WAL mode) under the OS userData dir. Sessions and the prompt log survive app restarts; the Reconnect button respawns the claude PTY in the same folder and re-attaches stored counts.
- **Broadcast prompts** to every active session at once.
- **HTTP API** under `/api/*` (`sessions`, `sessions/:id/messages`, `command`, `broadcast`, `reconnect`, `stats`) for scripting.
- **Web mode fallback** (`npm run start:web`) for headless / scripted use, sharing the same backend code path as the desktop app.
- **Linux packaging** via `electron-builder`: `.deb` and `AppImage` targets for `x64` and `arm64` (`npm run package:deb`, `npm run package:appimage`).
- **CI release pipeline** — `.github/workflows/release-linux.yml` builds Linux artifacts on real Ubuntu runners and attaches them to a GitHub Release when a `v*` tag lands. `.github/workflows/release-please.yml` maintains an open Release PR driven by Conventional Commits.

[Unreleased]: https://github.com/ldduy1006/claude-agent-manager/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/ldduy1006/claude-agent-manager/releases/tag/v0.1.0
