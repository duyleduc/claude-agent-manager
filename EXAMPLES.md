# 📚 Examples & Workflows

Real-world examples of how to use Claude Agent Manager.

---

## Example 1: Building a Full Stack App

### Setup

Create 3 agents for your app:

```
backend
├── Name: backend
├── Folder: /Users/you/projects/myapp/backend
└── What it sees: API code, models, routes, middleware

frontend
├── Name: frontend
├── Folder: /Users/you/projects/myapp/frontend
└── What it sees: React components, styles, hooks

research
├── Name: research
├── Folder: /Users/you/projects/myapp/research
└── What it sees: Docs, requirements, design specs
```

### Workflow: Building User Authentication

#### Step 1: Research Phase

Click **research** agent

```
Research the current best practices for securing user authentication in 2026.
Consider JWT tokens, refresh tokens, password hashing, XSS protection, and CSRF tokens.
Provide a comprehensive security checklist.
```

Claude researches and documents best practices. Save to `research/auth-security.md`.

#### Step 2: Backend Implementation

Click **backend** agent

```
Based on modern auth best practices, create:

1. POST /api/auth/register endpoint
   - Accept email, password, name
   - Hash password with bcrypt
   - Create user record
   - Return JWT token

2. POST /api/auth/login endpoint
   - Accept email, password
   - Validate credentials
   - Return JWT token + refresh token

3. Middleware for protecting routes
   - Verify JWT token
   - Handle expired tokens
   - Return proper error responses

Include TypeScript types and comprehensive error handling.
```

Claude generates backend code. Copy to `backend/routes/auth.ts`.

#### Step 3: Frontend Implementation

Click **frontend** agent

```
Create a complete authentication UI with:

1. LoginForm component
   - Email and password inputs
   - Loading and error states
   - Form validation
   - Submit handler

2. RegisterForm component
   - Email, password, name inputs
   - Password strength indicator
   - Terms acceptance checkbox

3. AuthContext
   - Store user and tokens
   - Handle login/register
   - Auto-refresh on token expiry
   - Logout functionality

4. ProtectedRoute component
   - Check if user is authenticated
   - Redirect to login if not
   - Show loading while checking

Use React hooks and modern patterns.
```

Claude generates React code. Copy to `frontend/src/auth/`.

#### Step 4: Coordinate Everything

Use **Broadcast** to send to all:

```
📢 Add comprehensive error logging and monitoring to all your auth code.
Make sure to handle edge cases like network timeouts and invalid tokens.
```

All 3 agents add error handling and logging.

#### Step 5: Review & Save

- Backend agent: See full implementation history
- Frontend agent: See component development
- Research agent: See security references

Full conversation history preserved for future reference.

---

## Example 2: Microservices Architecture

### Setup

Create agents for each service:

```
Services:
├── auth-service (auth agent)
├── payment-service (payment agent)
├── user-service (user agent)
└── notification-service (notify agent)
```

### Workflow

#### 1. Design Phase

In **research** agent:
```
Design a microservices architecture for an e-commerce platform.
Define service boundaries, communication patterns, and data flow.
```

#### 2. Auth Service

In **auth** agent:
```
Implement JWT-based authentication service with:
- User registration and login
- Token generation and validation
- Refresh token rotation
```

#### 3. Payment Service

In **payment** agent:
```
Implement payment service with:
- Stripe integration
- Order creation
- Payment processing
- Webhook handling
```

#### 4. User Service

In **user** agent:
```
Implement user service with:
- User profile management
- Preferences storage
- Account settings
```

#### 5. Notification Service

In **notify** agent:
```
Implement notification service with:
- Email sending
- SMS alerts
- Push notifications
- Event-driven architecture
```

#### 6. Synchronize

Broadcast to all:
```
📢 Add comprehensive logging, error handling, and monitoring to all services.
Ensure all APIs return consistent error responses.
```

---

## Example 3: React to Node Monorepo

### Setup

```
agents:
├── web (React frontend)
├── api (Node.js backend)
├── shared (shared types)
└── tools (build tools)
```

### Single Task Across All

```
📢 Update all TypeScript to strict mode.
Add proper typing to all functions.
Update all tsconfig.json files.
```

All agents:
- **web**: Updates React components
- **api**: Updates Node routes and controllers
- **shared**: Updates types
- **tools**: Updates build config

Everything synced automatically!

---

## Example 4: Mobile App Development

### Setup

```
agents:
├── frontend (React Native)
├── backend (Node API)
├── ios-native (Swift for iOS features)
└── android-native (Kotlin for Android features)
```

### Workflow: Implementing Offline Support

#### Frontend Agent

```
Implement offline sync in React Native:
- Detect online/offline status
- Queue requests when offline
- Sync when connection restored
- Show offline indicator
```

#### Backend Agent

