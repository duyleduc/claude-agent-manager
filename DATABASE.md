# 💾 Database Guide

Complete documentation about the SQLite database and advanced features.

---

## Overview

The system uses **SQLite** (better-sqlite3) for persistent storage:
- ✅ No external dependencies (no MongoDB, PostgreSQL, etc.)
- ✅ File-based (just one `.db` file)
- ✅ Zero configuration
- ✅ Perfect for local development
- ✅ Queryable with SQL

---

## Database File

```
claude-sessions.db
```

Location: Project root directory

Size: ~1KB per message (very lightweight)

---

## Schema

### sessions Table

Stores metadata about each Claude agent session.

```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,                    -- Unique session ID (e.g., "a1b2c3d4")
  name TEXT NOT NULL,                     -- Agent name (e.g., "backend")
  folder TEXT NOT NULL,                   -- Working directory path
  pid INTEGER,                            -- Process ID of Claude process
  status TEXT DEFAULT 'ready',            -- Current status
  tokens INTEGER DEFAULT 0,               -- Total tokens used
  message_count INTEGER DEFAULT 0,        -- Total messages exchanged
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,  -- When created
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,  -- Last update time
  last_output TEXT,                       -- Preview of last output
  is_active BOOLEAN DEFAULT 1             -- 1 = active, 0 = deleted
);
```

### messages Table

Stores all conversation messages.

```sql
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,   -- Auto-increment ID
  session_id TEXT NOT NULL,               -- Foreign key to sessions
  type TEXT NOT NULL,                     -- "user" or "assistant"
  content TEXT NOT NULL,                  -- Full message text
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,  -- When sent
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);
```

### Indexes

```sql
CREATE INDEX idx_session_messages ON messages(session_id, timestamp);
CREATE INDEX idx_session_updated ON sessions(updated_at DESC);
```

Fast lookups by session and recent activity.

---

## Querying the Database

### Prerequisites

```bash
# Install SQLite CLI (if not already installed)
brew install sqlite3  # macOS
apt install sqlite3   # Linux
choco install sqlite  # Windows
```

### Common Queries

**1. List All Sessions**

```sql
SELECT name, folder, status, tokens, message_count, created_at 
FROM sessions 
WHERE is_active = 1
ORDER BY created_at DESC;
```

**2. Get All Messages for a Session**

```sql
SELECT type, content, timestamp 
FROM messages 
WHERE session_id = 'abc123'
ORDER BY timestamp ASC;
```

(Replace 'abc123' with actual session ID)

**3. Count Messages per Session**

```sql
SELECT 
  s.name,
  COUNT(m.id) as message_count,
  s.tokens as total_tokens
FROM sessions s
LEFT JOIN messages m ON s.id = m.session_id
WHERE s.is_active = 1
GROUP BY s.id
ORDER BY message_count DESC;
```

**4. Find Session by Name**

```sql
SELECT id, name, folder, status, created_at 
FROM sessions 
WHERE name = 'backend';
```

**5. Get Messages from Last 24 Hours**

```sql
SELECT s.name, COUNT(m.id) as messages_24h
FROM sessions s
LEFT JOIN messages m ON s.id = m.session_id
WHERE datetime(m.timestamp) > datetime('now', '-1 day')
GROUP BY s.id;
```

**6. Export All Messages from Session as JSON**

```bash
sqlite3 claude-sessions.db ".mode json" \
  "SELECT * FROM messages WHERE session_id='abc123'" \
  > export.json
```

---

## Accessing from Command Line

```bash
# Open interactive SQLite shell
sqlite3 claude-sessions.db

# Basic commands:
sqlite> .tables                    # Show all tables
sqlite> .schema sessions           # Show sessions table structure
sqlite> SELECT * FROM sessions;    # View all sessions
sqlite> .mode json                 # Switch to JSON output
sqlite> SELECT * FROM messages;    # View all messages
sqlite> .quit                      # Exit
```

---

## Backup & Restore

### Backup

```bash
# Copy database file
cp claude-sessions.db claude-sessions.backup.db

# Or use SQLite's backup command
sqlite3 claude-sessions.db ".backup claude-sessions.backup.db"
```

### Restore

```bash
# Copy backup back
cp claude-sessions.backup.db claude-sessions.db

# Or restore from backup
sqlite3 claude-sessions.db ".restore claude-sessions.backup.db"
```

---

## Reset Database

```bash
# Option 1: Using npm script
npm run reset-db

# Option 2: Manual delete
rm claude-sessions.db

# Option 3: Truncate tables (keep database)
sqlite3 claude-sessions.db "DELETE FROM messages; DELETE FROM sessions;"
```

