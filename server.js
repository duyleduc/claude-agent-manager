#!/usr/bin/env node

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const pty = require('node-pty');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const os = require('os');
const Database = require('better-sqlite3');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Initialize Database. Path is configurable so Electron can store the DB
// under app.getPath('userData') instead of the current working directory.
const DB_PATH = process.env.DB_PATH || './claude-sessions.db';
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    folder TEXT NOT NULL,
    pid INTEGER,
    status TEXT DEFAULT 'ready',
    tokens INTEGER DEFAULT 0,
    message_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_output TEXT,
    is_active BOOLEAN DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    type TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_session_messages ON messages(session_id, timestamp);
  CREATE INDEX IF NOT EXISTS idx_session_updated ON sessions(updated_at DESC);
`);

// Terminal defaults and the maximum amount of raw output we keep in memory
// per session so a (re)attaching browser can repaint the current screen.
const DEFAULT_COLS = 120;
const DEFAULT_ROWS = 30;
const OUTPUT_BUFFER_LIMIT = 200_000; // chars

// Session management
const sessions = new Map();

class ClaudeSession {
  constructor(id, name, folder, pid = null) {
    this.id = id;
    this.name = name;
    this.folder = this.resolvePath(folder);
    this.pty = null;
    this.pid = pid;
    this.isActive = false;
    this.outputBuffer = '';
    this.tokens = 0;
    this.messageCount = 0;
    this.status = 'ready';
    this.cols = DEFAULT_COLS;
    this.rows = DEFAULT_ROWS;
    this.dbDirty = false;
    this.lastActivity = new Date();
    this.createdAt = new Date();
  }

  resolvePath(folder) {
    if (folder.startsWith('~')) {
      return path.join(os.homedir(), folder.slice(1));
    }
    if (!path.isAbsolute(folder)) {
      return path.resolve(process.cwd(), folder);
    }
    return folder;
  }

  start() {
    return new Promise((resolve, reject) => {
      try {
        if (!fs.existsSync(this.folder)) {
          throw new Error(`Folder not found: ${this.folder}`);
        }

        console.log(`Starting session "${this.name}" in ${this.folder}`);

        // Run claude inside a real pseudo-terminal so its interactive TUI
        // renders. Plain pipes do not give claude a TTY and it stays blank.
        this.pty = pty.spawn('claude', [], {
          name: 'xterm-color',
          cols: this.cols,
          rows: this.rows,
          cwd: this.folder,
          env: { ...process.env }
        });

        this.pid = this.pty.pid;
        this.isActive = true;
        this.status = 'running';
        this.saveToDb();

        this.pty.onData((data) => {
          this.appendOutput(data);
          this.tokens += Math.ceil(data.length / 4);
          this.lastActivity = new Date();
          this.broadcastOutput(data);
          this.markDbDirty();
        });

        this.pty.onExit(({ exitCode }) => {
          this.isActive = false;
          this.status = 'closed';
          this.saveToDb();
          this.notifyClients('closed', `Process exited with code ${exitCode}`);
        });

        this.notifyClients('started');
        resolve();
      } catch (error) {
        this.isActive = false;
        this.status = 'error';
        reject(error);
      }
    });
  }

  appendOutput(data) {
    this.outputBuffer += data;
    if (this.outputBuffer.length > OUTPUT_BUFFER_LIMIT) {
      this.outputBuffer = this.outputBuffer.slice(-OUTPUT_BUFFER_LIMIT);
    }
  }

  // Raw keystrokes streamed from the browser terminal.
  write(data) {
    if (this.isActive && this.pty) {
      this.pty.write(data);
      this.lastActivity = new Date();
    }
  }

  // Convenience path for the "Send" textarea and broadcast: types a whole
  // prompt and submits it. Also logged to the messages table for history.
  sendCommand(prompt) {
    if (!this.isActive || !this.pty) {
      throw new Error('Session not active');
    }

    this.messageCount++;
    this.lastActivity = new Date();

    try {
      const stmt = db.prepare('INSERT INTO messages (session_id, type, content) VALUES (?, ?, ?)');
      stmt.run(this.id, 'user', prompt);
    } catch (e) {
      console.error('Failed to save message:', e.message);
    }

    this.pty.write(prompt + '\r');
    this.markDbDirty();
  }

  resize(cols, rows) {
    if (!cols || !rows) return;
    this.cols = cols;
    this.rows = rows;
    if (this.isActive && this.pty) {
      try {
        this.pty.resize(cols, rows);
      } catch (e) {
        // pty may have exited between checks; ignore.
      }
    }
  }

  saveToDb() {
    try {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO sessions
        (id, name, folder, pid, status, tokens, message_count, updated_at, last_output, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?)
      `);
      stmt.run(
        this.id,
        this.name,
        this.folder,
        this.pid || null,
        this.status,
        this.tokens,
        this.messageCount,
        this.outputBuffer.slice(-200) || null,
        this.isActive ? 1 : 0
      );
    } catch (e) {
      console.error('Database error:', e.message);
    }
    this.dbDirty = false;
  }

  // PTY output arrives in many small chunks. Flag the row dirty and let a
  // throttled flush persist it, instead of hammering SQLite per keystroke.
  markDbDirty() {
    this.dbDirty = true;
  }

  updateDb() {
    try {
      const stmt = db.prepare(`
        UPDATE sessions
        SET status = ?, tokens = ?, message_count = ?, updated_at = CURRENT_TIMESTAMP, last_output = ?, is_active = ?
        WHERE id = ?
      `);
      stmt.run(
        this.status,
        this.tokens,
        this.messageCount,
        this.outputBuffer.slice(-200) || null,
        this.isActive ? 1 : 0,
        this.id
      );
    } catch (e) {
      console.error('Database error:', e.message);
    }
    this.dbDirty = false;
  }

  stop() {
    if (this.pty) {
      try {
        this.pty.kill();
      } catch (e) {
        // already gone
      }
    }
    this.isActive = false;
    this.status = 'stopped';
    this.saveToDb();
    this.notifyClients('stopped');
  }

  getStats() {
    return {
      id: this.id,
      name: this.name,
      folder: this.folder,
      pid: this.pid,
      isActive: this.isActive,
      disconnected: !this.isActive,
      status: this.status,
      tokens: this.tokens,
      messageCount: this.messageCount,
      lastActivity: this.lastActivity,
      createdAt: this.createdAt,
      outputPreview: this.outputBuffer.slice(-200)
    };
  }

  // Lean, high-frequency message: raw terminal bytes only. The browser
  // writes these straight into xterm.js for the matching session.
  broadcastOutput(data) {
    const payload = JSON.stringify({ type: 'output', sessionId: this.id, data });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  }

  // Low-frequency lifecycle event carrying refreshed stats.
  notifyClients(type, data = null) {
    const payload = JSON.stringify({
      sessionId: this.id,
      type,
      data,
      timestamp: new Date(),
      stats: this.getStats()
    });

    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  }
}