```
Implement sync endpoints:
- POST /api/sync - Accept batch updates
- GET /api/sync-status - Return sync state
- Handle conflict resolution
- Return minimal payloads
```

#### iOS Agent

```
Add native offline support:
- Core Data for local storage
- Background sync
- Network status monitoring
```

#### Android Agent

```
Add native offline support:
- Room database
- WorkManager for sync
- ConnectivityManager
```

---

## Example 5: Scaling an Existing Project

### Setup

```
agents:
├── legacy-code (existing codebase)
├── refactor (modernize patterns)
├── tests (add test coverage)
└── docs (document everything)
```

### Workflow: Modernizing Legacy Code

#### Step 1: Analyze

In **legacy-code** agent:
```
Analyze the current codebase and identify:
- Outdated patterns
- Performance bottlenecks
- Security issues
- Testing gaps
```

#### Step 2: Refactor

In **refactor** agent:
```
Refactor the code to:
- Use modern JavaScript/TypeScript
- Apply design patterns
- Improve maintainability
- Add proper error handling
```

#### Step 3: Add Tests

In **tests** agent:
```
Write comprehensive tests:
- Unit tests
- Integration tests
- E2E tests
- Coverage reports
```

#### Step 4: Document

In **docs** agent:
```
Create documentation:
- API docs
- Setup guide
- Architecture overview
- Contributing guide
```

---

## Example 6: Learning New Technology

### Setup

```
agents:
├── tutorial (guided learning)
├── hands-on (build examples)
├── research (deep dive)
└── practice (exercises)
```

### Workflow: Learning Rust

#### Tutorial Agent

```
Create a comprehensive Rust tutorial:
- Language basics
- Ownership system
- Error handling
- Common patterns
```

#### Hands-On Agent

```
Build practical Rust examples:
- Hello world
- File I/O
- HTTP client
- Web server
```

#### Research Agent

```
Research Rust ecosystem:
- Popular libraries
- Best practices
- Community resources
- Job opportunities
```

#### Practice Agent

```
Create coding challenges:
- Beginner exercises
- Intermediate problems
- Advanced challenges
- Solutions guide
```

---

## Common Patterns

### Pattern 1: Sequential Development

```
1. Backend creates API
2. Frontend creates UI for that API
3. Tests writes tests
4. Docs documents it
```

Use ordered prompts, each referencing previous work.

### Pattern 2: Parallel Development

```
Multiple agents work simultaneously on different features
No dependencies between them
Faster overall development
```

Use broadcast for consistency.

### Pattern 3: Review & Refactor

```
One agent writes code
Another agent reviews
Third agent refactors
Fourth agent optimizes
```

Pass code between agents via references.

### Pattern 4: Documentation First

```
Write requirements (research agent)
Implement based on docs (other agents)
Update docs as you learn (feedback loop)
```

---

## Tips for Success

### Tip 1: Clear Folder Structure

Each agent's folder should contain only relevant files:

```
backend/
├── src/
│   ├── routes/
│   ├── models/
│   ├── middleware/
│   └── utils/
├── package.json
└── README.md
```

Claude sees this structure and understands context.

### Tip 2: Specific Prompts

Instead of: `"Build an API"`

Use: `"Create a POST /api/users endpoint that accepts {name, email} and returns user object with ID"`

### Tip 3: Reference Previous Work

```
"Based on the auth service we discussed earlier, 
create a payment service that uses the same authentication pattern"
```

Claude uses context from that agent's history.

### Tip 4: Use Broadcast Strategically

Good:
```
📢 Add TypeScript strict mode to all services
📢 Add comprehensive error logging everywhere
📢 Update all dependencies
```

Bad:
```
📢 Implement user authentication  (should be specific to auth service)
📢 Fix the frontend  (should be specific to frontend)
```

### Tip 5: Monitor Token Usage

Check dashboard stats regularly. Remember:
- Searching codebase = tokens
- Long responses = tokens
- Many sessions = tokens

Budget accordingly!

---

## Real-World Metrics

### Small Project (Personal Tool)

```
2 agents (backend + frontend)
50 messages per agent
~1000 tokens total per agent
~2000 tokens total
```

Cost: ~$0.01-0.02

### Medium Project (MVP)

```
4 agents (backend + frontend + mobile + research)
200 messages per agent
~10,000 tokens total per agent
~40,000 tokens total
```

Cost: ~$0.10-0.20

### Large Project (Production App)

```
10 agents (multiple services)
1000+ messages per agent
~50,000 tokens total per agent
~500,000 tokens total
```

Cost: ~$1-2

---

## Conclusion

With Claude Agent Manager, you can:

✅ Build apps 3-5x faster
✅ Maintain clear separation of concerns
✅ Leverage AI for multiple services simultaneously
✅ Keep full conversation history
✅ Never lose work to disconnections

Happy building! 🚀
