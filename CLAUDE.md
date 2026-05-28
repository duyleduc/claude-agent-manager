# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A local desktop app ("Claude Agent Manager") that spawns and supervises multiple `claude` CLI processes in parallel, each running in a different project folder. Ships as an **Electron** app: the Electron main process boots the existing Express + WebSocket server on an OS-assigned port and opens a `BrowserWindow` against it. The renderer is plain HTML + xterm.js. State (sessions + prompt history) is persisted in a local SQLite file under the OS userData dir, so sessions survive app restarts and can be reconnected after disconnects. Everything runs locally — no cloud, no telemetry.

There is also a legacy **web mode** (`npm run start:web` → open browser at `localhost:3000`). It's the same code path minus the Electron shell; useful for scripted/headless smoke tests.

## Commands

```bash
npm install               # installs deps + auto-runs electron-rebuild via postinstall
npm start                 # launch the desktop app (electron .)
npm run start:web         # legacy: run as a localhost web server (no Electron)
npm run electron:rebuild  # manually rebuild native modules for Electron's ABI
npm run reset-db          # delete the dev DB (./claude-sessions.db, web mode only)

# Per-platform local packaging — only works for the host OS.
npm run package:linux     # Linux: .deb + AppImage (run on Linux)
npm run package:deb       # Linux: .deb only
npm run package:appimage  # Linux: AppImage only
npm run package:mac       # macOS: .dmg + .zip (run on macOS)
npm run package:win       # Windows: NSIS installer + portable .exe (run on Windows)
```

**Packaging is platform-coupled.** Native modules (`better-sqlite3`, `node-pty`) compile against the host OS — you cannot build a working `.deb` on macOS, a `.dmg` on Linux, etc. The reliable path is **`.github/workflows/release.yml`**, which builds every artifact on its native runner. The workflow is **manual only** (`workflow_dispatch`) and **refuses any branch other than `main`**; trigger it from the Actions tab with a tag name and it produces a GitHub Release with .deb + AppImage (Linux x64+arm64), .dmg + .zip (macOS x64+arm64), and NSIS + portable .exe (Windows x64) attached.

There are no tests, linter, or JS build step. Electron is the only "build" and it's just launching the binary.

Inspect persisted state directly:
```bash
# Desktop app: DB lives in the OS userData dir.
sqlite3 "$HOME/Library/Application Support/claude-agent-manager/claude-sessions.db" \
  "SELECT name, status, tokens FROM sessions WHERE is_active = 1"

# Web mode: DB is ./claude-sessions.db in the cwd.
```

## Architecture

Four files carry essentially the whole app:
- `electron/main.js` (~80 lines) — Electron entry. Sets `DB_PATH` to userData before requiring the server, opens the BrowserWindow, owns `before-quit` cleanup, exposes the native folder picker via IPC.
- `electron/preload.js` (~10 lines) — `contextBridge` exposes `window.electron.pickFolder()` to the renderer.
- `server.js` (~570 lines) — Express + WebSocket + PTY supervisor + SQLite. Exports `startServer({ port })` and `shutdown()`.
- `public/index.html` (~870 lines) — the entire renderer; xterm.js + addon-fit loaded from CDN, no build step.

**Three coordinated layers, all in `server.js`:**

1. **In-memory session registry** — `sessions` Map<id, ClaudeSession>. A `ClaudeSession` wraps a **node-pty** pseudo-terminal (`pty.spawn('claude', [], { name: 'xterm-color', cols, rows, cwd })`). `claude` is an interactive TUI and renders nothing over plain pipes — it needs a real PTY. Raw terminal bytes stream both ways: PTY output → renderer, renderer keystrokes → PTY. Each session keeps an `outputBuffer` (ring buffer capped at `OUTPUT_BUFFER_LIMIT`) so a (re)attaching client can repaint the current screen. Status is just `running`/`closed`/`stopped` — there is no stdout string-matching (raw output is full of ANSI escapes, so heuristics are meaningless).

2. **SQLite persistence** (`better-sqlite3`, WAL mode) — DB path is read from `DB_PATH` env var (set by Electron main to userData; falls back to `./claude-sessions.db` for web mode). Two tables: `sessions` (one row per agent, `is_active` flag for soft-delete) and `messages` (append-only log, FK with cascade). On startup `loadExistingSessions()` rehydrates up to 10 active sessions from the DB as **metadata-only** objects — the child process is NOT respawned until the user explicitly reconnects.

