# NestUp — Work Process Tracker

A full-stack task management system with **dependency tracking**, **cycle detection**, and **role-based dashboards** for admins and members.

## Architecture

```
┌─────────────────────────────────────────────────┐
│  Frontend (React + Vite + Tailwind)             │
│  Port 5173 → Proxy /api → Backend              │
│                                                  │
│  Pages: Login, Dashboard, WorkItems,            │
│         Dependencies, ProcessFlow, Team          │
│  State: React Context (Auth) + useState hooks    │
│  Libs: React Flow (graph), Recharts (charts)     │
└──────────────────┬──────────────────────────────┘
                   │ HTTP + JWT
┌──────────────────▼──────────────────────────────┐
│  Backend (Express + TypeScript)                  │
│  Port 5000                                       │
│                                                  │
│  Routes: /api/auth, /api/work-items,            │
│          /api/dependencies, /api/users           │
│  Middleware: JWT auth, role guard (admin/member) │
│  Services: cycleDetection (BFS), cascadeUnblock │
└──────────────────┬──────────────────────────────┘
                   │ Prisma ORM
┌──────────────────▼──────────────────────────────┐
│  SQLite (prisma/dev.db)                          │
│  Tables: User, UserSkill, WorkItem,             │
│          WorkItemSkill, Dependency               │
└─────────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites
- Node.js 18+
- npm

### Setup

```bash
# 1. Clone and install
git clone <repo-url>
cd Nextup

# 2. Backend
cd backend
npm install
npx prisma generate
npx prisma db push        # Creates SQLite database
npm run dev                # Starts on http://localhost:5000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                # Starts on http://localhost:5173
```

### Default Credentials
Register your own accounts via the UI. First admin account:
- Email: `admin@nestup.com` / Password: anything you choose
- Select "Admin" role during registration

## API Overview

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Get JWT token |
| GET | `/api/work-items` | Auth | All (admin) or own (member) |
| POST | `/api/work-items` | Admin | Create work item |
| PATCH | `/api/work-items/:id` | Auth | Update progress/status |
| DELETE | `/api/work-items/:id` | Admin | Delete item + deps |
| GET | `/api/dependencies` | Auth | List all dependencies |
| POST | `/api/dependencies` | Admin | Create dependency (cycle-checked) |
| DELETE | `/api/dependencies/:id` | Admin | Remove dependency |
| GET | `/api/users` | Admin | List all users |
| GET | `/api/users/workload` | Admin | Member workload stats |

## Dependency Algorithm

### Cycle Detection (BFS)

When adding edge `P → S` (P blocks S):

1. Start BFS from node S (the successor)
2. Follow all outgoing edges (S's successors, their successors, etc.)
3. If we reach P → **cycle detected**, reject with 400
4. If BFS exhausts without finding P → safe to insert

**Why BFS?** O(V+E) worst case, but typically touches only a small subgraph. Finds shortest cycle path first for better error messages.

### Cascade Unblock

After any progress update on item X:

1. Find all items directly blocked by X (X is their predecessor)
2. For each successor, check ALL its incoming dependencies
3. If ALL dependencies met → change status from `blocked` to `in-progress`
4. Recurse: the newly unblocked item may itself unblock downstream items
5. Skip items already `done` or `in-progress` → prevents infinite loops

### Dependency Types

| Type | Rule | Example |
|------|------|---------|
| `full` | Predecessor must reach 100% | "API can't start until DB is done" |
| `partial` | Predecessor must reach threshold% | "Frontend can start when DB is 50% done" |

### Threshold = 0

Allowed. Condition `progress >= 0` is always true, so the dependency never blocks.
Use case: soft/informational links for graph visualization.

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | React 19 + Vite 8 + TypeScript | Fast DX, modern tooling |
| Styling | Tailwind CSS v4 | Utility-first, dark theme |
| Graph | @xyflow/react (React Flow v12) | Interactive dependency visualization |
| Charts | Recharts | Team workload bar charts |
| Backend | Express 4 + TypeScript | Stable, well-typed |
| ORM | Prisma 5 | Type-safe queries, migrations |
| Database | SQLite | Zero-config local demo |
| Auth | JWT (jsonwebtoken) | Stateless, SPA-friendly |

## Project Structure

```
Nextup/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma    # Data model
│   ├── src/
│   │   ├── index.ts          # Express server entry
│   │   ├── lib/prisma.ts     # Prisma client singleton
│   │   ├── middleware/auth.ts # JWT + role guards
│   │   ├── routes/
│   │   │   ├── auth.ts       # Login / Register
│   │   │   ├── workItems.ts  # CRUD + progress + cascade
│   │   │   ├── dependencies.ts # Create + cycle detection
│   │   │   └── users.ts      # Admin user management
│   │   └── services/
│   │       └── dependency.service.ts  # BFS cycle + cascade
│   └── .env                  # DATABASE_URL, JWT_SECRET
├── frontend/
│   ├── src/
│   │   ├── context/AuthContext.tsx  # JWT auth state
│   │   ├── lib/api.ts              # Axios + interceptor
│   │   ├── components/
│   │   │   └── DashboardLayout.tsx  # Sidebar + routing
│   │   └── pages/
│   │       ├── LoginPage.tsx
│   │       ├── AdminDashboard.tsx
│   │       ├── WorkItemsPage.tsx
│   │       ├── DependenciesPage.tsx
│   │       ├── FlowPage.tsx
│   │       └── TeamPage.tsx
│   └── vite.config.ts       # Proxy + Tailwind plugin
└── README.md
```

## License

MIT