// Flush dirty session rows on a timer rather than on every PTY chunk.
setInterval(() => {
  sessions.forEach((session) => {
    if (session.dbDirty) {
      session.updateDb();
    }
  });
}, 2000);

// API Routes

app.get('/api/sessions', (req, res) => {
  try {
    const dbSessions = db.prepare(`
      SELECT * FROM sessions WHERE is_active = 1
      ORDER BY updated_at DESC
    `).all();

    const result = dbSessions.map(row => {
      const session = sessions.get(row.id);
      if (session) {
        return session.getStats();
      }
      return {
        id: row.id,
        name: row.name,
        folder: row.folder,
        pid: row.pid,
        status: row.status,
        tokens: row.tokens,
        messageCount: row.message_count,
        createdAt: new Date(row.created_at),
        lastActivity: new Date(row.updated_at),
        isActive: false,
        disconnected: true
      };
    });

    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/sessions/:id/messages', (req, res) => {
  try {
    const messages = db.prepare(`
      SELECT * FROM messages
      WHERE session_id = ?
      ORDER BY timestamp ASC
    `).all(req.params.id);

    res.json(messages);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/sessions', (req, res) => {
  const { name, folder } = req.body;

  if (!name || !folder) {
    return res.status(400).json({ error: 'Name and folder required' });
  }

  const resolvedPath = folder.startsWith('~')
    ? path.join(os.homedir(), folder.slice(1))
    : path.isAbsolute(folder)
    ? folder
    : path.resolve(process.cwd(), folder);

  if (!fs.existsSync(resolvedPath)) {
    return res.status(400).json({ error: `Folder not found: ${resolvedPath}` });
  }

  const id = uuidv4().slice(0, 8);
  const session = new ClaudeSession(id, name, folder);

  sessions.set(id, session);

  session.start()
    .then(() => {
      res.json({ id, ...session.getStats() });
      console.log(`✅ Session started: ${name} (${id}, PID: ${session.pid})`);
    })
    .catch(err => {
      sessions.delete(id);
      res.status(500).json({ error: err.message });
    });
});

app.post('/api/sessions/:id/reconnect', (req, res) => {
  const session = sessions.get(req.params.id);

  if (session && session.isActive) {
    return res.json({ success: true, message: 'Session already active' });
  }

  try {
    const dbSession = db.prepare('SELECT * FROM sessions WHERE id = ?').get(req.params.id);

    if (!dbSession) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const newSession = new ClaudeSession(
      dbSession.id,
      dbSession.name,
      dbSession.folder,
      null
    );

    newSession.tokens = dbSession.tokens;
    newSession.messageCount = dbSession.message_count;
    newSession.createdAt = new Date(dbSession.created_at);

    sessions.set(req.params.id, newSession);

    newSession.start()
      .then(() => {
        res.json({ id: req.params.id, ...newSession.getStats() });
        console.log(`✅ Session reconnected: ${dbSession.name} (${req.params.id})`);
      })
      .catch(err => {
        sessions.delete(req.params.id);
        res.status(500).json({ error: err.message });
      });

  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/sessions/:id/command', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    return res.status(404).json({ error: 'Session not found or not active' });
  }

  const { prompt } = req.body;
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt required' });
  }

  try {
    session.sendCommand(prompt);
    res.json({ success: true, stats: session.getStats() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/sessions/:id', (req, res) => {
  const session = sessions.get(req.params.id);
  if (session) {
    session.stop();
    sessions.delete(req.params.id);
  }

  try {
    const stmt = db.prepare('UPDATE sessions SET is_active = 0 WHERE id = ?');
    stmt.run(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/broadcast', (req, res) => {
  const { command } = req.body;

  if (!command) {
    return res.status(400).json({ error: 'Command required' });
  }

  const results = [];
  sessions.forEach((session, id) => {
    if (session.isActive) {
      try {
        session.sendCommand(command);
        results.push({ sessionId: id, name: session.name, success: true });
      } catch (err) {
        results.push({ sessionId: id, name: session.name, success: false, error: err.message });
      }
    }
  });

  console.log(`📢 Broadcast sent to ${results.filter(r => r.success).length} sessions`);
  res.json({ results });
});

app.get('/api/stats', (req, res) => {
  try {
    const totalSessions = db.prepare('SELECT COUNT(*) as count FROM sessions WHERE is_active = 1').get().count;
    const totalTokens = db.prepare('SELECT SUM(tokens) as sum FROM sessions WHERE is_active = 1').get().sum || 0;
    const totalMessages = db.prepare('SELECT COUNT(*) as count FROM messages').get().count;
    const activeSessions = Array.from(sessions.values()).filter(s => s.isActive).length;

    res.json({
      totalSessions,
      activeSessions,
      totalTokens,
      totalMessages,
      disconnectedSessions: totalSessions - activeSessions
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

wss.on('connection', (ws) => {
  const allSessions = Array.from(sessions.values()).map(s => s.getStats());
  ws.send(JSON.stringify({
    type: 'initial',
    sessions: allSessions
  }));

  console.log(`📡 WebSocket client connected (${wss.clients.size} total)`);

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (e) {
      return;
    }

    const session = msg && msg.sessionId ? sessions.get(msg.sessionId) : null;
    if (!session) return;

    switch (msg.type) {
      case 'attach':
        // Replay the current screen buffer to this client only.
        ws.send(JSON.stringify({ type: 'output', sessionId: session.id, data: session.outputBuffer }));
        break;
      case 'input':
        if (typeof msg.data === 'string') session.write(msg.data);
        break;
      case 'resize':
        session.resize(msg.cols, msg.rows);
        break;
    }
  });
});

app.use(express.static('public'));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function loadExistingSessions() {
  try {
    const dbSessions = db.prepare(`
      SELECT * FROM sessions WHERE is_active = 1
      ORDER BY created_at DESC
      LIMIT 10
    `).all();

    let loaded = 0;
    dbSessions.forEach(row => {
      const session = new ClaudeSession(
        row.id,
        row.name,
        row.folder,
        row.pid
      );
      session.tokens = row.tokens;
      session.messageCount = row.message_count;
      session.createdAt = new Date(row.created_at);
      session.status = row.status;

      sessions.set(row.id, session);
      loaded++;
    });

    if (loaded > 0) {
      console.log(`📚 Loaded ${loaded} sessions from database`);
    }
  } catch (e) {
    console.error('Failed to load sessions:', e.message);
  }
}

// Exposed for Electron (or other embedders) so the server can be started on
// an OS-assigned port and stopped cleanly on app quit. When this file is run
// directly (`node server.js`) we also auto-start and bind SIGINT below.
function startServer({ port = PORT } = {}) {
  return new Promise((resolve) => {
    server.listen(port, () => {
      loadExistingSessions();
      const actualPort = server.address().port;
      console.log(`\n🚀 Claude Agent Manager Running`);
      console.log(`📊 Dashboard: http://localhost:${actualPort}`);
      console.log(`💾 Database: ${DB_PATH}`);
      console.log(`\n📝 Sessions are persisted in SQLite database`);
      console.log(`   If connection is lost, you can reconnect to existing sessions\n`);
      resolve(actualPort);
    });
  });
}

function shutdown() {
  return new Promise((resolve) => {
    console.log('\n⏹️  Shutting down...');
    sessions.forEach((s) => s.stop());
    server.close(() => {
      try { db.close(); } catch (e) { /* already closed */ }
      console.log('✅ Closed gracefully');
      resolve();
    });
  });
}

if (require.main === module) {
  startServer();
  process.on('SIGINT', async () => {
    await shutdown();
    process.exit(0);
  });
}

module.exports = { startServer, shutdown };