3. **Bidirectional WebSocket** (`ws`) — two message shapes flow server→client: lean high-frequency `{type:'output', sessionId, data}` (raw PTY bytes, via `broadcastOutput`, no stats) and low-frequency lifecycle events with `stats` (via `notifyClients`). Client→server messages: `{type:'attach'}` (replays the session's `outputBuffer` to that client only), `{type:'input', data}` (raw keystrokes → PTY), `{type:'resize', cols, rows}`. Broadcasts go to ALL clients; the renderer writes output to xterm.js only when `sessionId === currentId`.

**Key data-flow asymmetry to understand before editing:**
- A row in the `sessions` table being `is_active = 1` does NOT mean a live child process exists. After app restart, rows are loaded but PTYs are dead until `POST /api/sessions/:id/reconnect` spawns a fresh `claude` process. `getStats()` reports `disconnected: !isActive` so the renderer can show the Reconnect button.
- "Reconnect" does not resume the old child process (the PID is gone) — it starts a NEW `claude` PTY in the same folder and re-attaches the persisted token/message counts and prompt log. The TUI scrollback from the old session is gone (it lived in memory only).

**HTTP API** (all under `/api`): `GET sessions`, `GET sessions/:id/messages`, `POST sessions` (create+spawn), `POST sessions/:id/reconnect`, `POST sessions/:id/command`, `DELETE sessions/:id` (kills PTY + soft-deletes row), `POST broadcast`, `GET stats`.

## Conventions specific to this codebase

- **Session IDs** are the first 8 chars of a uuid v4.
- **Folder paths** accept `~` (expanded to homedir), absolute, or relative (resolved against `process.cwd()`); resolution logic is duplicated in both `ClaudeSession.resolvePath` and the `POST /api/sessions` handler — keep them in sync if changing path rules. In Electron, prefer the native picker via `window.electron.pickFolder()` to avoid relative-path ambiguity.
- **Token counts are rough estimates**, not real usage: `Math.ceil(data.length / 4)` per PTY output chunk. Do not treat them as billing-accurate.
- `last_output` stores only the last 200 chars of `outputBuffer` (preview). The full `outputBuffer` lives only in memory and is lost on app quit; only prompts sent via the textarea/broadcast are durably logged in `messages` (raw terminal keystrokes are not).
- **DB writes are throttled**: PTY chunks set `dbDirty`; a 2s interval flushes dirty rows. Don't add per-chunk `updateDb()` calls — that's what the flag avoids.
- Graceful shutdown: in Electron, `app.on('before-quit')` calls `shutdown()` which kills every PTY and closes the DB. In web mode, SIGINT does the same. Don't add competing exit hooks.

## Constraints when modifying

- `claude` CLI must be on PATH (`npm install -g @anthropic-ai/claude-code`); node-pty spawns it by name (no shell).
- **Native modules (better-sqlite3, node-pty) are built for ONE ABI at a time.** `postinstall` runs `electron-rebuild` so they target Electron. Consequence: after a fresh `npm install`, `npm run start:web` (system Node) will fail with `NODE_MODULE_VERSION` mismatch — run `npm rebuild` to restore Node ABI, or `npm run electron:rebuild` to swap back. Don't try to keep both modes simultaneously.
- **node-pty's `spawn-helper` must be executable**, or `pty.spawn` fails with `posix_spawnp failed`. `scripts/fix-pty-perms.js` restores the exec bit; it runs in `postinstall` and after every `electron-rebuild`. If you ever see `posix_spawnp failed`, run `npm run electron:rebuild`.
- **better-sqlite3 vs. Electron version coupling:** newer Electron majors ship newer V8, and better-sqlite3 source breaks against V8 API changes (`v8::External::New` argument count, `SetNativeDataProperty` ambiguity). Don't bump Electron past 35.x until better-sqlite3 confirms support — last known-good pairing is Electron 35.x + better-sqlite3 12.10.
- The renderer is **sandboxed** (`contextIsolation: true`, `nodeIntegration: false`). It cannot reach Node APIs directly. To expose more native capability, add an `ipcMain.handle('x')` in `electron/main.js` and a matching `contextBridge.exposeInMainWorld` line in `electron/preload.js`.
- Frontend and backend share no module system; renderer talks to backend only via HTTP and WebSocket. **xterm.js + addon-fit load from a CDN** — this means an Electron build is not offline-capable unless you self-host them. When adding a backend WS message type, update both the server `wss.on('message')` switch and `handleMessage`/senders in `public/index.html`.

## Versioning & releases

- **Semver** — [VERSIONING.md](./VERSIONING.md) defines what counts as MAJOR/MINOR/PATCH for this project (DB schema, /api routes, WebSocket message types, preload IPC, appId, packaging targets all factor in).
- **History** — every release is in [CHANGELOG.md](./CHANGELOG.md), Keep-a-Changelog format.
- **Commit messages must follow Conventional Commits** (`feat:`, `fix:`, `feat!:`, etc.). The `.github/workflows/release-please.yml` workflow consumes them to maintain an open release PR; merging that PR bumps `package.json`, finalises the changelog, and tags `v*`. That tag triggers `release-linux.yml` to build the .deb/AppImage and attach them to the GitHub Release. Do not bump `version` in `package.json` by hand and do not push tags manually — release-please owns both.

## Packaging

- Config lives in the `"build"` block of `package.json` (electron-builder, single source of truth).
- `appId` is `io.github.ldduy1006.claude-agent-manager`. Change it if you fork; once shipped to users this id is sticky (used as the desktop entry on Linux, the bundle id on macOS, the GUID on Windows).
- **Branding icon:** drop a 512x512 PNG at `build/icon.png` to brand every platform's artifact. Without one, electron-builder falls back to Electron's default icon and emits a warning per platform.
- The `files` list in the build block is the allowlist — only `electron/`, `public/`, `scripts/`, `server.js`, and `package.json` ship to users (docs and dev tooling are excluded). When adding a new source dir, add it to that list or it will silently not ship.
- **Per-platform sections:**
  - `linux.target` — `.deb` + AppImage, x64 + arm64. `deb.depends` enumerates Debian runtime libs (don't remove without testing on a clean Ubuntu container).
  - `mac.target` — `.dmg` + `.zip`, x64 + arm64. `identity: null` disables code signing (no Apple Developer cert available); users get a Gatekeeper warning that's expected for unsigned apps.
  - `win.target` — NSIS installer + portable `.exe`, x64. `nsis.oneClick: false` gives users an install-location choice; `perMachine: false` makes it a per-user install (no admin required).
- **No code signing.** macOS apps trigger Gatekeeper; Windows apps trigger SmartScreen. To fix: add Apple Developer ID + notarisation creds (macOS) and a Windows code-signing cert (Authenticode). Both need org-level secrets in the release workflow; out of scope for now.
- Outputs go to `release/` (gitignored). Releases are produced **only** by the manual `release.yml` workflow — no auto-on-tag trigger.