⚠️ **Warning**: This deletes all data! Backup first if needed.

---

## Using Database GUI Tools

### Option 1: DB Browser for SQLite

Download from: https://sqlitebrowser.org/

```bash
# Open database in GUI
open -a "DB Browser for SQLite" claude-sessions.db
```

Benefits:
- Visual table browser
- Query builder
- Data editing
- Export tools

### Option 2: VS Code Extension

Install "SQLite" extension in VS Code, then:
```bash
Right-click claude-sessions.db → Open Database
```

### Option 3: JetBrains IDEs

Built-in Database tools:
- Click "Database" tab
- "+" → "SQLite"
- Select `claude-sessions.db`

---

## Monitoring Database Size

```bash
# Check file size
ls -lh claude-sessions.db

# Example output:
# -rw-r--r--  1 you  staff  2.5M Nov 15 10:30 claude-sessions.db
```

Estimate:
- Fresh database: ~50KB
- With 1000 messages: ~1-2MB
- With 10000 messages: ~10-20MB

---

## Database Optimization

### Vacuum

Reclaim space from deleted records:

```bash
sqlite3 claude-sessions.db "VACUUM;"
```

Or from command line:

```bash
npm start  # Server will maintain database automatically
```

### Check Integrity

```bash
sqlite3 claude-sessions.db "PRAGMA integrity_check;"
```

Should return: `ok`

---

## Export Data

### Export as CSV

```bash
sqlite3 claude-sessions.db ".mode csv" \
  ".output messages.csv" \
  "SELECT * FROM messages;" \
  ".output stdout"
```

### Export as JSON

```bash
sqlite3 claude-sessions.db ".mode json" \
  "SELECT * FROM messages" > messages.json
```

### Export as SQL Dump

```bash
sqlite3 claude-sessions.db ".dump" > backup.sql
```

---

## Import Data

### From SQL Dump

```bash
sqlite3 claude-sessions.db < backup.sql
```

### From CSV

```bash
sqlite3 claude-sessions.db ".mode csv" \
  ".import messages.csv messages"
```

---

## Advanced Queries

### Find Longest Conversations

```sql
SELECT 
  s.name,
  COUNT(m.id) as messages,
  s.tokens as tokens_used
FROM sessions s
LEFT JOIN messages m ON s.id = m.session_id
GROUP BY s.id
ORDER BY messages DESC
LIMIT 10;
```

### Find Most Token-Heavy Sessions

```sql
SELECT name, tokens, message_count, folder
FROM sessions
WHERE is_active = 1
ORDER BY tokens DESC
LIMIT 5;
```

### Timeline of Activity

```sql
SELECT 
  DATE(timestamp) as date,
  COUNT(*) as messages,
  COUNT(DISTINCT session_id) as sessions
FROM messages
GROUP BY DATE(timestamp)
ORDER BY date DESC;
```

### User Prompts vs Claude Responses

```sql
SELECT 
  type,
  COUNT(*) as count,
  SUM(LENGTH(content)) / 1024.0 as size_kb
FROM messages
GROUP BY type;
```

---

## Performance Tips

1. **Indexes**: Database uses indexes on (session_id, timestamp) for speed
2. **Queries**: Use `WHERE` clause to limit results
3. **Batch Operations**: Server uses transactions for safety
4. **WAL Mode**: Enabled by default (better concurrency)

---

## Data Retention

The database stores:
- ✅ All prompts and responses
- ✅ Error messages
- ✅ Timestamps
- ✅ Process IDs
- ✅ Token counts

Forever, until you:
1. Manually delete a session (sets `is_active = 0`)
2. Run `npm run reset-db`
3. Delete the `claude-sessions.db` file

---

## Privacy

- 📁 File is stored locally (no cloud)
- 🔒 No encryption needed (on local machine)
- 🚫 No automatic backups to external services
- 👤 You own all data

---

## Troubleshooting

**"Database is locked"**
```bash
# Another process has it open
# Kill the node process
pkill -f "node server.js"
# Wait 5 seconds
# Start again
npm start
```

**"Database corrupted"**
```bash
# Restore from backup
cp claude-sessions.backup.db claude-sessions.db

# Or reset and recreate
rm claude-sessions.db
npm start  # Creates fresh database
```

**"Disk full"**
```bash
# Export and archive old data
sqlite3 claude-sessions.db ".dump" > archive-$(date +%Y%m%d).sql
# Then reset
npm run reset-db
```

---

## Next Steps

1. Explore your database with `sqlite3` CLI
2. Write custom queries for your use case
3. Export data for analysis
4. Backup regularly

---

Enjoy your persistent Claude agent system! 🎉
