# 🤖 Claude Agent Manager Pro

**Manage multiple Claude CLI sessions in parallel with a beautiful dashboard, persistent database, and full conversation history.**

---

## ✨ Features

✅ **Multiple Claude Sessions** - Run Claude in different project folders simultaneously
✅ **Web Dashboard** - Beautiful UI to manage all agents from one place  
✅ **SQLite Database** - All sessions and conversations persisted locally
✅ **Conversation History** - Full timestamped message history per agent
✅ **Session Recovery** - Reconnect to disconnected sessions instantly
✅ **PID Tracking** - Monitor processes by their ID
✅ **Broadcast Commands** - Send same prompt to all agents at once
✅ **Token Tracking** - See usage per session and total
✅ **Zero Cloud** - Everything runs locally on your machine

---

## 🚀 Quick Start (3 minutes)

### 1. Prerequisites

```bash
# Make sure you have Node.js installed
node --version  # Should be 14+ 

# Make sure claude-cli is installed
claude --version
# If not:
npm install -g @anthropic-ai/claude-code
```

### 2. Clone/Download This Project

```bash
# Option A: If you have git
git clone <repo-url>
cd claude-agent-manager

# Option B: If you downloaded as ZIP
unzip claude-agent-manager.zip
cd claude-agent-manager
```

### 3. Install Dependencies

```bash
npm install
```

This installs:
- `express` - Web server
- `ws` - WebSocket for real-time updates
- `better-sqlite3` - Database
- `uuid` - Unique session IDs

### 4. Start the Server

```bash
npm start
```

You'll see:
```
🚀 Claude Agent Manager Running
📊 Dashboard: http://localhost:3000
💾 Database: ./claude-sessions.db
```

### 5. Open the Dashboard

Go to **http://localhost:3000** in your browser

That's it! 🎉

---

## 📖 How to Use

### Create an Agent

1. Click **"+ New Agent"** button
2. Enter agent name: `backend`
3. Enter folder path: `/Users/username/Documents/projects/myapp/backend`
4. Click **"Create Agent"**

✅ Claude process launches in that folder
✅ Session saved to database
✅ You can start sending prompts

### Send Prompts

1. Click an agent in the sidebar to select it
2. Type your prompt in the text area
3. Press `Ctrl+Enter` or click **"Send"**
4. See real-time Claude output

### View History

Right sidebar shows complete message history with timestamps:
- All prompts you sent
- All responses from Claude
- Error messages if any

### Handle Disconnections

If your internet drops:
1. Session persists in database
2. Shows **"⚠️ Disconnected"** badge
3. Click **"🔄 Reconnect"** button
4. Session resumes with full history

### Send to All Agents

Use the **"📢 Send to All Agents"** box:
1. Type command: `"Add TypeScript to all configs"`
2. Click **"Send"**
3. All active agents get the same prompt instantly

---

## 🏗️ Project Structure

```
claude-agent-manager/
├── server.js                 # Express server with SQLite
├── package.json              # Dependencies
├── public/
│   └── index.html           # Web dashboard
├── claude-sessions.db       # SQLite database (created on first run)
├── README.md                # This file
└── .gitignore              # Files to ignore
```

---

## 💾 Database Schema

### sessions table
```
id              TEXT PRIMARY KEY (e.g., "a1b2c3d4")
name            TEXT (agent name)
folder          TEXT (working directory)
pid             INTEGER (process ID)
status          TEXT (ready, processing, waiting, error, closed)
tokens          INTEGER (total tokens used)
message_count   INTEGER (total messages)
created_at      DATETIME (when session was created)
updated_at      DATETIME (last update)
last_output     TEXT (preview of last output)
is_active       BOOLEAN (1=active, 0=deleted)
```

### messages table
```
id              INTEGER PRIMARY KEY (auto-increment)
session_id      TEXT (foreign key to sessions)
type            TEXT (user or assistant)
content         TEXT (full message text)
timestamp       DATETIME (when message was sent)
```

---

## 🎯 Example Workflows

### Workflow 1: Build a Backend API

```
1. Create agent "backend"
   Folder: /Users/you/projects/app/backend

2. Send: "Create a POST /api/users endpoint"
   ✅ Claude generates endpoint code

3. Send: "Add database validation"
   ✅ Claude adds validation logic

4. See full history in sidebar
   All prompts and responses saved
```

### Workflow 2: Parallel Development

```
1. Create 3 agents:
   - backend   → /projects/app/backend
   - frontend  → /projects/app/frontend
   - research  → /projects/app/research

2. Send to backend:
   "Create authentication service"

3. Click to frontend, send:
   "Create login form component"

4. Click to research, send:
   "Document JWT best practices"

5. All 3 work in parallel!
   Each sees files in its own folder
   Full context preservation
```

### Workflow 3: Recover from Disconnect

