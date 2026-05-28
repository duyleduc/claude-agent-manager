# ⚡ Quick Start Guide

Get up and running in 5 minutes!

---

## Step 1: Install

```bash
npm install
```

⏳ Takes ~2 minutes (installs dependencies)

---

## Step 2: Start

```bash
npm start
```

You'll see:
```
🚀 Claude Agent Manager Running
📊 Dashboard: http://localhost:3000
```

---

## Step 3: Open Dashboard

Go to **http://localhost:3000**

You should see:
- Left sidebar (agents list)
- Top stats (Active sessions, Tokens)
- Broadcast box
- Main terminal area

---

## Step 4: Create Your First Agent

Click **"+ New Agent"**

**Example 1: Backend**
- Name: `backend`
- Folder: `/Users/yourname/Documents/projects/myapp/backend`
- Click "Create"

**Example 2: Frontend**
- Name: `frontend`
- Folder: `/Users/yourname/Documents/projects/myapp/frontend`
- Click "Create"

✅ You now have 2 Claude agents!

---

## Step 5: Send a Prompt

Click the `backend` agent

Type:
```
Create a simple REST API endpoint that accepts a POST request with a name parameter and returns a greeting.
```

Press **Ctrl+Enter** or click **"Send"**

Watch Claude respond in real-time! 🚀

---

## Step 6: Try Another Agent

Click the `frontend` agent

Type:
```
Create a React component that displays a form to submit a name and shows the greeting response.
```

Send it! ⚡

---

## Step 7: Send to Both

In the **"📢 Send to All Agents"** box, type:
```
Add error handling and logging to your code
```

Click **"Send"**

Both agents get the same instruction instantly! 📢

---

## Step 8: Check History

Click an agent. The right sidebar shows all messages sent to that agent with timestamps.

Scroll through to see the entire conversation! 📜

---

## 🎉 You're Done!

You now have:
✅ 2 Claude agents running in parallel
✅ Full conversation history
✅ Real-time dashboard
✅ Database persistence
✅ Ability to reconnect if disconnected

---

## 💡 Next Steps

1. **Create more agents** for different parts of your project
2. **Explore the database**: `sqlite3 claude-sessions.db`
3. **Read README.md** for advanced features
4. **Experiment** with different prompts and workflows

---

## 🆘 Quick Troubleshooting

**"Claude not found"**
```bash
npm install -g @anthropic-ai/claude-code
```

**"Port 3000 in use"**
```bash
PORT=3001 npm start
```

**"Can't create agent - folder not found"**
- Make sure the folder path exists
- Try absolute paths like `/Users/you/...` first

---

## 📞 Need Help?

1. Check README.md for detailed docs
2. Look at the "DATABASE_GUIDE.md" for advanced usage
3. Open an issue or check troubleshooting section

---

**Happy coding!** 🚀