```
1. Working on agent...
2. Internet drops 😞
3. Agent shows "⚠️ Disconnected"
4. Internet comes back ✓
5. Click "🔄 Reconnect"
6. Full history still there
7. Continue working!
```

---

## 🔍 Advanced Usage

### Query the Database

```bash
# View all sessions
sqlite3 claude-sessions.db "SELECT name, tokens, message_count FROM sessions"

# View messages for a session
sqlite3 claude-sessions.db "SELECT type, content FROM messages WHERE session_id='abc123'"

# Export messages as JSON
sqlite3 claude-sessions.db ".mode json" "SELECT * FROM messages WHERE session_id='abc123'" > export.json
```

### Reset Everything

```bash
npm run reset-db
# Deletes database, start fresh
```

### Use with Different Port

```bash
PORT=3001 npm start
# Runs on http://localhost:3001
```

### Stop the Server

```bash
Ctrl+C
# Gracefully shuts down, closes database
```

---

## 📊 Monitoring

### Dashboard Stats

Top-left shows:
- **Active**: Number of running Claude sessions
- **Tokens**: Total tokens used across all sessions

### Per-Session Stats

Each agent card shows:
- Name and folder
- Status badge (🟢 Active / ⚠️ Disconnected / 🔴 Error)
- Token count
- Message count

---

## 🐛 Troubleshooting

### "Claude not found"

```bash
npm install -g @anthropic-ai/claude-code
```

### "Port 3000 already in use"

```bash
# Use different port
PORT=3001 npm start
```

### "Folder not found" error

Make sure the path exists:
```bash
ls -la /Users/username/Documents/projects/myapp/backend
# Should show directory contents
```

### "Database is locked"

Server instance already running. Kill it:
```bash
pkill -f "node server.js"
# Then start again
npm start
```

### WebSocket connection error

Check if server is running:
```bash
curl http://localhost:3000
# Should return HTML
```

---

## 📈 Performance

- **Lightweight**: SQLite uses ~1KB per message
- **Fast**: Message saving < 10ms
- **Scalable**: Handles thousands of messages
- **Responsive**: Real-time updates via WebSocket

**Example**: 10 agents × 1000 messages each = ~10MB database

---

## 🔐 Security & Privacy

✅ **Local First** - Everything runs on your machine
✅ **No Cloud** - Database stays local
✅ **No Tracking** - No telemetry or analytics
✅ **Full Control** - You own your data

The database file is just a SQLite file:
```bash
ls -lh claude-sessions.db
# You can backup, copy, or share the file
```

---

## 🎓 Tips & Tricks

### Tip 1: Organize by Project Type

```
Agents for Project A:
- backend-a (folder: /projects/a/backend)
- frontend-a (folder: /projects/a/frontend)

Agents for Project B:
- backend-b (folder: /projects/b/backend)
- frontend-b (folder: /projects/b/frontend)
```

### Tip 2: Use Relative Paths

```
Instead of: /Users/you/projects/app/backend
Use: ~/projects/app/backend
Or: ./backend (if running from project root)
```

### Tip 3: Monitor Token Usage

Keep an eye on total tokens. Once you hit your API limit:
- Claude will refuse to respond
- Use dashboard stats to track usage

### Tip 4: Save Important Outputs

While messages are saved, export important work:
```bash
sqlite3 claude-sessions.db ".mode json" "SELECT * FROM messages WHERE session_id='xyz'" > backup.json
```

### Tip 5: Use Broadcast Wisely

Great for:
- ✅ Systematic changes ("Add TypeScript everywhere")
- ✅ Consistency ("Format all code files")

Not for:
- ❌ Specific logic ("Implement auth for backend only")
- ❌ Service-specific code

---

## 📝 Environment Variables

```bash
# Custom port
PORT=3001 npm start

# Development mode
NODE_ENV=development npm start

# Database location (default: ./claude-sessions.db)
DB_PATH=/custom/path/sessions.db npm start
```

---

## 🔄 Roadmap

Potential future features:
- [ ] Export conversation as markdown/PDF
- [ ] Session templates/presets
- [ ] Real-time collaboration (shared dashboard)
- [ ] Auto-save to GitHub
- [ ] Claude model selection per agent
- [ ] Message reactions/ratings
- [ ] Session tags and search

---

## 🤝 Contributing

Found a bug? Have an idea?

1. Check if issue exists
2. Open an issue with:
   - What happened
   - What you expected
   - Steps to reproduce
   - System info (OS, Node version)

---

## 📄 License

MIT - Free to use and modify

---

## 🚀 You're All Set!

You now have a professional multi-agent Claude management system running locally on your machine.

**Next steps:**
1. Create your first agent
2. Send some prompts
3. Watch the history grow
4. Try a disconnection and reconnect
5. Broadcast a command to all agents

**Enjoy the productivity boost!** ⚡

---

**Questions?** Check the docs or open an issue.

Happy coding! 🎉
